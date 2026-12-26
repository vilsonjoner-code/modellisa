import json
import logging
from datetime import date, timedelta
from typing import Any

from google import genai
from pydantic import BaseModel, Field

from app.core.config import settings
from app.schemas.schemas import TripNailRecommendation
from app.services.weather_service import TripWeatherForecast

logger = logging.getLogger(__name__)


class _PlannedPackedItem(BaseModel):
    garment_id: str
    role: str
    wear_in_transit: bool = False
    planned_uses: int = Field(default=2, ge=1, le=10)


class _PlannedDayOutfit(BaseModel):
    day_number: int = Field(ge=1)
    day_label: str
    shift: str  # "embarque" | "dia" | "noite"
    occasion: str
    title: str
    rationale: str
    garment_ids: list[str] = Field(default_factory=list)


class GeneratedTripPlan(BaseModel):
    packed_items: list[_PlannedPackedItem] = Field(default_factory=list)
    day_outfits: list[_PlannedDayOutfit] = Field(default_factory=list)
    accessories_note: str
    trip_nail_recommendation: TripNailRecommendation


class PackingEngine:
    """AI-powered capsule packing engine using Gemini with smart reuse, transit look, and single nail polish."""

    def generate_trip_plan(
        self,
        destination: str,
        start_date: str,
        end_date: str,
        luggage_type: str,
        occasions: list[str],
        forecast: TripWeatherForecast,
        garments: list[dict[str, Any]],
    ) -> GeneratedTripPlan:
        days = self._trip_days(start_date, end_date)
        capped_days = min(days, 7)

        if not garments:
            return self._fallback_plan(
                garments=[],
                start_date=start_date,
                days=capped_days,
                occasions=occasions,
                forecast=forecast,
            )

        if not settings.gemini_api_key:
            return self._fallback_plan(
                garments=garments,
                start_date=start_date,
                days=capped_days,
                occasions=occasions,
                forecast=forecast,
            )

        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            valid_ids = {str(g["id"]) for g in garments}

            wardrobe_payload = [
                {
                    "id": g["id"],
                    "name": g["name"],
                    "category": g["category"],
                    "color": g["color"],
                    "neutrality": g.get("neutrality", "neutro"),
                    "season": g.get("season", "all"),
                    "ideal_temp_min_c": g.get("ideal_temp_min_c"),
                    "ideal_temp_max_c": g.get("ideal_temp_max_c"),
                    "metal_tone": g.get("metal_tone"),
                }
                for g in garments[:50]
            ]

            luggage_rule = (
                "Mala de bordo 10kg: seja extremamente enxuta (máx. 8–10 peças), priorize reuso 2x ou 3x "
                "de calças, terceiras peças e calçados, e coloque as peças mais volumosas/pesadas com wear_in_transit=true."
                if luggage_type == "bordo_10kg"
                else "Mala despachada: permita até 14 peças mantendo lógica de guarda-roupa cápsula com reuso inteligente e look de embarque confortável (wear_in_transit=true)."
            )

            prompt = (
                "Você é a especialista em mala cápsula da ModeLLISA. "
                "Monte um plano completo de viagem usando EXCLUSIVAMENTE os IDs da lista 'wardrobe' abaixo "
                "(NUNCA invente IDs).\n"
                f"Destino: {forecast.resolved_destination}\n"
                f"Período: {start_date} até {end_date} ({capped_days} dias planejados)\n"
                f"Clima previsto: {forecast.climate_note}\n"
                f"Ocasiões: {', '.join(occasions)}\n"
                f"Bagagem: {luggage_rule}\n"
                "Regras obrigatórias:\n"
                "1. packed_items: selecione peças reais do armário com role editorial, planned_uses (ex: 2 ou 3 para peças-coringa) "
                "e wear_in_transit=true para o look de embarque (peças mais pesadas/volumosas).\n"
                "2. day_outfits: crie o mapa de looks começando por shift='embarque' no Dia 1 e turnos 'dia' e 'noite' "
                f"para os {capped_days} dias (máximo 10 looks no total), coerentes com o clima e ocasiões.\n"
                "3. accessories_note: recomendação de acessórios harmonizando o metal_tone predominante das peças escolhidas.\n"
                "4. trip_nail_recommendation: escolha UM esmalte único para toda a viagem (color_name, color_hex #RRGGBB, finish e note) "
                "que combine com todos os looks.\n"
                f"Guarda-roupa disponível: {json.dumps(wardrobe_payload, ensure_ascii=False)}\n"
                "Responda APENAS JSON válido em português do Brasil."
            )

            interaction = client.interactions.create(
                model=settings.gemini_model,
                input=prompt,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": GeneratedTripPlan.model_json_schema(),
                },
            )
            raw = interaction.output_text or "{}"
            plan = GeneratedTripPlan.model_validate(json.loads(raw))

            # Filter strictly to valid garment IDs from the user's wardrobe
            seen_ids: set[str] = set()
            clean_packed: list[_PlannedPackedItem] = []
            for item in plan.packed_items:
                if item.garment_id in valid_ids and item.garment_id not in seen_ids:
                    seen_ids.add(item.garment_id)
                    clean_packed.append(item)

            if not clean_packed:
                return self._fallback_plan(
                    garments=garments,
                    start_date=start_date,
                    days=capped_days,
                    occasions=occasions,
                    forecast=forecast,
                )

            for outfit in plan.day_outfits:
                outfit.garment_ids = [gid for gid in outfit.garment_ids if gid in valid_ids]
                if not outfit.garment_ids:
                    outfit.garment_ids = [p.garment_id for p in clean_packed[:3]]

            plan.packed_items = clean_packed
            return plan
        except Exception as exc:
            logger.warning("Fallback no packing_engine Gemini: %s", exc)
            return self._fallback_plan(
                garments=garments,
                start_date=start_date,
                days=capped_days,
                occasions=occasions,
                forecast=forecast,
            )

    def _fallback_plan(
        self,
        garments: list[dict[str, Any]],
        start_date: str,
        days: int,
        occasions: list[str],
        forecast: TripWeatherForecast,
    ) -> GeneratedTripPlan:
        selected = garments[:8]
        packed_items: list[_PlannedPackedItem] = []

        for idx, g in enumerate(selected):
            cat = g.get("category", "top")
            in_transit = cat in ("outerwear", "shoes") or idx < 2
            uses = 3 if cat in ("bottom", "outerwear", "shoes", "bag") else 2
            packed_items.append(
                _PlannedPackedItem(
                    garment_id=str(g["id"]),
                    role="Look de embarque" if in_transit else self._role_for(cat),
                    wear_in_transit=in_transit,
                    planned_uses=uses,
                )
            )

        try:
            base_dt = date.fromisoformat(start_date)
        except ValueError:
            base_dt = date.today()

        day_outfits: list[_PlannedDayOutfit] = []
        transit_ids = [p.garment_id for p in packed_items if p.wear_in_transit][:4]
        all_ids = [p.garment_id for p in packed_items]

        if transit_ids:
            day_outfits.append(
                _PlannedDayOutfit(
                    day_number=1,
                    day_label=f"Dia 1 · {base_dt.strftime('%d/%m')}",
                    shift="embarque",
                    occasion="Embarque",
                    title="Look de Embarque Inteligente",
                    rationale="Peças mais estruturadas e volumosas usadas no trajeto para economizar espaço na mala.",
                    garment_ids=transit_ids,
                )
            )

        for d in range(1, min(days, 4) + 1):
            cur_dt = base_dt + timedelta(days=d - 1)
            label = f"Dia {d} · {cur_dt.strftime('%d/%m')}"
            occ_day = occasions[(d - 1) % len(occasions)] if occasions else "Passeio"
            day_outfits.append(
                _PlannedDayOutfit(
                    day_number=d,
                    day_label=label,
                    shift="dia",
                    occasion=occ_day,
                    title=f"Curadoria {occ_day} — Dia {d}",
                    rationale=f"Combinação versátil adaptada para {forecast.min_temp_c:.0f}°C–{forecast.max_temp_c:.0f}°C.",
                    garment_ids=all_ids[:3],
                )
            )
            day_outfits.append(
                _PlannedDayOutfit(
                    day_number=d,
                    day_label=label,
                    shift="noite",
                    occasion="Jantar",
                    title=f"Produção Noturna — Dia {d}",
                    rationale="Reaproveita a base do guarda-roupa cápsula com foco em elegância noturna.",
                    garment_ids=all_ids[-3:] if len(all_ids) >= 3 else all_ids,
                )
            )

        return GeneratedTripPlan(
            packed_items=packed_items,
            day_outfits=day_outfits,
            accessories_note="Priorize acessórios versáteis no mesmo banho metálico das bolsas e fivelas selecionadas.",
            trip_nail_recommendation=TripNailRecommendation(
                color_name="Nude Champagne",
                color_hex="#D8C3A5",
                finish="Cremoso brilhante",
                note="Tom neutro elegante que harmoniza com todos os looks diurnos e noturnos da viagem.",
            ),
        )

    def _trip_days(self, start_date: str, end_date: str) -> int:
        try:
            start = date.fromisoformat(start_date)
            end = date.fromisoformat(end_date)
            return max((end - start).days + 1, 1)
        except ValueError:
            return 4

    def _role_for(self, category: str) -> str:
        roles = {
            "outerwear": "Terceira peça chave",
            "top": "Base combinável",
            "bottom": "Parte de baixo coringa",
            "dress": "Peça única dia/noite",
            "shoes": "Calçado versátil",
            "bag": "Bolsa principal",
            "accessory": "Toque final",
        }
        return roles.get(category, "Item cápsula")


packing_engine = PackingEngine()
