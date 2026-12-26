from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

GarmentCategory = Literal[
    "top", "bottom", "dress", "outerwear", "shoes", "bag", "accessory"
]
Season = Literal["spring", "summer", "autumn", "winter", "all"]
PlanType = Literal["free", "style", "tryon"]
SegmentType = Literal["feminino", "masculino", "sem_genero"]
NeutralityType = Literal["neutro", "colorido", "estampado"]
MetalToneType = Literal["dourado", "prata", "rose", "nenhum"]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    city: str = "São Paulo, BR"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    city: str | None = Field(default=None, max_length=120)
    segment: SegmentType | None = None
    style_archetypes: list[str] | None = None
    hair_profile: str | None = Field(default=None, max_length=160)
    onboarding_completed: bool | None = None


class MeasurementsUpdateRequest(BaseModel):
    height_cm: float | None = Field(default=None, ge=100, le=240)
    weight_kg: float | None = Field(default=None, ge=30, le=250)
    bust_cm: float | None = Field(default=None, ge=50, le=180)
    waist_cm: float | None = Field(default=None, ge=40, le=180)
    hips_cm: float | None = Field(default=None, ge=50, le=190)


class UserHairProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    front_face_url: str | None = None
    left_profile_url: str | None = None
    right_profile_url: str | None = None
    back_neck_url: str | None = None
    face_shape: str | None = None
    hair_length: str | None = None
    hair_texture: str | None = None
    hair_density: str | None = None
    hair_color: str | None = None
    updated_at: datetime | None = None
    photos_count: int = 0
    is_complete: bool = False


class HairProfileAttributes(BaseModel):
    face_shape: str = Field(description="Formato do rosto em PT-BR (ex.: Oval, Redondo, Quadrado, Coração, Alongado, Diamante)")
    hair_length: str = Field(description="Comprimento do cabelo em PT-BR (ex.: Curto, Médio, Longo, Muito Longo)")
    hair_texture: str = Field(description="Textura do cabelo em PT-BR (ex.: Liso, Ondulado, Cacheado, Crespo)")
    hair_density: str = Field(description="Volume/densidade do cabelo em PT-BR (ex.: Fino, Médio, Volumoso)")
    hair_color: str = Field(description="Cor predominante do cabelo em PT-BR (ex.: Castanho Escuro, Loiro Dourado, Preto, Ruivo)")


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: EmailStr
    city: str
    segment: str = "feminino"
    style_archetypes: list[str] = Field(default_factory=list)
    hair_profile: str | None = None
    hair_profile_details: UserHairProfileResponse | None = None
    onboarding_completed: bool = False
    height_cm: float | None = None
    weight_kg: float | None = None
    bust_cm: float | None = None
    waist_cm: float | None = None
    hips_cm: float | None = None
    plan: str = "free"
    plan_tier: str = "free"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class GarmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    category: GarmentCategory = "top"
    color: str = "Neutro"
    color_hex: str = "#D8C3A5"
    neutrality: str = "neutro"
    brand: str | None = None
    fabric: str | None = None
    season: Season = "all"
    ideal_temp_min_c: int | None = None
    ideal_temp_max_c: int | None = None
    metal_tone: str | None = None
    occasions: list[str] = Field(default_factory=lambda: ["Casual"])
    image_url: str = (
        "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=80"
    )
    cutout_url: str | None = None
    price: float | None = None
    favorite: bool = False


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
    is_neutral: bool = True
    neutrality: NeutralityType = "neutro"
    fabric: str | None = None
    season: Season = "all"
    ideal_temp_min_c: int = 16
    ideal_temp_max_c: int = 28
    metal_tone: MetalToneType = "nenhum"
    styles: list[str] = Field(default_factory=list)
    occasions: list[str] = Field(default_factory=list)


class DetectedGarmentBox(VisionTaggingResult):
    box_2d: list[int] = Field(
        default_factory=lambda: [100, 150, 900, 850],
        description="Bounding box normalizada [ymin, xmin, ymax, xmax] na escala 0..1000",
    )


class DetectedOutfitResult(BaseModel):
    items: list[DetectedGarmentBox] = Field(default_factory=list)


