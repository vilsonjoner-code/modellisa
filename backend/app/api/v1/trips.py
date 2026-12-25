from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, Trip, User
from app.schemas.schemas import PackingItemSchema, TripPlanRequest, TripPlanResponse
from app.services.packing_engine import packing_engine
from app.services.weather_service import weather_service

router = APIRouter(prefix="/trips", tags=["trips"])


@router.get("/", response_model=list[TripPlanResponse])
async def list_trips(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> list[TripPlanResponse]:
    rows = (
        await db.scalars(
            select(Trip).where(Trip.user_id == user_id).order_by(Trip.created_at.desc())
        )
    ).all()
    return [
        TripPlanResponse(
            id=t.id,
            destination=t.destination,
            start_date=t.start_date,
            end_date=t.end_date,
            climate_note=t.climate_note,
            occasions=t.occasions,
            packing_list=[PackingItemSchema.model_validate(item) for item in t.packing_list],
            capsule_outfits_count=t.capsule_outfits_count,
        )
        for t in rows
    ]


@router.post("/plan", response_model=TripPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_trip_plan(
    payload: TripPlanRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> TripPlanResponse:
    user = await db.get(User, user_id)
    if user and user.plan_tier == "free":
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=(
                "O Modo Mala de Viagem Inteligente está disponível a partir do plano ModeLLISA Estilo. "
                "Faça upgrade para desbloquear."
            ),
        )

    weather = await weather_service.get_weather(payload.destination)
    garments = (await db.scalars(select(Garment).where(Garment.user_id == user_id))).all()

    garment_dicts = [{"id": g.id, "category": g.category, "season": g.season} for g in garments]
    packing_items, outfits_count = packing_engine.generate_capsule(
        garments=garment_dicts,
        start_date=payload.start_date,
        end_date=payload.end_date,
    )

    climate_note = (
        f"Previsão estimada para {weather.city}: {weather.min_c:.0f}°C – {weather.max_c:.0f}°C "
        f"({weather.condition}). {weather.advice}"
    )

    trip = Trip(
        user_id=user_id,
        destination=payload.destination,
        start_date=payload.start_date,
        end_date=payload.end_date,
        climate_note=climate_note,
        occasions=payload.occasions,
        packing_list=[item.model_dump() for item in packing_items],
        capsule_outfits_count=outfits_count,
    )
    db.add(trip)
    await db.commit()
    await db.refresh(trip)

    return TripPlanResponse(
        id=trip.id,
        destination=trip.destination,
        start_date=trip.start_date,
        end_date=trip.end_date,
        climate_note=trip.climate_note,
        occasions=trip.occasions,
        packing_list=packing_items,
        capsule_outfits_count=trip.capsule_outfits_count,
    )
