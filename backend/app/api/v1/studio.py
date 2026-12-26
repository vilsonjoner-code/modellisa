import asyncio
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, Outfit, User, UserHairProfile
from app.schemas.schemas import (
    HairSuggestionsRequest,
    HairSuggestionsResponse,
    OutfitCreateRequest,
    OutfitHairstyleUpdateRequest,
    OutfitRecommendRequest,
    OutfitResponse,
    TryOnRequest,
    TryOnResponse,
    WeatherResponse,
)
from app.services.hair_service import hair_service
from app.services.styling_service import styling_service
from app.services.tryon_service import tryon_service
from app.services.weather_service import weather_service

router = APIRouter(prefix="/studio", tags=["studio"])

FREE_PLAN_MAX_WEEKLY_OUTFITS = 5


async def _enforce_weekly_outfit_limit(user_id: str, db: AsyncSession) -> User:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )
    if user.plan_tier == "free":
        since = datetime.now(UTC) - timedelta(days=7)
        weekly_count = await db.scalar(
            select(func.count(Outfit.id)).where(
                Outfit.user_id == user_id,
                Outfit.created_at >= since,
            )
        )
        if (weekly_count or 0) >= FREE_PLAN_MAX_WEEKLY_OUTFITS:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    f"Limite semanal do plano Grátis atingido ({FREE_PLAN_MAX_WEEKLY_OUTFITS} looks/semana). "
                    "Faça upgrade para o ModeLLISA Estilo ou Provador para looks ilimitados."
                ),
            )
    return user


@router.get("/weather", response_model=WeatherResponse)
async def get_weather(city: str = "São Paulo") -> WeatherResponse:
    return await weather_service.get_weather(city)


