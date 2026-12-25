from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user_id,
    get_password_hash,
    verify_password,
)
from app.models.models import User
from app.schemas.schemas import (
    LoginRequest,
    MeasurementsUpdateRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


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
        tryon_credits=3,
        onboarding_completed=False,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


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
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
async def get_me(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> UserResponse:
    user = await _get_user_or_404(user_id, db)
    return UserResponse.model_validate(user)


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
    return UserResponse.model_validate(user)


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
    return UserResponse.model_validate(user)
