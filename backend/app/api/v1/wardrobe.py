from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment
from app.schemas.schemas import GarmentCreate, GarmentResponse
from app.services.r2_service import r2_service
from app.services.vision_service import vision_service

router = APIRouter(prefix="/wardrobe", tags=["wardrobe"])


@router.get("/garments", response_model=list[GarmentResponse])
async def list_garments(
    category: str | None = None,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> list[GarmentResponse]:
    stmt = select(Garment).where(Garment.user_id == user_id).order_by(Garment.created_at.desc())
    if category:
        stmt = stmt.where(Garment.category == category)
    rows = (await db.scalars(stmt)).all()
    return [GarmentResponse.model_validate(row) for row in rows]


@router.post("/garments", response_model=GarmentResponse, status_code=status.HTTP_201_CREATED)
async def create_garment(
    payload: GarmentCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> GarmentResponse:
    garment = Garment(user_id=user_id, **payload.model_dump())
    db.add(garment)
    await db.commit()
    await db.refresh(garment)
    return GarmentResponse.model_validate(garment)


@router.post("/garments/upload", response_model=GarmentResponse, status_code=status.HTTP_201_CREATED)
async def upload_and_catalog_garment(
    file: UploadFile = File(...),
    name: str | None = Form(default=None),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> GarmentResponse:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Arquivo vazio.")

    mime_type = file.content_type or "image/jpeg"
    ext = mime_type.split("/")[-1] if "/" in mime_type else "jpg"

    original_url = r2_service.upload_bytes(
        raw_bytes, folder="originals", extension=ext, content_type=mime_type
    )
    cutout_bytes = vision_service.remove_background(raw_bytes)
    cutout_url = r2_service.upload_bytes(
        cutout_bytes, folder="cutouts", extension="png", content_type="image/png"
    )

    tags = vision_service.analyze_garment(
        raw_bytes,
        mime_type=mime_type,
        fallback_name=name or (file.filename or "Peça Catalogada"),
    )

    garment = Garment(
        user_id=user_id,
        name=name or tags.name,
        category=tags.category,
        color=tags.color,
        color_hex=tags.color_hex,
        fabric=tags.fabric,
        season=tags.season,
        occasions=tags.occasions or ["Casual"],
        image_url=original_url,
        cutout_url=cutout_url,
    )
    db.add(garment)
    await db.commit()
    await db.refresh(garment)
    return GarmentResponse.model_validate(garment)


@router.delete("/garments/{garment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_garment(
    garment_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> None:
    garment = await db.get(Garment, garment_id)
    if not garment or garment.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Peça não encontrada.")
    await db.delete(garment)
    await db.commit()
