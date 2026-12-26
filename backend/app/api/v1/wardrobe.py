import asyncio
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Garment, User
from app.schemas.schemas import GarmentCreate, GarmentResponse, UploadGarmentsResponse
from app.services.r2_service import r2_service
from app.services.vision_service import vision_service

router = APIRouter(prefix="/wardrobe", tags=["wardrobe"])

FREE_PLAN_MAX_ITEMS = 10
STYLE_PLAN_MAX_ITEMS = 100


async def _get_remaining_slots(user_id: str, db: AsyncSession) -> int | None:
    """Returns remaining garment slots (None = unlimited) or raises HTTP 402 if already at limit."""
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )

    tier = user.plan_tier
    if tier == "tryon":
        return None

    current_count = (
        await db.scalar(select(func.count(Garment.id)).where(Garment.user_id == user_id))
    ) or 0

    if tier == "free":
        remaining = FREE_PLAN_MAX_ITEMS - current_count
        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    "Limite de 10 peças do plano Grátis atingido. "
                    "Faça upgrade para o ModeLLISA Estilo (até 100 peças) ou Provador (peças ilimitadas)."
                ),
            )
        return remaining

    if tier == "style":
        remaining = STYLE_PLAN_MAX_ITEMS - current_count
        if remaining <= 0:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail=(
                    "Limite de 100 peças do plano Estilo atingido. "
                    "Faça upgrade para o ModeLLISA Provador para peças ilimitadas."
                ),
            )
        return remaining

    return None


@router.get("/items", response_model=list[GarmentResponse])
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


@router.post("/items", response_model=GarmentResponse, status_code=status.HTTP_201_CREATED)
@router.post("/garments", response_model=GarmentResponse, status_code=status.HTTP_201_CREATED)
async def create_garment(
    payload: GarmentCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> GarmentResponse:
    await _get_remaining_slots(user_id, db)

    garment = Garment(user_id=user_id, **payload.model_dump())
    db.add(garment)
    await db.commit()
    await db.refresh(garment)
    return GarmentResponse.model_validate(garment)


@router.post(
    "/items/upload",
    response_model=UploadGarmentsResponse,
    status_code=status.HTTP_201_CREATED,
)
@router.post(
    "/garments/upload",
    response_model=UploadGarmentsResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_and_catalog_garment(
    file: UploadFile = File(...),
    mode: Literal["single_item", "person_photo"] = Form(default="single_item"),
    name: str | None = Form(default=None),
    brand: str | None = Form(default=None),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UploadGarmentsResponse:
    remaining_slots = await _get_remaining_slots(user_id, db)

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Arquivo vazio.")

    mime_type = file.content_type or "image/jpeg"

    if mode == "person_photo":
        detected = await asyncio.to_thread(
            vision_service.detect_outfit_pieces, raw_bytes, mime_type
        )
        total_detected = len(detected)

        if remaining_slots is not None and total_detected > remaining_slots:
            to_process = detected[:remaining_slots]
            skipped = total_detected - remaining_slots
        else:
            to_process = detected
            skipped = 0

        cutouts = await asyncio.gather(
            *[
                asyncio.to_thread(vision_service.crop_and_cutout_box, raw_bytes, piece.box_2d)
                for piece in to_process
            ]
        )

        created_rows: list[Garment] = []
        for piece, (cutout_bytes, cutout_mime) in zip(to_process, cutouts):
            cutout_ext = "webp" if "webp" in cutout_mime else "png"
            cutout_url = r2_service.upload_bytes(
                cutout_bytes,
                folder="cutouts",
                extension=cutout_ext,
                content_type=cutout_mime,
            )
            garment = Garment(
                user_id=user_id,
                name=piece.name,
                category=piece.category,
                color=piece.color,
                color_hex=piece.color_hex,
                neutrality=piece.neutrality,
                brand=(brand or "").strip() or None,
                fabric=piece.fabric,
                season=piece.season,
                ideal_temp_min_c=piece.ideal_temp_min_c,
                ideal_temp_max_c=piece.ideal_temp_max_c,
                metal_tone=piece.metal_tone,
                occasions=piece.occasions or ["Casual"],
                image_url=cutout_url,
                cutout_url=cutout_url,
            )
            db.add(garment)
            created_rows.append(garment)

        await db.commit()
        for row in created_rows:
            await db.refresh(row)

        msg = f"{len(created_rows)} peça(s) fatiada(s) e recortada(s) do seu look no espelho."
        if skipped > 0:
            msg += (
                f" {skipped} peça(s) adicional(is) não foi(ram) salva(s) por atingir o limite do seu plano."
            )

        return UploadGarmentsResponse(
            mode="person_photo",
            items=[GarmentResponse.model_validate(r) for r in created_rows],
            skipped_due_to_limit=skipped,
            message=msg,
        )

    # Default mode: single_item
    fallback_name = (name or "").strip() or (file.filename or "Peça Catalogada").rsplit(".", 1)[0]
    (cutout_bytes, cutout_mime), tags = await asyncio.gather(
        asyncio.to_thread(vision_service.remove_background_and_center, raw_bytes),
        asyncio.to_thread(vision_service.analyze_garment, raw_bytes, mime_type, fallback_name),
    )

    cutout_ext = "webp" if "webp" in cutout_mime else "png"
    cutout_url = r2_service.upload_bytes(
        cutout_bytes,
        folder="cutouts",
        extension=cutout_ext,
        content_type=cutout_mime,
    )

    if r2_service.configured:
        orig_ext = mime_type.split("/")[-1] if "/" in mime_type else "jpg"
        original_url = r2_service.upload_bytes(
            raw_bytes, folder="originals", extension=orig_ext, content_type=mime_type
        )
    else:
        original_url = cutout_url

    garment = Garment(
        user_id=user_id,
        name=(name or "").strip() or tags.name,
        category=tags.category,
        color=tags.color,
        color_hex=tags.color_hex,
        neutrality=tags.neutrality,
        brand=(brand or "").strip() or None,
        fabric=tags.fabric,
        season=tags.season,
        ideal_temp_min_c=tags.ideal_temp_min_c,
        ideal_temp_max_c=tags.ideal_temp_max_c,
        metal_tone=tags.metal_tone,
        occasions=tags.occasions or ["Casual"],
        image_url=original_url,
        cutout_url=cutout_url,
    )
    db.add(garment)
    await db.commit()
    await db.refresh(garment)

    return UploadGarmentsResponse(
        mode="single_item",
        items=[GarmentResponse.model_validate(garment)],
        skipped_due_to_limit=0,
        message=f"Peça '{garment.name}' recortada e catalogada com sucesso.",
    )


@router.patch("/items/{garment_id}/favorite", response_model=GarmentResponse)
async def toggle_favorite_garment(
    garment_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> GarmentResponse:
    garment = await db.get(Garment, garment_id)
    if not garment or garment.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Peça não encontrada.")
    garment.favorite = not garment.favorite
    await db.commit()
    await db.refresh(garment)
    return GarmentResponse.model_validate(garment)


@router.delete("/items/{garment_id}", status_code=status.HTTP_204_NO_CONTENT)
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
