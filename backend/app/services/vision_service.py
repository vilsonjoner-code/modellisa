import base64
import json
import logging

from google import genai

from app.core.config import settings
from app.schemas.schemas import VisionTaggingResult

logger = logging.getLogger(__name__)


class VisionService:
    """Handles background removal via rembg and multimodal garment tagging via Gemini."""

    def remove_background(self, image_bytes: bytes) -> bytes:
        try:
            from rembg import remove  # Lazy import to keep cold starts fast

            return bytes(remove(image_bytes))
        except Exception as exc:  # pragma: no cover - fallback when ONNX model unavailable
            logger.warning("rembg indisponível, mantendo imagem original: %s", exc)
            return image_bytes

    def analyze_garment(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
        fallback_name: str = "Peça Catalogada",
    ) -> VisionTaggingResult:
        if not settings.gemini_api_key:
            return VisionTaggingResult(
                name=fallback_name,
                category="top",
                color="Neutro",
                color_hex="#D8C3A5",
                fabric="Algodão",
                season="all",
                occasions=["Casual", "Trabalho"],
            )

        client = genai.Client(api_key=settings.gemini_api_key)
        encoded = base64.b64encode(image_bytes).decode("utf-8")

        prompt = (
            "Analise esta peça de vestuário e devolva apenas JSON válido em português do Brasil "
            "com: name (curto e editorial), category (top|bottom|dress|outerwear|shoes|bag|accessory), "
            "color, color_hex (formato #RRGGBB), fabric, season (spring|summer|autumn|winter|all), "
            "e occasions (lista de 2 a 3 ocasiões)."
        )

        interaction = client.interactions.create(
            model=settings.gemini_model,
            input=[
                {"type": "image", "mime_type": mime_type, "data": encoded},
                {"type": "text", "text": prompt},
            ],
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": VisionTaggingResult.model_json_schema(),
            },
        )
        raw = interaction.output_text or "{}"
        return VisionTaggingResult.model_validate(json.loads(raw))


vision_service = VisionService()