@router.get("/outfits", response_model=list[OutfitResponse])
async def list_outfits(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> list[OutfitResponse]:
    rows = (
        await db.scalars(
            select(Outfit).where(Outfit.user_id == user_id).order_by(Outfit.created_at.desc())
        )
    ).all()
    return [OutfitResponse.model_validate(row) for row in rows]


@router.post("/outfits", response_model=OutfitResponse, status_code=status.HTTP_201_CREATED)
async def create_outfit(
    payload: OutfitCreateRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> OutfitResponse:
    await _enforce_weekly_outfit_limit(user_id, db)

    data = payload.model_dump()
    outfit = Outfit(user_id=user_id, **data)
    db.add(outfit)
    await db.commit()
    await db.refresh(outfit)
    return OutfitResponse.model_validate(outfit)


@router.post("/recommend", response_model=OutfitResponse)
async def recommend_outfit(
    payload: OutfitRecommendRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> OutfitResponse:
    user = await _enforce_weekly_outfit_limit(user_id, db)
    weather = await weather_service.get_weather(payload.city or user.city)

    stmt = select(Garment).where(Garment.user_id == user_id)
    if payload.garment_ids:
        stmt = stmt.where(Garment.id.in_(payload.garment_ids))
    rows = (await db.scalars(stmt)).all()

    garment_dicts = [
        {
            "id": g.id,
            "name": g.name,
            "category": g.category,
            "color": g.color,
            "neutrality": g.neutrality,
            "season": g.season,
            "ideal_temp_min_c": g.ideal_temp_min_c,
            "ideal_temp_max_c": g.ideal_temp_max_c,
            "metal_tone": g.metal_tone,
        }
        for g in rows
    ]

    user_profile = {
        "segment": user.segment,
        "style_archetypes": user.style_archetypes,
        "hair_profile": user.hair_profile,
        "height_cm": user.height_cm,
        "weight_kg": user.weight_kg,
        "bust_cm": user.bust_cm,
        "waist_cm": user.waist_cm,
        "hips_cm": user.hips_cm,
        "plan_tier": user.plan_tier,
    }

    generated = await asyncio.to_thread(
        styling_service.recommend_outfit,
        garment_dicts,
        payload.occasion,
        weather,
        user_profile,
    )

    outfit = Outfit(
        user_id=user_id,
        title=generated.title,
        occasion=payload.occasion,
        weather_fit=f"{weather.temperature_c:.0f}°C · {weather.condition}",
        rationale=generated.rationale,
        garment_ids=generated.garment_ids,
        finishing_touch=generated.finishing_touch.model_dump(),
        saved=True,
    )
    db.add(outfit)
    await db.commit()
    await db.refresh(outfit)
    return OutfitResponse.model_validate(outfit)


@router.post("/tryon", response_model=TryOnResponse)
async def virtual_tryon(
    payload: TryOnRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> TryOnResponse:
    stmt = select(Garment).where(
        Garment.user_id == user_id,
        Garment.id.in_(payload.garment_ids),
    )
    rows = (await db.scalars(stmt)).all()
    names = [g.name for g in rows] or payload.garment_ids
    return await asyncio.to_thread(
        tryon_service.generate_tryon,
        names,
        payload.pose_prompt,
    )


@router.post("/hair-suggestions", response_model=HairSuggestionsResponse)
async def generate_hair_suggestions(
    payload: HairSuggestionsRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> HairSuggestionsResponse:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )

    hair_record = await db.scalar(
        select(UserHairProfile).where(UserHairProfile.user_id == user_id)
    )

    photo_urls = {
        "front_face": hair_record.front_face_url if hair_record else None,
        "left_profile": hair_record.left_profile_url if hair_record else None,
        "right_profile": hair_record.right_profile_url if hair_record else None,
        "back_neck": hair_record.back_neck_url if hair_record else None,
    }
    photos_count = sum(1 for u in photo_urls.values() if u)

    attributes = {
        "face_shape": hair_record.face_shape if hair_record else None,
        "hair_length": hair_record.hair_length if hair_record else None,
        "hair_texture": hair_record.hair_texture if hair_record else None,
        "hair_density": hair_record.hair_density if hair_record else None,
        "hair_color": hair_record.hair_color if hair_record else None,
        "legacy_summary": user.hair_profile,
    }

    garment_ids_to_load: list[str] = []
    if payload.outfit_id:
        outfit = await db.get(Outfit, payload.outfit_id)
        if outfit and outfit.user_id == user_id:
            garment_ids_to_load = list(outfit.garment_ids or [])
    elif payload.garment_ids:
        garment_ids_to_load = list(payload.garment_ids)

    outfit_context: dict[str, str] = {}
    if garment_ids_to_load:
        garments = (
            await db.scalars(
                select(Garment).where(
                    Garment.user_id == user_id,
                    Garment.id.in_(garment_ids_to_load),
                )
            )
        ).all()
        if garments:
            summary_parts = [
                f"{g.name} ({g.category}, {g.color}"
                + (f", metal {g.metal_tone}" if g.metal_tone and g.metal_tone != "nenhum" else "")
                + ")"
                for g in garments
            ]
            outfit_context["garments_summary"] = "; ".join(summary_parts)
            metals = [g.metal_tone for g in garments if g.metal_tone and g.metal_tone != "nenhum"]
            if metals:
                outfit_context["metal_tone"] = metals[0]

    weather_context = (payload.weather_context or "").strip() or None
    if not weather_context and user.city:
        try:
            weather = await weather_service.get_weather(user.city)
            weather_context = f"{weather.temperature_c:.0f}°C, {weather.condition}, umidade {weather.humidity}%"
        except Exception:
            weather_context = None

    all_suggestions = await asyncio.to_thread(
        hair_service.generate_hair_suggestions,
        photo_urls,
        attributes,
        payload.occasion,
        outfit_context,
        weather_context,
    )

    plan_tier = user.plan_tier
    if plan_tier == "free":
        basic_first = all_suggestions[0] if all_suggestions else None
        visible = [basic_first] if basic_first else []
        return HairSuggestionsResponse(
            occasion=payload.occasion,
            weather_context=weather_context,
            plan_tier=plan_tier,
            total_generated=len(all_suggestions),
            unlocked_count=len(visible),
            upgrade_required=True,
            upgrade_message=(
                "Plano Grátis exibe 1 opção básica de penteado. Faça upgrade para ModeLLISA Estilo ou "
                "Provador para liberar as 3 opções completas com justificativa de visagismo, acessórios e passo a passo."
            ),
            hair_profile_complete=photos_count == 4,
            photos_count=photos_count,
            suggestions=visible,
        )

    return HairSuggestionsResponse(
        occasion=payload.occasion,
        weather_context=weather_context,
        plan_tier=plan_tier,
        total_generated=len(all_suggestions),
        unlocked_count=len(all_suggestions),
        upgrade_required=False,
        upgrade_message=None,
        hair_profile_complete=photos_count == 4,
        photos_count=photos_count,
        suggestions=all_suggestions,
    )


@router.patch("/outfits/{outfit_id}/hairstyle", response_model=OutfitResponse)
async def save_outfit_hairstyle(
    outfit_id: str,
    payload: OutfitHairstyleUpdateRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> OutfitResponse:
    outfit = await db.get(Outfit, outfit_id)
    if not outfit or outfit.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Look não encontrado.",
        )

    existing = dict(outfit.finishing_touch) if isinstance(outfit.finishing_touch, dict) else {}
    if not existing:
        existing = {
            "proportion_tip": "Equilíbrio personalizado no Estúdio ModeLLISA.",
            "accessories": payload.selected_hairstyle.accessories_tip,
            "nails": {
                "color_name": "Nude Linho",
                "color_hex": "#D8C3A5",
                "note": "Harmonia clássica com o look.",
            },
        }
    existing["hairstyle"] = payload.selected_hairstyle.title
    existing["selected_hairstyle"] = payload.selected_hairstyle.model_dump()
    outfit.finishing_touch = existing

    await db.commit()
    await db.refresh(outfit)
    return OutfitResponse.model_validate(outfit)
