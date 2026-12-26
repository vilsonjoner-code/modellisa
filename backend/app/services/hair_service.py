import base64
import io
import json
import logging
from typing import Any

import httpx
from google import genai
from PIL import Image, ImageOps

from app.core.config import settings
from app.schemas.schemas import (
    HairProfileAttributes,
    HairSuggestionItem,
    HairSuggestionsGenerated,
)

logger = logging.getLogger(__name__)

ANGLE_LABELS: dict[str, str] = {
    "front_face": "Foto 1 - Rosto frontal com cabelo solto (formato do rosto, franja e moldura frontal)",
    "left_profile": "Foto 2 - Perfil esquerdo (volume lateral, contorno e caimento)",
    "right_profile": "Foto 3 - Perfil direito (simetria lateral, camadas e textura)",
    "back_neck": "Foto 4 - Costas / nuca (comprimento real, densidade e volume posterior)",
}


class HairService:
    """Visagismo capilar com 4 fotos usando Gemini Flash para análise de perfil e geração de penteados."""

    def prepare_photo_for_storage(self, image_bytes: bytes) -> tuple[bytes, str, str]:
        """Normaliza orientação EXIF, redimensiona para max 1024px e converte para WebP otimizado."""
        try:
            img = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
            img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            img.save(out, format="WEBP", quality=84, method=4)
            return out.getvalue(), "webp", "image/webp"
        except Exception as exc:
            logger.warning("Fallback ao normalizar foto capilar: %s", exc)
            return image_bytes, "jpg", "image/jpeg"

    def _prepare_jpeg_base64(self, image_bytes: bytes) -> tuple[str, str]:
        """Prepara JPEG leve (max 896px) em base64 para envio multimodal ao Gemini."""
        try:
            img = ImageOps.exif_transpose(Image.open(io.BytesIO(image_bytes))).convert("RGB")
            img.thumbnail((896, 896), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=82)
            return base64.b64encode(buf.getvalue()).decode("utf-8"), "image/jpeg"
        except Exception:
            return base64.b64encode(image_bytes).decode("utf-8"), "image/jpeg"

    def _load_bytes_from_url(self, url: str | None) -> bytes | None:
        if not url:
            return None
        if url.startswith("data:"):
            try:
                _, encoded = url.split(",", 1)
                return base64.b64decode(encoded)
            except Exception as exc:
                logger.warning("Falha ao decodificar data URI capilar: %s", exc)
                return None
        if url.startswith(("http://", "https://")):
            try:
                resp = httpx.get(url, timeout=12.0, follow_redirects=True)
                resp.raise_for_status()
                return resp.content
            except Exception as exc:
                logger.warning("Falha ao baixar foto capilar (%s): %s", url[:60], exc)
                return None
        return None

    def _build_multimodal_inputs(
        self,
        photos_by_angle: dict[str, bytes | None],
        prompt: str,
    ) -> list[dict[str, Any]]:
        parts: list[dict[str, Any]] = []
        for angle_key, label in ANGLE_LABELS.items():
            raw = photos_by_angle.get(angle_key)
            if not raw:
                continue
            encoded, mime = self._prepare_jpeg_base64(raw)
            parts.append({"type": "text", "text": label})
            parts.append({"type": "image", "mime_type": mime, "data": encoded})
        parts.append({"type": "text", "text": prompt})
        return parts

    def analyze_hair_profile(
        self,
        photo_urls: dict[str, str | None],
        fresh_bytes: dict[str, bytes] | None = None,
    ) -> HairProfileAttributes:
        """Analisa as fotos disponíveis (até 4 ângulos) com Gemini Flash e extrai os atributos de visagismo."""
        photos_by_angle: dict[str, bytes | None] = {}
        fresh = fresh_bytes or {}
        for key in ANGLE_LABELS:
            if key in fresh and fresh[key]:
                photos_by_angle[key] = fresh[key]
            else:
                photos_by_angle[key] = self._load_bytes_from_url(photo_urls.get(key))

        available_count = sum(1 for v in photos_by_angle.values() if v)
        if available_count == 0 or not settings.gemini_api_key:
            return self._fallback_attributes()

        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            prompt = (
                "Você é uma visagista e hair stylist sênior da ModeLLISA. "
                f"Analise cuidadosamente as {available_count} foto(s) fornecidas do rosto e cabelo da pessoa "
                "(frente, perfil esquerdo, perfil direito e costas/nuca quando disponíveis) e extraia com precisão "
                "rótulos CURTOS (1 a 3 palavras, máximo 40 caracteres por campo — se a foto não permitir identificar, responda apenas 'Não identificável'):\n"
                "- face_shape: formato predominante do rosto em PT-BR (ex.: Oval, Redondo, Quadrado, Coração, Alongado, Diamante).\n"
                "- hair_length: comprimento real do cabelo em PT-BR (ex.: Curto, Médio, Longo, Muito Longo).\n"
                "- hair_texture: textura natural aparente em PT-BR (ex.: Liso, Ondulado, Cacheado, Crespo).\n"
                "- hair_density: densidade/volume aparente em PT-BR (ex.: Fino, Médio, Volumoso).\n"
                "- hair_color: cor predominante e nuances em PT-BR (ex.: Castanho Escuro, Castanho com Luzes, Loiro Dourado, Preto, Ruivo).\n"
                "Responda APENAS JSON válido em português do Brasil seguindo o schema."
            )

            inputs = self._build_multimodal_inputs(photos_by_angle, prompt)
            interaction = client.interactions.create(
                model=settings.gemini_model,
                input=inputs,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": HairProfileAttributes.model_json_schema(),
                },
            )
            raw = interaction.output_text or "{}"
            return HairProfileAttributes.model_validate(json.loads(raw))
        except Exception as exc:
            logger.warning("Fallback na análise de perfil capilar com Gemini: %s", exc)
            return self._fallback_attributes()

    def generate_hair_suggestions(
        self,
        photo_urls: dict[str, str | None],
        attributes: dict[str, str | None],
        occasion: str,
        outfit_context: dict[str, Any] | None = None,
        weather_context: str | None = None,
    ) -> list[HairSuggestionItem]:
        """Gera 3 opções distintas de penteado para o evento analisando as 4 fotos + look + clima."""
        photos_by_angle: dict[str, bytes | None] = {
            key: self._load_bytes_from_url(photo_urls.get(key)) for key in ANGLE_LABELS
        }
        available_count = sum(1 for v in photos_by_angle.values() if v)

        metal_tone = (outfit_context or {}).get("metal_tone") or "dourado"
        garments_summary = (outfit_context or {}).get("garments_summary") or "look selecionado no Estúdio"

        if not settings.gemini_api_key:
            return self._fallback_suggestions(
                occasion=occasion,
                attributes=attributes,
                metal_tone=metal_tone,
                weather_context=weather_context,
            )

        try:
            client = genai.Client(api_key=settings.gemini_api_key)
            prompt = (
                "Você é uma visagista e hair stylist editorial da ModeLLISA. "
                f"Analise as {available_count} foto(s) reais do rosto e cabelo da pessoa (quando enviadas) "
                "junto com o perfil capilar e o evento escolhido para gerar EXATAMENTE 3 opções DISTINTAS de penteado.\n"
                f"Evento / Ocasião: {occasion}\n"
                f"Perfil capilar identificado: {json.dumps(attributes, ensure_ascii=False)}\n"
                f"Contexto do look (peças, gola/decote e cores): {garments_summary}\n"
                f"Metal predominante do look (metal_tone): {metal_tone}\n"
                f"Clima local: {weather_context or 'Ameno / não informado'}\n\n"
                "Regras obrigatórias:\n"
                "1. Retorne EXATAMENTE 3 sugestões distintas variando as categorias de estilo (use categorias diferentes entre 'preso', 'semi-preso', 'solto', 'trançado').\n"
                "2. Cada sugestão deve ter:\n"
                "   - title: nome editorial claro em PT-BR (ex.: 'Coque Baixo Despojado com Mechas Soltas').\n"
                "   - style_category: exatamente um entre 'preso', 'semi-preso', 'solto', 'trançado'.\n"
                "   - why_it_fits: justificativa personalizada de visagismo conectando o formato do rosto, volume nas laterais/nuca, textura/comprimento real e a ocasião/decote do look (e clima, se relevante).\n"
                "   - difficulty: exatamente um entre 'fácil', 'médio', 'salão'.\n"
                "   - accessories_tip: dica prática de acessório capilar harmonizando com o metal_tone do look.\n"
                "   - step_by_step: resumo direto em 2-4 passos de como executar em casa ou pedir ao cabeleireiro.\n"
                "Responda APENAS JSON válido em português do Brasil."
            )

            inputs: Any = (
                self._build_multimodal_inputs(photos_by_angle, prompt)
                if available_count > 0
                else prompt
            )

            interaction = client.interactions.create(
                model=settings.gemini_model,
                input=inputs,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": HairSuggestionsGenerated.model_json_schema(),
                },
            )
            raw = interaction.output_text or "{}"
            parsed = HairSuggestionsGenerated.model_validate(json.loads(raw))
            if len(parsed.suggestions) >= 3:
                return parsed.suggestions[:3]

            # Completa até 3 caso o modelo retorne menos itens
            fallback = self._fallback_suggestions(occasion, attributes, metal_tone, weather_context)
            combined = list(parsed.suggestions)
            for item in fallback:
                if len(combined) >= 3:
                    break
                combined.append(item)
            return combined[:3]
        except Exception as exc:
            logger.warning("Fallback na geração de sugestões de penteado com Gemini: %s", exc)
            return self._fallback_suggestions(
                occasion=occasion,
                attributes=attributes,
                metal_tone=metal_tone,
                weather_context=weather_context,
            )

    def format_summary_line(self, attrs: dict[str, str | None]) -> str | None:
        parts = []
        if attrs.get("face_shape"):
            parts.append(f"Rosto {attrs['face_shape']}")
        if attrs.get("hair_length"):
            parts.append(f"Comprimento {attrs['hair_length']}")
        if attrs.get("hair_texture"):
            parts.append(str(attrs["hair_texture"]))
        if attrs.get("hair_density"):
            parts.append(f"Volume {attrs['hair_density']}")
        if attrs.get("hair_color"):
            parts.append(str(attrs["hair_color"]))
        return " • ".join(parts) if parts else None

    def _fallback_attributes(self) -> HairProfileAttributes:
        return HairProfileAttributes(
            face_shape="Oval",
            hair_length="Médio",
            hair_texture="Ondulado",
            hair_density="Médio",
            hair_color="Castanho Natural",
        )

    def _fallback_suggestions(
        self,
        occasion: str,
        attributes: dict[str, str | None],
        metal_tone: str,
        weather_context: str | None,
    ) -> list[HairSuggestionItem]:
        face = attributes.get("face_shape") or "Oval"
        length = attributes.get("hair_length") or "Médio"
        texture = attributes.get("hair_texture") or "Ondulado"
        metal_label = (
            "prateado"
            if metal_tone == "prata"
            else "rosé"
            if metal_tone == "rose"
            else "dourado"
        )
        climate_note = (
            f" Considerando o clima ({weather_context}), ajuda a manter o acabamento alinhado."
            if weather_context
            else ""
        )

        return [
            HairSuggestionItem(
                title="Coque Baixo Despojado com Mechas Soltas",
                style_category="preso",
                why_it_fits=(
                    f"Valoriza o rosto {face.lower()} com mechas frontais suaves que emolduram o contorno, "
                    f"enquanto aproveita o comprimento {length.lower()} na nuca para liberar o colo em {occasion}.{climate_note}"
                ),
                difficulty="médio",
                accessories_tip=f"Finalize com um grampo escultural ou presilha minimalista em tom {metal_label}.",
                step_by_step=(
                    "1. Faça risca central ou levemente lateral e solte duas mechas finas na frente. "
                    "2. Prenda um rabo baixo na altura da nuca e torça formando um coque frouxo com grampos. "
                    "3. Afrouxe levemente o topo para volume equilibrado e fixe com spray leve."
                ),
            ),
            HairSuggestionItem(
                title="Semi-Preso Torcido com Ondas Polidas",
                style_category="semi-preso",
                why_it_fits=(
                    f"Equilibra o volume lateral visto nos perfis e destaca a textura {texture.lower()} "
                    f"do comprimento nas costas, trazendo romantismo moderno para {occasion}.{climate_note}"
                ),
                difficulty="fácil",
                accessories_tip=f"Aplique uma presilha francesa ou pente delicado em acabamento {metal_label} no encontro das mechas.",
                step_by_step=(
                    "1. Aplique protetor térmico e modele ondas largas mantendo as pontas naturais. "
                    "2. Separe duas mechas das têmporas, torça suavemente para trás e prenda no centro posterior. "
                    "3. Solte as ondas com os dedos e finalize com óleo leve de brilho."
                ),
            ),
            HairSuggestionItem(
                title="Solto Escovado com Movimento Lateral",
                style_category="solto",
                why_it_fits=(
                    f"Cria leve assimetria que alonga o rosto {face.lower()} e evidencia o caimento "
                    f"{length.lower()} e a naturalidade dos fios {texture.lower()} em {occasion}.{climate_note}"
                ),
                difficulty="salão",
                accessories_tip=f"Use um grampo fino {metal_label} atrás de uma das orelhas para segurar o lado mais polido.",
                step_by_step=(
                    "1. Escove levantando sutilmente a raiz no topo e divida o cabelo em risca lateral profunda. "
                    "2. Modele as pontas voltadas para fora para dar movimento editorial. "
                    "3. Prenda o lado menor atrás da orelha e finalize com spray antifrizz."
                ),
            ),
        ]


hair_service = HairService()
