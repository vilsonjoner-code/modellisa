from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import User
from app.schemas.schemas import CheckoutRequest, CheckoutResponse

router = APIRouter(prefix="/billing", tags=["billing"])

PLANS_CATALOG = {
    "free": {"name": "Essencial", "price_brl": 0, "tryon_credits": 3},
    "atelier": {"name": "Atelier", "price_brl": 39, "tryon_credits": 30},
    "maison": {"name": "Maison", "price_brl": 89, "tryon_credits": 120},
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
        # Demo/sandbox mode: immediately upgrade the user's plan in PostgreSQL
        user.plan = payload.plan
        user.tryon_credits = PLANS_CATALOG[payload.plan]["tryon_credits"]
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
