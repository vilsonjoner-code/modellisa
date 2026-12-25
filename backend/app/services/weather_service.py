import httpx

from app.schemas.schemas import WeatherResponse


class WeatherService:
    """Fetches real-time weather using Open-Meteo (free, no API key required) with graceful fallback."""

    GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
    FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

    async def get_weather(self, city: str) -> WeatherResponse:
        clean_city = city.split(",")[0].strip() or "São Paulo"
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                geo = await client.get(
                    self.GEOCODE_URL,
                    params={"name": clean_city, "count": 1, "language": "pt", "format": "json"},
                )
                geo.raise_for_status()
                results = geo.json().get("results") or []
                if not results:
                    return self._fallback(clean_city)

                lat = results[0]["latitude"]
                lon = results[0]["longitude"]
                resolved_name = results[0].get("name", clean_city)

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
