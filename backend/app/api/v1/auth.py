import asyncio
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user_id,
    get_password_hash,
    verify_password,
)
from app.models.models import User, UserHairProfile
from app.schemas.schemas import (
    LoginRequest,
    MeasurementsUpdateRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    TokenResponse,
    UserHairProfileResponse,
    UserResponse,
)
from app.services.hair_service import hair_service
from app.services.r2_service import r2_service

router = APIRouter(prefix="/auth", tags=["auth"])


def _serialize_hair_profile(profile: UserHairProfile | None) -> UserHairProfileResponse:
    if profile is None:
        return UserHairProfileResponse(photos_count=0, is_complete=False)
    urls = [
        profile.front_face_url,
        profile.left_profile_url,
        profile.right_profile_url,
        profile.back_neck_url,
    ]
    photos_count = sum(1 for u in urls if u)
    return UserHairProfileResponse(
        front_face_url=profile.front_face_url,
        left_profile_url=profile.left_profile_url,
        right_profile_url=profile.right_profile_url,
        back_neck_url=profile.back_neck_url,
        face_shape=profile.face_shape,
        hair_length=profile.hair_length,
        hair_texture=profile.hair_texture,
        hair_density=profile.hair_density,
        hair_color=profile.hair_color,
        updated_at=profile.updated_at,
        photos_count=photos_count,
        is_complete=photos_count == 4,
    )


async def _serialize_user(user: User, db: AsyncSession) -> UserResponse:
    hair_record = await db.scalar(
        select(UserHairProfile).where(UserHairProfile.user_id == user.id)
    )
    base = UserResponse.model_validate(user)
    base.hair_profile_details = _serialize_hair_profile(hair_record)
    return base


async def _get_user_or_404(user_id: str, db: AsyncSession) -> User:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )
    return user


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    existing = await db.scalar(select(User).where(User.email == normalized_email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma conta cadastrada com este e-mail.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        hashed_password=get_password_hash(payload.password),
        city=payload.city.strip() or "São Paulo, BR",
        plan="free",
        onboarding_completed=False,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=await _serialize_user(user, db))


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    normalized_email = payload.email.strip().lower()
    user = await db.scalar(select(User).where(User.email == normalized_email))
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
        )

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=await _serialize_user(user, db))


@router.get("/me", response_model=UserResponse)
async def get_me(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    user = await _get_user_or_404(user_id, db)
    return await _serialize_user(user, db)


@router.put("/me/profile", response_model=UserResponse)
async def update_profile(
    payload: ProfileUpdateRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    user = await _get_user_or_404(user_id, db)

    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.city is not None:
        user.city = payload.city.strip()
    if payload.segment is not None:
        user.segment = payload.segment
    if payload.style_archetypes is not None:
        user.style_archetypes = payload.style_archetypes
    if payload.hair_profile is not None:
        user.hair_profile = payload.hair_profile.strip() or None
    if payload.onboarding_completed is not None:
        user.onboarding_completed = payload.onboarding_completed

    await db.commit()
    await db.refresh(user)
    return await _serialize_user(user, db)


@router.put("/me/measurements", response_model=UserResponse)
async def update_measurements(
    payload: MeasurementsUpdateRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    user = await _get_user_or_404(user_id, db)

    if payload.height_cm is not None:
        user.height_cm = payload.height_cm
    if payload.weight_kg is not None:
        user.weight_kg = payload.weight_kg
    if payload.bust_cm is not None:
        user.bust_cm = payload.bust_cm
    if payload.waist_cm is not None:
        user.waist_cm = payload.waist_cm
    if payload.hips_cm is not None:
        user.hips_cm = payload.hips_cm

    await db.commit()
    await db.refresh(user)
    return await _serialize_user(user, db)


@router.get("/me/hair-profile", response_model=UserHairProfileResponse)
async def get_hair_profile(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserHairProfileResponse:
    await _get_user_or_404(user_id, db)
    hair_record = await db.scalar(
        select(UserHairProfile).where(UserHairProfile.user_id == user_id)
    )
    return _serialize_hair_profile(hair_record)


@router.post("/me/hair-profile", response_model=UserHairProfileResponse)
async def upload_hair_profile_photos(
    front_face: UploadFile | None = File(default=None),
    left_profile: UploadFile | None = File(default=None),
    right_profile: UploadFile | None = File(default=None),
    back_neck: UploadFile | None = File(default=None),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserHairProfileResponse:
    user = await _get_user_or_404(user_id, db)

    incoming: dict[str, UploadFile | None] = {
        "front_face": front_face,
        "left_profile": left_profile,
        "right_profile": right_profile,
        "back_neck": back_neck,
    }
    provided = {k: v for k, v in incoming.items() if v is not None}
    if not provided:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Envie ao menos uma foto (front_face, left_profile, right_profile ou back_neck).",
        )

    hair_record = await db.scalar(
        select(UserHairProfile).where(UserHairProfile.user_id == user_id)
    )
    if hair_record is None:
        hair_record = UserHairProfile(user_id=user_id)
        db.add(hair_record)

    fresh_bytes: dict[str, bytes] = {}
    for angle_key, upload_file in provided.items():
        raw = await upload_file.read()
        if not raw:
            continue
        prepared_bytes, ext, mime = await asyncio.to_thread(
            hair_service.prepare_photo_for_storage, raw
        )
        fresh_bytes[angle_key] = prepared_bytes
        stored_url = r2_service.upload_bytes(
            prepared_bytes,
            folder=f"hair-profiles/{user_id}",
            extension=ext,
            content_type=mime,
        )
        setattr(hair_record, f"{angle_key}_url", stored_url)

    if not fresh_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Os arquivos enviados estão vazios.",
        )

    photo_urls = {
        "front_face": hair_record.front_face_url,
        "left_profile": hair_record.left_profile_url,
        "right_profile": hair_record.right_profile_url,
        "back_neck": hair_record.back_neck_url,
    }

    attrs = await asyncio.to_thread(
        hair_service.analyze_hair_profile,
        photo_urls,
        fresh_bytes,
    )

    hair_record.face_shape = (attrs.face_shape or "").strip()[:60] or None
    hair_record.hair_length = (attrs.hair_length or "").strip()[:60] or None
    hair_record.hair_texture = (attrs.hair_texture or "").strip()[:60] or None
    hair_record.hair_density = (attrs.hair_density or "").strip()[:60] or None
    hair_record.hair_color = (attrs.hair_color or "").strip()[:80] or None
    hair_record.updated_at = datetime.now(UTC)

    summary = hair_service.format_summary_line(attrs.model_dump())
    if summary:
        user.hair_profile = summary[:160]

    await db.commit()
    await db.refresh(hair_record)
    return _serialize_hair_profile(hair_record)
