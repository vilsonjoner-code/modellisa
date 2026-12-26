import base64
import io
import json
import logging
from typing import Any

from google import genai
from PIL import Image, ImageOps

from app.core.config import settings
from app.schemas.schemas import (
    DetectedGarmentBox,
    DetectedOutfitResult,
    VisionTaggingResult,
)

logger = logging.getLogger(__name__)


class VisionService:
    """Handles single-item cutouts and mirror-photo multi-item slicing via rembg (isnet-general-use) + Gemini."""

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

    def crop_and_cutout_box(
        self,
        image_bytes: bytes,
        box_2d: list[int],
    ) -> tuple[bytes, str]:
        """Crops a normalized [ymin, xmin, ymax, xmax] (0..1000) region with Pillow and runs rembg."""
        try:
            img = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
            w, h = img.size

            if len(box_2d) != 4:
                return self.remove_background_and_center(image_bytes)

            ymin, xmin, ymax, xmax = [max(0, min(1000, int(v))) for v in box_2d]
            if ymax <= ymin or xmax <= xmin:
                return self.remove_background_and_center(image_bytes)

            # Add 4% breathing room around the detected bounding box
            pad_y = int((ymax - ymin) * 0.04)
            pad_x = int((xmax - xmin) * 0.04)

            top = max(0, int(((ymin - pad_y) / 1000.0) * h))
            left = max(0, int(((xmin - pad_x) / 1000.0) * w))
            bottom = min(h, int(((ymax + pad_y) / 1000.0) * h))
            right = min(w, int(((xmax + pad_x) / 1000.0) * w))

            if (right - left) < 20 or (bottom - top) < 20:
                return self.remove_background_and_center(image_bytes)

            cropped = img.crop((left, top, right, bottom))
            buf = io.BytesIO()
            cropped.save(buf, format="PNG")
            return self.remove_background_and_center(buf.getvalue())
        except Exception as exc:
            logger.warning("Fallback no recorte por box_2d: %s", exc)
            return self.remove_background_and_center(image_bytes)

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
                "is_neutral (boolean: true se cor neutra, false se vibrante/estampada), "
                "neutrality (neutro|colorido|estampado), fabric (tecido/material aparente), "
                "season (spring|summer|autumn|winter|all), "
                "ideal_temp_min_c e ideal_temp_max_c (faixa inteira em °C), "
                "metal_tone (dourado|prata|rose|nenhum — identifique o banho de metal em bolsas, fivelas ou acessórios, ou 'nenhum' se não houver), "
                "styles (lista de 1 a 3 estilos, ex.: ['Alfaiataria Moderna', 'Minimalista']), "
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
            logger.warning("Fallback na análise Gemini Vision (single_item): %s", exc)
            return self._fallback_tags(fallback_name)

    def detect_outfit_pieces(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
    ) -> list[DetectedGarmentBox]:
        """Detects each visible garment/accessory on a person photo with normalized box_2d [ymin, xmin, ymax, xmax] (0..1000)."""
        if not settings.gemini_api_key:
            return [
                DetectedGarmentBox(
                    **self._fallback_tags("Peça Principal do Look").model_dump(),
                    box_2d=[150, 200, 850, 800],
                )
            ]

        try:
            vision_bytes, clean_mime = self._prepare_vision_jpeg(image_bytes)
            client = genai.Client(api_key=settings.gemini_api_key)
            encoded = base64.b64encode(vision_bytes).decode("utf-8")

            prompt = (
                "Você é uma especialista em visão computacional para moda da ModeLLISA. "
                "Analise esta foto de uma pessoa vestindo um look (ex.: foto no espelho ou corpo inteiro). "
                "Detecte CADA peça de vestuário e acessório claramente visível (máximo 6 peças: top, bottom, dress, outerwear, shoes, bag, accessory). "
                "Para cada peça, retorne as coordenadas normalizadas box_2d no formato exato [ymin, xmin, ymax, xmax] "
                "com inteiros de 0 a 1000 (onde 0 é topo/esquerda e 1000 é base/direita), envolvendo apenas a peça. "
                "Inclua também: name (editorial em PT-BR), category, color, color_hex (#RRGGBB), "
                "is_neutral (boolean), neutrality (neutro|colorido|estampado), fabric, season, "
                "ideal_temp_min_c, ideal_temp_max_c, metal_tone (dourado|prata|rose|nenhum), styles e occasions. "
                "Devolva APENAS JSON válido em português do Brasil."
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
                    "schema": DetectedOutfitResult.model_json_schema(),
                },
            )
            raw = interaction.output_text or "{}"
            parsed = DetectedOutfitResult.model_validate(json.loads(raw))
            if parsed.items:
                return parsed.items[:6]
        except Exception as exc:
            logger.warning("Fallback na detecção Gemini (person_photo): %s", exc)

        # Fallback: treat as single detected piece
        single = self.analyze_garment(image_bytes, mime_type=mime_type, fallback_name="Peça do Look")
        return [DetectedGarmentBox(**single.model_dump(), box_2d=[100, 150, 900, 850])]

    def _fallback_tags(self, fallback_name: str) -> VisionTaggingResult:
        return VisionTaggingResult(
            name=fallback_name,
            category="top",
            color="Neutro",
            color_hex="#D8C3A5",
            is_neutral=True,
            neutrality="neutro",
            fabric="Algodão",
            season="all",
            ideal_temp_min_c=17,
            ideal_temp_max_c=27,
            metal_tone="nenhum",
            styles=["Minimalista Urbano"],
            occasions=["Casual", "Trabalho"],
        )


vision_service = VisionService()
