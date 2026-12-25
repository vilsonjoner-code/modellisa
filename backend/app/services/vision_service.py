import base64
import io
import json
import logging
from typing import Any

from google import genai
from PIL import Image, ImageOps

from app.core.config import settings
from app.schemas.schemas import VisionTaggingResult

logger = logging.getLogger(__name__)


class VisionService:
    """Removes background with rembg (isnet-general-use), centers to clean WebP, and extracts metadata via Gemini."""

    def __init__(self) -> None:
        self._rembg_session: Any = None

    def _get_rembg_session(self) -> Any:
        if self._rembg_session is None:
            from rembg import new_session

            self._rembg_session = new_session("isnet-general-use")
        return self._rembg_session

    def _center_on_transparent_canvas(self, img: Image.Image, size: int = 768) -> bytes:
        rgba = ImageOps.exif_transpose(img).convert("RGBA")
        bbox = rgba.getbbox()
        if bbox:
            rgba = rgba.crop(bbox)

        margin = int(size * 0.08)
        inner = size - (margin * 2)
        rgba.thumbnail((inner, inner), Image.Resampling.LANCZOS)

        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        offset_x = (size - rgba.width) // 2
        offset_y = (size - rgba.height) // 2
        canvas.paste(rgba, (offset_x, offset_y), rgba)

        out = io.BytesIO()
        canvas.save(out, format="WEBP", quality=86, method=4)
        return out.getvalue()

    def remove_background_and_center(self, image_bytes: bytes) -> tuple[bytes, str]:
        """Returns (processed_bytes, mime_type) with transparent background and centered composition."""
        try:
            from rembg import remove

            session = self._get_rembg_session()
            cutout_raw = bytes(remove(image_bytes, session=session))
            cutout_img = Image.open(io.BytesIO(cutout_raw))
            return self._center_on_transparent_canvas(cutout_img), "image/webp"
        except Exception as exc:
            logger.warning("Fallback no recorte rembg (isnet-general-use): %s", exc)
            try:
                original_img = Image.open(io.BytesIO(image_bytes))
                return self._center_on_transparent_canvas(original_img), "image/webp"
            except Exception:
                return image_bytes, "image/png"

    def _prepare_vision_jpeg(self, image_bytes: bytes) -> tuple[bytes, str]:
        try:
            img = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
            img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=85)
            return buf.getvalue(), "image/jpeg"
        except Exception:
            return image_bytes, "image/jpeg"

    def analyze_garment(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
        fallback_name: str = "Peça Catalogada",
    ) -> VisionTaggingResult:
        if not settings.gemini_api_key:
            return self._fallback_tags(fallback_name)

        try:
            vision_bytes, clean_mime = self._prepare_vision_jpeg(image_bytes)
            client = genai.Client(api_key=settings.gemini_api_key)
            encoded = base64.b64encode(vision_bytes).decode("utf-8")

            prompt = (
                "Você é uma curadora de moda editorial da ModeLLISA. Analise a peça de vestuário ou "
                "acessório na imagem e devolva APENAS JSON válido em português do Brasil seguindo o schema: "
                "name (nome editorial curto e elegante), "
                "category (top|bottom|dress|outerwear|shoes|bag|accessory), "
                "color (cor principal em PT-BR), color_hex (#RRGGBB aproximado da peça), "
                "neutrality (neutro|colorido|estampado), fabric (tecido/material aparente), "
                "season (spring|summer|autumn|winter|all), "
                "ideal_temp_min_c e ideal_temp_max_c (faixa inteira em °C), "
                "metal_tone (dourado|prata|rose|nenhum — identifique o banho de metal em bolsas, fivelas ou acessórios, ou 'nenhum' se não houver), "
                "e occasions (lista de 2 a 3 ocasiões em PT-BR)."
            )

            interaction = client.interactions.create(
                model=settings.gemini_model,
                input=[
                    {"type": "image", "mime_type": clean_mime or mime_type, "data": encoded},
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
        except Exception as exc:
            logger.warning("Fallback na análise Gemini Vision: %s", exc)
            return self._fallback_tags(fallback_name)

    def _fallback_tags(self, fallback_name: str) -> VisionTaggingResult:
        return VisionTaggingResult(
            name=fallback_name,
            category="top",
            color="Neutro",
            color_hex="#D8C3A5",
            neutrality="neutro",
            fabric="Algodão",
            season="all",
            ideal_temp_min_c=17,
            ideal_temp_max_c=27,
            metal_tone="nenhum",
            occasions=["Casual", "Trabalho"],
        )


vision_service = VisionService()
