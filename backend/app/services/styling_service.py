import json
from typing import Any

from google import genai
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.schemas import WeatherResponse


class _GeneratedOutfit(BaseModel):
    title: str
    rationale: str
    garment_ids: list[str]


class StylingService:
    """Generates curated daily outfits based on wardrobe items, occasion, and live weather."""

    def recommend_outfit(
        self,
        garments: list[dict[str, Any]],
        occasion: str,
        weather: WeatherResponse,
    ) -> _GeneratedOutfit:
        if not garments:
            return _GeneratedOutfit(
                title=f"Curadoria {occasion}",
                rationale="Adicione peças ao seu guarda-roupa para receber combinações personalizadas.",
                garment_ids=[],
            )

        if not settings.gemini_api_key:
            selected = [g["id"] for g in garments[:4]]
            return _GeneratedOutfit(
                title=f"Editorial {occasion} · {weather.city}",
                rationale=(
                    f"Combinação equilibrada para {weather.temperature_c:.0f}°C ({weather.condition.lower()}). "
                    f"{weather.advice}"
                ),
                garment_ids=selected,
            )

        client = genai.Client(api_key=settings.gemini_api_key)
        wardrobe_summary = json.dumps(
            [
                {
                    "id": g["id"],
                    "name": g["name"],
                    "category": g["category"],
                    "color": g["color"],
                    "season": g["season"],
                }
                for g in garments[:40]
            ],
            ensure_ascii=False,
        )

        prompt = (
            f"Você é a stylist chefe da ModeLLISA. Escolha de 3 a 5 peças do guarda-roupa abaixo "
            f"para a ocasião '{occasion}' em {weather.city} ({weather.temperature_c}°C, {weather.condition}). "
            f"Responda em português do Brasil.\nGuarda-roupa: {wardrobe_summary}"
        )

        interaction = client.interactions.create(
            model=settings.gemini_model,
            input=prompt,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": _GeneratedOutfit.model_json_schema(),
            },
        )
        raw = interaction.output_text or "{}"
        return _GeneratedOutfit.model_validate(json.loads(raw))


styling_service = StylingService()
