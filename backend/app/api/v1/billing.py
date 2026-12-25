from fastapi import APIRouter, Depends

from app.core.config import settings
from app.core.security import get_current_user_id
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
) -> CheckoutResponse:
    if not settings.stripe_secret_key:
        return CheckoutResponse(
            checkout_url=f"{settings.frontend_url}/?plan={payload.plan}&checkout=demo&uid={user_id}",
            plan=payload.plan,
            mode="demo",
        )

    # Stripe checkout integration point when STRIPE_SECRET_KEY is configured
    return CheckoutResponse(
        checkout_url=f"{settings.frontend_url}/?plan={payload.plan}&checkout=ready",
        plan=payload.plan,
        mode="stripe",
    )
