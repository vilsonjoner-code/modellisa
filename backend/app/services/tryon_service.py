import base64

from google import genai

from app.core.config import settings
from app.schemas.schemas import TryOnResponse
from app.services.r2_service import r2_service


class TryOnService:
    """Generates virtual try-on editorial previews using Gemini image generation."""

    def generate_tryon(
        self,
        garment_names: list[str],
        pose_prompt: str | None = None,
    ) -> TryOnResponse:
        if not settings.gemini_api_key:
            return TryOnResponse(
                preview_url="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
                notes=(
                    "Modo demonstração ativo (defina GEMINI_API_KEY no .env para renderização ao vivo "
                    f"com {settings.gemini_image_model}). Peças: {', '.join(garment_names)}."
                ),
                model_used="demo-fallback",
            )

        client = genai.Client(api_key=settings.gemini_api_key)
        pieces = ", ".join(garment_names)
        prompt = (
            f"Fotografia editorial de moda minimalista em estúdio claro (fundo creme #FAF8F5), "
            f"look completo combinando: {pieces}. "
            f"{pose_prompt or 'Pose natural de corpo inteiro, iluminação suave difusa.'}"
        )

        interaction = client.interactions.create(
            model=settings.gemini_image_model,
            input=prompt,
            response_modalities=["image"],
            response_format={"type": "image", "aspect_ratio": "3:4"},
        )

        if interaction.output_image and interaction.output_image.data:
            image_bytes = base64.b64decode(interaction.output_image.data)
            url = r2_service.upload_bytes(
                image_bytes,
                folder="tryon",
                extension="png",
                content_type="image/png",
            )
            return TryOnResponse(
                preview_url=url,
                notes="Prévia gerada com sucesso pelo Estúdio ModeLLISA.",
                model_used=settings.gemini_image_model,
            )

        return TryOnResponse(
            preview_url="",
            notes="Não foi possível gerar a imagem nesta tentativa.",
            model_used=settings.gemini_image_model,
        )


tryon_service = TryOnService()
