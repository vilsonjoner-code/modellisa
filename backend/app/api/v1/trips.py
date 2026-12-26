import asyncio

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, Trip, TripDayOutfit, TripPackedItem, User
from app.schemas.schemas import (
    TripDayOutfitResponse,
    TripNailRecommendation,
    TripPackedItemResponse,
    TripPackedItemToggleRequest,
    TripPlanRequest,
    TripPlanResponse,
)
from app.services.packing_engine import packing_engine
from app.services.weather_service import weather_service

router = APIRouter(prefix="/trips", tags=["trips"])


def _serialize_trip(trip: Trip) -> TripPlanResponse:
    nail = (
        TripNailRecommendation.model_validate(trip.trip_nail_recommendation)
        if trip.trip_nail_recommendation
        else None
    )
    packed = [TripPackedItemResponse.model_validate(item) for item in trip.packed_items]
    outfits = sorted(
        [TripDayOutfitResponse.model_validate(o) for o in trip.day_outfits],
        key=lambda o: (o.day_number, {"embarque": 0, "dia": 1, "noite": 2}.get(o.shift, 3)),
    )
    return TripPlanResponse(
        id=trip.id,
        destination=trip.destination,
        start_date=trip.start_date,
        end_date=trip.end_date,
        luggage_type=trip.luggage_type or "bordo_10kg",
        climate_note=trip.climate_note,
        min_temp_c=trip.min_temp_c,
        max_temp_c=trip.max_temp_c,
        rain_chance_pct=trip.rain_chance_pct,
        weather_source=trip.weather_source or "seasonal-estimate",
        occasions=trip.occasions or [],
        accessories_note=trip.accessories_note,
        trip_nail_recommendation=nail,
        packed_items=packed,
        day_outfits=outfits,
        capsule_outfits_count=trip.capsule_outfits_count or len(outfits),
    )


@router.get("", response_model=list[TripPlanResponse])
@router.get("/", response_model=list[TripPlanResponse])
async def list_trips(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> list[TripPlanResponse]:
    stmt = (
        select(Trip)
        .where(Trip.user_id == user_id)
        .options(selectinload(Trip.packed_items), selectinload(Trip.day_outfits))
        .order_by(Trip.created_at.desc())
    )
    rows = (await db.scalars(stmt)).all()
    return [_serialize_trip(t) for t in rows]


@router.post("/generate", response_model=TripPlanResponse, status_code=status.HTTP_201_CREATED)
@router.post("/plan", response_model=TripPlanResponse, status_code=status.HTTP_201_CREATED)
async def generate_trip_plan(
    payload: TripPlanRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> TripPlanResponse:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    if user.plan_tier == "free":
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=(
                "O Modo Mala Inteligente está disponível a partir do plano ModeLLISA Estilo (R$ 19,90/mês). "
                "Faça upgrade para desbloquear."
            ),
        )

    forecast = await weather_service.get_trip_forecast(
        destination=payload.destination,
        start_date_str=payload.start_date,
        end_date_str=payload.end_date,
    )

    garments = (await db.scalars(select(Garment).where(Garment.user_id == user_id))).all()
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
        for g in garments
    ]

    plan = await asyncio.to_thread(
        packing_engine.generate_trip_plan,
        payload.destination,
        payload.start_date,
        payload.end_date,
        payload.luggage_type,
        payload.occasions,
        forecast,
        garment_dicts,
    )

    trip = Trip(
        user_id=user_id,
        destination=forecast.resolved_destination,
        start_date=payload.start_date,
        end_date=payload.end_date,
        luggage_type=payload.luggage_type,
        climate_note=forecast.climate_note,
        min_temp_c=forecast.min_temp_c,
        max_temp_c=forecast.max_temp_c,
        rain_chance_pct=forecast.rain_chance_pct,
        weather_source=forecast.weather_source,
        occasions=payload.occasions,
        packing_list=[],
        accessories_note=plan.accessories_note,
        trip_nail_recommendation=plan.trip_nail_recommendation.model_dump(),
        capsule_outfits_count=len(plan.day_outfits),
    )
    db.add(trip)
    await db.flush()

    for item in plan.packed_items:
        db.add(
            TripPackedItem(
                trip_id=trip.id,
                garment_id=item.garment_id,
                role=item.role,
                wear_in_transit=item.wear_in_transit,
                planned_uses=item.planned_uses,
                is_packed=False,
            )
        )

    for outfit in plan.day_outfits:
        db.add(
            TripDayOutfit(
                trip_id=trip.id,
                day_number=outfit.day_number,
                day_label=outfit.day_label,
                shift=outfit.shift,
                occasion=outfit.occasion,
                title=outfit.title,
                rationale=outfit.rationale,
                garment_ids=outfit.garment_ids,
            )
        )

    await db.commit()

    saved = await db.scalar(
        select(Trip)
        .where(Trip.id == trip.id)
        .options(selectinload(Trip.packed_items), selectinload(Trip.day_outfits))
    )
    assert saved is not None
    return _serialize_trip(saved)


@router.patch("/{trip_id}/items/{item_id}", response_model=TripPackedItemResponse)
async def toggle_packed_item(
    trip_id: str,
    item_id: str,
    payload: TripPackedItemToggleRequest | None = None,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> TripPackedItemResponse:
    trip = await db.get(Trip, trip_id)
    if not trip or trip.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Viagem não encontrada.")

    item = await db.get(TripPackedItem, item_id)
    if not item or item.trip_id != trip_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item da mala não encontrado.")

    if payload is not None and payload.is_packed is not None:
        item.is_packed = payload.is_packed
    else:
        item.is_packed = not item.is_packed

    await db.commit()
    await db.refresh(item)
    return TripPackedItemResponse.model_validate(item)


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trip(
    trip_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> None:
    trip = await db.get(Trip, trip_id)
    if not trip or trip.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Viagem não encontrada.")
    await db.delete(trip)
    await db.commit()
