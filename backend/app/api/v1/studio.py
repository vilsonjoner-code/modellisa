import asyncio
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, Outfit, User
from app.schemas.schemas import (
    OutfitCreateRequest,
    OutfitRecommendRequest,
    OutfitResponse,
    TryOnRequest,
    TryOnResponse,
    WeatherResponse,
)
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
