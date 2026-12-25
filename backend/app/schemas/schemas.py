from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

GarmentCategory = Literal[
    "top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory"
]
Season = Literal["spring", "summer", "autumn", "winter", "all"]
PlanType = Literal["free", "atelier", "maison"]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    city: str = "São Paulo, BR"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: EmailStr
    city: str
    style_archetypes: list[str]
    plan: str
    tryon_credits: int


class GarmentCreate(BaseModel):
    name: str
    category: GarmentCategory = "top"
    color: str = "Neutro"
    color_hex: str = "#D8C3A5"
    brand: str | None = None
    fabric: str | None = None
    season: Season = "all"
    occasions: list[str] = Field(default_factory=lambda: ["Casual"])
    image_url: str
    cutout_url: str | None = None
    price: float | None = None


class GarmentResponse(GarmentCreate):
    model_config = ConfigDict(from_attributes=True)

    id: str
    wear_count: int = 0
    favorite: bool = False
    created_at: datetime


class VisionTaggingResult(BaseModel):
    name: str
    category: GarmentCategory
    color: str
    color_hex: str
    fabric: str | None = None
    season: Season = "all"
    occasions: list[str] = Field(default_factory=list)


class WeatherResponse(BaseModel):
    city: str
    temperature_c: float
    feels_like_c: float
    condition: str
    icon: Literal["sun", "cloud", "rain", "wind"]
    min_c: float
    max_c: float
    humidity: int
    advice: str


class OutfitRecommendRequest(BaseModel):
    occasion: str = "Trabalho"
    city: str = "São Paulo"
    garment_ids: list[str] | None = None


class OutfitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    occasion: str
    weather_fit: str
    rationale: str
    garment_ids: list[str]
    tryon_image_url: str | None = None
    saved: bool = True
    created_at: datetime


class TryOnRequest(BaseModel):
    garment_ids: list[str] = Field(min_length=1)
    pose_prompt: str | None = None


class TryOnResponse(BaseModel):
    preview_url: str
    notes: str
    model_used: str


class PackingItemSchema(BaseModel):
    garment_id: str
    packed: bool = False
    role: str


class TripPlanRequest(BaseModel):
    destination: str
    start_date: str
    end_date: str
    occasions: list[str] = Field(default_factory=lambda: ["Passeio", "Jantar"])


class TripPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    destination: str
    start_date: str
    end_date: str
    climate_note: str
    occasions: list[str]
    packing_list: list[PackingItemSchema]
    capsule_outfits_count: int


class CheckoutRequest(BaseModel):
    plan: Literal["atelier", "maison"]


class CheckoutResponse(BaseModel):
    checkout_url: str
    plan: str
    mode: Literal["stripe", "demo"]
