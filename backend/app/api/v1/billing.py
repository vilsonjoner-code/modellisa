from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import User
from app.schemas.schemas import CheckoutRequest, CheckoutResponse

router = APIRouter(prefix="/billing", tags=["billing"])

PLANS_CATALOG = {
    "free": {
        "name": "ModeLLISA Grátis",
        "price_monthly_brl": 0,
        "price_annual_brl": 0,
        "max_items": 10,
        "weekly_outfits_limit": 5,
        "travel_mode": False,
    },
    "style": {
        "name": "ModeLLISA Estilo",
        "price_monthly_brl": 19.90,
        "price_annual_brl": 14.90,
        "max_items": 100,
        "weekly_outfits_limit": None,
        "travel_mode": True,
    },
    "tryon": {
        "name": "ModeLLISA Provador",
        "price_monthly_brl": 39.90,
        "price_annual_brl": 29.90,
        "max_items": None,
        "weekly_outfits_limit": None,
        "travel_mode": True,
        "popular": True,
    },
}


@router.get("/plans")
async def list_plans() -> dict:
    return {"plans": PLANS_CATALOG}


@router.post("/checkout", response_model=CheckoutResponse)
async def create_checkout_session(
    payload: CheckoutRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
) -> CheckoutResponse:
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado.")

    if not settings.stripe_secret_key:
        user.plan = payload.plan
        await db.commit()
        return CheckoutResponse(
            checkout_url=f"{settings.frontend_url}/?plan={payload.plan}&checkout=demo&uid={user_id}",
            plan=payload.plan,
            mode="demo",
        )

    return CheckoutResponse(
        checkout_url=f"{settings.frontend_url}/?plan={payload.plan}&checkout=ready",
        plan=payload.plan,
        mode="stripe",
    )
