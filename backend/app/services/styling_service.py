import json
import logging
from typing import Any

from google import genai
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.schemas import FinishingTouchSchema, NailSuggestion, WeatherResponse

logger = logging.getLogger(__name__)


class _GeneratedOutfit(BaseModel):
    title: str
    rationale: str
    garment_ids: list[str]
    finishing_touch: FinishingTouchSchema


class StylingService:
    """Generates curated outfits using real wardrobe items, weather, body proportions, and finishing touches."""

    def recommend_outfit(
        self,
        garments: list[dict[str, Any]],
        occasion: str,
        weather: WeatherResponse,
        user_profile: dict[str, Any],
    ) -> _GeneratedOutfit:
        plan_tier = str(user_profile.get("plan_tier") or "free")
        hair_profile = user_profile.get("hair_profile")

        if not garments:
            return _GeneratedOutfit(
                title=f"Curadoria {occasion}",
                rationale="Adicione peças ao seu guarda-roupa para receber combinações personalizadas.",
                garment_ids=[],
                finishing_touch=self._default_finishing_touch(plan_tier, hair_profile),
            )

        if not settings.gemini_api_key:
            return self._fallback_outfit(garments, occasion, weather, plan_tier, hair_profile)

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
                for g in garments[:45]
            ]

            measurements = {
                "height_cm": user_profile.get("height_cm"),
                "weight_kg": user_profile.get("weight_kg"),
                "bust_chest_cm": user_profile.get("bust_cm"),
                "waist_cm": user_profile.get("waist_cm"),
                "hip_cm": user_profile.get("hips_cm"),
            }

            nails_rule = (
                "Plano FREE: sugira uma cor de esmalte básica e clássica (ex.: Nude Areia #D8C3A5 ou Vinho Clássico #6B2737) com nota curta."
                if plan_tier == "free"
                else "Plano PREMIUM: sugira uma cor de esmalte editorial completa (#HEX exato), acabamento (ex.: cremoso, perolado, sheer) e harmonia com o look."
            )

            hair_rule = (
                f"Perfil capilar do usuário: '{hair_profile}'. Sugira um penteado/finalização específico para esse perfil."
                if hair_profile
                else "Perfil capilar não informado: sugira um penteado editorial versátil que favoreça a gola/proporção do look."
            )

            prompt = (
                "Você é a diretora criativa e stylist pessoal da ModeLLISA. "
                "Monte um look REAL usando EXCLUSIVAMENTE os IDs presentes na lista 'wardrobe' abaixo "
                "(escolha de 1 a 5 peças coerentes — nunca invente IDs).\n"
                f"Ocasião: {occasion}\n"
                f"Clima em {weather.city}: {weather.temperature_c}°C (mín {weather.min_c}°C / máx {weather.max_c}°C), {weather.condition}.\n"
                f"Segmento: {user_profile.get('segment', 'feminino')} | Estilos: {user_profile.get('style_archetypes', [])}\n"
                f"Medidas corporais: {json.dumps(measurements, ensure_ascii=False)}\n"
                f"Regras de Toque Final:\n"
                f"- proportion_tip: dica prática de equilíbrio de proporções considerando as medidas acima.\n"
                f"- accessories: sugestão de acessórios harmonizando com o metal_tone das peças.\n"
                f"- nails: {nails_rule}\n"
                f"- hairstyle: {hair_rule}\n"
                f"Guarda-roupa disponível: {json.dumps(wardrobe_payload, ensure_ascii=False)}\n"
                "Responda APENAS JSON válido em português do Brasil."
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
            result = _GeneratedOutfit.model_validate(json.loads(raw))

            # Guarantee every returned garment_id exists in the user's actual wardrobe
            filtered_ids = [gid for gid in result.garment_ids if gid in valid_ids]
            if not filtered_ids:
                filtered_ids = [str(g["id"]) for g in garments[:3]]
            result.garment_ids = filtered_ids

            if plan_tier == "free" and "plano" not in result.finishing_touch.nails.note.lower():
                result.finishing_touch.nails.note = (
                    f"{result.finishing_touch.nails.note} (Cor básica · plano gratuito)"
                )

            return result
        except Exception as exc:
            logger.warning("Fallback na curadoria Gemini Styling: %s", exc)
            return self._fallback_outfit(garments, occasion, weather, plan_tier, hair_profile)

    def _fallback_outfit(
        self,
        garments: list[dict[str, Any]],
        occasion: str,
        weather: WeatherResponse,
        plan_tier: str,
        hair_profile: str | None,
    ) -> _GeneratedOutfit:
        selected = [str(g["id"]) for g in garments[:4]]
        return _GeneratedOutfit(
            title=f"Editorial {occasion} · {weather.city}",
            rationale=(
                f"Combinação equilibrada para {weather.temperature_c:.0f}°C ({weather.condition.lower()}). "
                f"{weather.advice}"
            ),
            garment_ids=selected,
            finishing_touch=self._default_finishing_touch(plan_tier, hair_profile),
        )

    def _default_finishing_touch(
        self,
        plan_tier: str,
        hair_profile: str | None,
    ) -> FinishingTouchSchema:
        nail_note = (
            "Tom neutro clássico (paleta básica do plano gratuito)."
            if plan_tier == "free"
            else "Acabamento cremoso sofisticado em harmonia com a cartela do look."
        )
        return FinishingTouchSchema(
            proportion_tip="Marque a cintura com leve definição ou terceira peça aberta para alongar a silhueta.",
            accessories="Argolas delicadas e relógio minimalista em tom dourado fosco.",
            nails=NailSuggestion(
                color_name="Nude Linho",
                color_hex="#D8C3A5",
                note=nail_note,
            ),
            hairstyle=(
                f"Finalização polida valorizando seu perfil ({hair_profile})."
                if hair_profile
                else "Coque baixo polido ou ondas naturais leves para emoldurar o colo."
            ),
        )


styling_service = StylingService()
