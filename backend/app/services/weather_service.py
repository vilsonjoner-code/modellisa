from dataclasses import dataclass
from datetime import date, timedelta

import httpx

from app.schemas.schemas import WeatherResponse


@dataclass
class TripWeatherForecast:
    resolved_destination: str
    min_temp_c: float
    max_temp_c: float
    rain_chance_pct: int
    weather_source: str  # "open-meteo-forecast" | "seasonal-estimate"
    climate_note: str


class WeatherService:
    """Fetches real-time weather and 16-day trip forecasts via Open-Meteo (no API key required)."""

    GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
    FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

    async def _geocode(self, client: httpx.AsyncClient, place: str) -> dict | None:
        clean = place.split(",")[0].strip() or "São Paulo"
        geo = await client.get(
            self.GEOCODE_URL,
            params={"name": clean, "count": 1, "language": "pt", "format": "json"},
        )
        geo.raise_for_status()
        results = geo.json().get("results") or []
        return results[0] if results else None

    async def get_weather(self, city: str) -> WeatherResponse:
        clean_city = city.split(",")[0].strip() or "São Paulo"
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                geo = await self._geocode(client, clean_city)
                if not geo:
                    return self._fallback(clean_city)

                lat = geo["latitude"]
                lon = geo["longitude"]
                resolved_name = geo.get("name", clean_city)

                fc = await client.get(
                    self.FORECAST_URL,
                    params={
                        "latitude": lat,
                        "longitude": lon,
                        "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code",
                        "daily": "temperature_2m_max,temperature_2m_min",
                        "timezone": "auto",
                        "forecast_days": 1,
                    },
                )
                fc.raise_for_status()
                data = fc.json()
                current = data["current"]
                daily = data["daily"]

                temp = float(current["temperature_2m"])
                feels = float(current["apparent_temperature"])
                humidity = int(current["relative_humidity_2m"])
                code = int(current["weather_code"])
                min_c = float(daily["temperature_2m_min"][0])
                max_c = float(daily["temperature_2m_max"][0])

                condition, icon = self._map_code(code)
                advice = self._style_advice(temp, icon)

                return WeatherResponse(
                    city=resolved_name,
                    temperature_c=round(temp, 1),
                    feels_like_c=round(feels, 1),
                    condition=condition,
                    icon=icon,
                    min_c=round(min_c, 1),
                    max_c=round(max_c, 1),
                    humidity=humidity,
                    advice=advice,
                )
        except Exception:
            return self._fallback(clean_city)

    async def get_trip_forecast(
        self,
        destination: str,
        start_date_str: str,
        end_date_str: str,
    ) -> TripWeatherForecast:
        clean_dest = destination.strip() or "São Paulo"
        try:
            start_dt = date.fromisoformat(start_date_str)
            end_dt = date.fromisoformat(end_date_str)
            if end_dt < start_dt:
                end_dt = start_dt
        except ValueError:
            start_dt = date.today() + timedelta(days=2)
            end_dt = start_dt + timedelta(days=3)

        today = date.today()
        max_forecast_day = today + timedelta(days=15)
        lat = -23.55
        resolved_label = clean_dest

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                geo = await self._geocode(client, clean_dest)
                if geo:
                    lat = float(geo["latitude"])
                    lon = float(geo["longitude"])
                    country = geo.get("country")
                    name = geo.get("name", clean_dest)
                    resolved_label = f"{name}, {country}" if country else name

                    if today <= start_dt <= max_forecast_day:
                        clamped_end = min(end_dt, max_forecast_day)
                        fc = await client.get(
                            self.FORECAST_URL,
                            params={
                                "latitude": lat,
                                "longitude": lon,
                                "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                                "start_date": start_dt.isoformat(),
                                "end_date": clamped_end.isoformat(),
                                "timezone": "auto",
                            },
                        )
                        fc.raise_for_status()
                        daily = fc.json().get("daily") or {}
                        mins = daily.get("temperature_2m_min") or []
                        maxs = daily.get("temperature_2m_max") or []
                        rains = daily.get("precipitation_probability_max") or []

                        if mins and maxs:
                            min_c = round(min(float(v) for v in mins), 1)
                            max_c = round(max(float(v) for v in maxs), 1)
                            rain_pct = int(max((int(r) for r in rains if r is not None), default=20))
                            rain_note = (
                                f"chance de chuva de até {rain_pct}%"
                                if rain_pct >= 40
                                else f"baixa chance de chuva ({rain_pct}%)"
                            )
                            return TripWeatherForecast(
                                resolved_destination=resolved_label,
                                min_temp_c=min_c,
                                max_temp_c=max_c,
                                rain_chance_pct=rain_pct,
                                weather_source="open-meteo-forecast",
                                climate_note=(
                                    f"Previsão real Open-Meteo para {resolved_label}: "
                                    f"{min_c:.0f}°C a {max_c:.0f}°C, {rain_note}."
                                ),
                            )
        except Exception:
            pass

        return self._seasonal_estimate(resolved_label, lat, start_dt.month)

    def _seasonal_estimate(
        self,
        destination: str,
        latitude: float,
        month: int,
    ) -> TripWeatherForecast:
        """Estimates seasonal temperature range based on destination latitude and travel month."""
        abs_lat = abs(latitude)
        if abs_lat < 20:
            # Tropical belt
            min_c, max_c, rain = 22.0, 31.0, 40 if month in (1, 2, 3, 11, 12) else 25
            season_label = "clima tropical quente"
        else:
            # Temperate / subtropical: invert seasons for Southern Hemisphere
            northern = latitude >= 0
            summer_months = (6, 7, 8) if northern else (12, 1, 2)
            winter_months = (12, 1, 2) if northern else (6, 7, 8)

            if month in summer_months:
                min_c, max_c, rain = (18.0, 29.0, 25) if abs_lat < 45 else (14.0, 24.0, 30)
                season_label = "verão"
            elif month in winter_months:
                min_c, max_c, rain = (10.0, 19.0, 35) if abs_lat < 35 else (2.0, 10.0, 45)
                season_label = "inverno"
            else:
                min_c, max_c, rain = (13.0, 22.0, 30) if abs_lat < 45 else (8.0, 17.0, 35)
                season_label = "meia-estação"

        return TripWeatherForecast(
            resolved_destination=destination,
            min_temp_c=min_c,
            max_temp_c=max_c,
            rain_chance_pct=rain,
            weather_source="seasonal-estimate",
            climate_note=(
                f"Estimativa sazonal ({season_label}) para {destination}: "
                f"{min_c:.0f}°C a {max_c:.0f}°C, chance média de chuva de {rain}%."
            ),
        )

    def _map_code(self, code: int) -> tuple[str, str]:
        if code in (0, 1):
            return "Céu limpo e ensolarado", "sun"
        if code in (2, 3, 45, 48):
            return "Parcialmente nublado", "cloud"
        if code >= 51:
            return "Possibilidade de chuva", "rain"
        return "Brisa moderada", "wind"

    def _style_advice(self, temp: float, icon: str) -> str:
        if icon == "rain":
            return "Aposte em trench coat ou terceira peça impermeável e calçados fechados."
        if temp >= 27:
            return "Dia quente — priorize fibras naturais respiráveis como linho, algodão e seda."
        if temp <= 16:
            return "Temperatura fria — combine tricô leve, alfaiataria estruturada e casaco."
        return "Clima ameno — perfeito para sobreposições leves que funcionam do dia à noite."

    def _fallback(self, city: str) -> WeatherResponse:
        return WeatherResponse(
            city=city,
            temperature_c=23.0,
            feels_like_c=24.0,
            condition="Parcialmente ensolarado",
            icon="sun",
            min_c=17.0,
            max_c=26.0,
            humidity=58,
            advice="Clima ameno — ideal para camadas leves em linho ou algodão.",
        )


weather_service = WeatherService()