class UploadGarmentsResponse(BaseModel):
    mode: Literal["single_item", "person_photo"]
    items: list[GarmentResponse]
    skipped_due_to_limit: int = 0
    message: str = ""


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


class NailSuggestion(BaseModel):
    color_name: str
    color_hex: str
    note: str


HairStyleCategory = Literal["preso", "semi-preso", "solto", "trançado"]
HairDifficulty = Literal["fácil", "médio", "salão"]


class HairSuggestionItem(BaseModel):
    title: str
    style_category: HairStyleCategory
    why_it_fits: str
    difficulty: HairDifficulty
    accessories_tip: str
    step_by_step: str


class HairSuggestionsGenerated(BaseModel):
    suggestions: list[HairSuggestionItem] = Field(min_length=1, max_length=3)


class HairSuggestionsRequest(BaseModel):
    occasion: str = Field(default="Evento", min_length=1, max_length=80)
    outfit_id: str | None = None
    garment_ids: list[str] | None = None
    weather_context: str | None = Field(default=None, max_length=160)


class HairSuggestionsResponse(BaseModel):
    occasion: str
    weather_context: str | None = None
    plan_tier: str = "free"
    total_generated: int = 3
    unlocked_count: int = 3
    upgrade_required: bool = False
    upgrade_message: str | None = None
    hair_profile_complete: bool = False
    photos_count: int = 0
    suggestions: list[HairSuggestionItem] = Field(default_factory=list)


class OutfitHairstyleUpdateRequest(BaseModel):
    selected_hairstyle: HairSuggestionItem


class FinishingTouchSchema(BaseModel):
    proportion_tip: str
    accessories: str
    nails: NailSuggestion
    hairstyle: str | None = None
    selected_hairstyle: HairSuggestionItem | None = None


class OutfitRecommendRequest(BaseModel):
    occasion: str = "Trabalho"
    city: str = "São Paulo"
    garment_ids: list[str] | None = None


class OutfitCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    occasion: str = "Casual"
    weather_fit: str = "Personalizado no Estúdio"
    rationale: str = ""
    garment_ids: list[str] = Field(default_factory=list)
    finishing_touch: FinishingTouchSchema | None = None
    saved: bool = True


class OutfitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    occasion: str
    weather_fit: str
    rationale: str
    garment_ids: list[str]
    finishing_touch: FinishingTouchSchema | None = None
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


LuggageType = Literal["bordo_10kg", "despachada"]
TripShiftType = Literal["embarque", "dia", "noite"]


class TripNailRecommendation(BaseModel):
    color_name: str
    color_hex: str
    finish: str = "Cremoso"
    note: str = ""


class TripPackedItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    garment_id: str
    role: str
    wear_in_transit: bool = False
    planned_uses: int = 1
    is_packed: bool = False


class TripPackedItemToggleRequest(BaseModel):
    is_packed: bool | None = None


class TripDayOutfitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    day_number: int
    day_label: str
    shift: str
    occasion: str
    title: str
    rationale: str
    garment_ids: list[str] = Field(default_factory=list)


class TripPlanRequest(BaseModel):
    destination: str = Field(min_length=2, max_length=140)
    start_date: str
    end_date: str
    luggage_type: LuggageType = "bordo_10kg"
    occasions: list[str] = Field(default_factory=lambda: ["Passeio", "Jantar"])


class TripPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    destination: str
    start_date: str
    end_date: str
    luggage_type: str = "bordo_10kg"
    climate_note: str
    min_temp_c: float | None = None
    max_temp_c: float | None = None
    rain_chance_pct: int | None = None
    weather_source: str = "seasonal-estimate"
    occasions: list[str] = Field(default_factory=list)
    accessories_note: str | None = None
    trip_nail_recommendation: TripNailRecommendation | None = None
    packed_items: list[TripPackedItemResponse] = Field(default_factory=list)
    day_outfits: list[TripDayOutfitResponse] = Field(default_factory=list)
    capsule_outfits_count: int = 0


class CheckoutRequest(BaseModel):
    plan: Literal["style", "tryon"]


class CheckoutResponse(BaseModel):
    checkout_url: str
    plan: str
    mode: Literal["stripe", "demo"]
