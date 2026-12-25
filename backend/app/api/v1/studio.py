from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, Outfit
from app.schemas.schemas import (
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


@router.get("/weather", response_model=WeatherResponse)
async def get_weather(city: str = "São Paulo") -> WeatherResponse:
    return await weather_service.get_weather(city)


@router.post("/recommend", response_model=OutfitResponse)
async def recommend_outfit(
    payload: OutfitRecommendRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> OutfitResponse:
    weather = await weather_service.get_weather(payload.city)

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
            "season": g.season,
        }
        for g in rows
    ]

    generated = styling_service.recommend_outfit(
        garments=garment_dicts,
        occasion=payload.occasion,
        weather=weather,
    )

    outfit = Outfit(
        user_id=user_id,
        title=generated.title,
        occasion=payload.occasion,
        weather_fit=f"{weather.temperature_c:.0f}°C · {weather.condition}",
        rationale=generated.rationale,
        garment_ids=generated.garment_ids,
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
    return tryon_service.generate_tryon(garment_names=names, pose_prompt=payload.pose_prompt)
