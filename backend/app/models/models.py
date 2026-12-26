from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _uuid() -> str:
    return str(uuid4())


def _utcnow() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(120), default="São Paulo, BR")
    segment: Mapped[str] = mapped_column(String(32), default="feminino")
    style_archetypes: Mapped[list[str]] = mapped_column(JSON, default=list)
    hair_profile: Mapped[str | None] = mapped_column(String(160), nullable=True)
    onboarding_completed: Mapped[bool] = mapped_column(Boolean, default=False)

    # Body measurements
    height_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    weight_kg: Mapped[float | None] = mapped_column(Float, nullable=True)
    bust_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    waist_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    hips_cm: Mapped[float | None] = mapped_column(Float, nullable=True)

    # Subscription (free | style | tryon)
    plan: Mapped[str] = mapped_column(String(32), default="free")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    garments: Mapped[list["Garment"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )
    outfits: Mapped[list["Outfit"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )
    trips: Mapped[list["Trip"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )
    hair_profile_record: Mapped["UserHairProfile | None"] = relationship(
        back_populates="owner", cascade="all, delete-orphan", uselist=False
    )

    @property
    def plan_tier(self) -> str:
        legacy_map = {"atelier": "style", "maison": "tryon"}
        return legacy_map.get(self.plan, self.plan or "free")


class Garment(Base):
    __tablename__ = "garments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    color: Mapped[str] = mapped_column(String(60), default="Neutro")
    color_hex: Mapped[str] = mapped_column(String(16), default="#D8C3A5")
    neutrality: Mapped[str] = mapped_column(String(32), default="neutro")
    brand: Mapped[str | None] = mapped_column(String(100), nullable=True)
    fabric: Mapped[str | None] = mapped_column(String(100), nullable=True)
    season: Mapped[str] = mapped_column(String(24), default="all")
    ideal_temp_min_c: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ideal_temp_max_c: Mapped[int | None] = mapped_column(Integer, nullable=True)
    metal_tone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    occasions: Mapped[list[str]] = mapped_column(JSON, default=list)
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    cutout_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    wear_count: Mapped[int] = mapped_column(Integer, default=0)
    favorite: Mapped[bool] = mapped_column(Boolean, default=False)
    price: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    owner: Mapped[User] = relationship(back_populates="garments")


class Outfit(Base):
    __tablename__ = "outfits"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    occasion: Mapped[str] = mapped_column(String(60), default="Casual")
    weather_fit: Mapped[str] = mapped_column(String(120), default="Ameno")
    rationale: Mapped[str] = mapped_column(Text, default="")
    garment_ids: Mapped[list[str]] = mapped_column(JSON, default=list)
    finishing_touch: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    tryon_image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    saved: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    owner: Mapped[User] = relationship(back_populates="outfits")


class Trip(Base):
    __tablename__ = "trips"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    destination: Mapped[str] = mapped_column(String(140), nullable=False)
    start_date: Mapped[str] = mapped_column(String(20), nullable=False)
    end_date: Mapped[str] = mapped_column(String(20), nullable=False)
    luggage_type: Mapped[str] = mapped_column(String(32), default="bordo_10kg")
    climate_note: Mapped[str] = mapped_column(Text, default="")
    min_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_temp_c: Mapped[float | None] = mapped_column(Float, nullable=True)
    rain_chance_pct: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weather_source: Mapped[str] = mapped_column(String(32), default="seasonal-estimate")
    occasions: Mapped[list[str]] = mapped_column(JSON, default=list)
    packing_list: Mapped[list[dict]] = mapped_column(JSON, default=list)
    accessories_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    trip_nail_recommendation: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    capsule_outfits_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    owner: Mapped[User] = relationship(back_populates="trips")
    packed_items: Mapped[list["TripPackedItem"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )
    day_outfits: Mapped[list["TripDayOutfit"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )


class TripPackedItem(Base):
    __tablename__ = "trip_packed_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    trip_id: Mapped[str] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), index=True, nullable=False
    )
    garment_id: Mapped[str] = mapped_column(String(36), nullable=False)
    role: Mapped[str] = mapped_column(String(120), default="Peça cápsula")
    wear_in_transit: Mapped[bool] = mapped_column(Boolean, default=False)
    planned_uses: Mapped[int] = mapped_column(Integer, default=1)
    is_packed: Mapped[bool] = mapped_column(Boolean, default=False)

    trip: Mapped[Trip] = relationship(back_populates="packed_items")


class TripDayOutfit(Base):
    __tablename__ = "trip_day_outfits"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    trip_id: Mapped[str] = mapped_column(
        ForeignKey("trips.id", ondelete="CASCADE"), index=True, nullable=False
    )
    day_number: Mapped[int] = mapped_column(Integer, default=1)
    day_label: Mapped[str] = mapped_column(String(60), default="Dia 1")
    shift: Mapped[str] = mapped_column(String(24), default="dia")
    occasion: Mapped[str] = mapped_column(String(80), default="Passeio")
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    rationale: Mapped[str] = mapped_column(Text, default="")
    garment_ids: Mapped[list[str]] = mapped_column(JSON, default=list)

    trip: Mapped[Trip] = relationship(back_populates="day_outfits")


class UserHairProfile(Base):
    __tablename__ = "user_hair_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    front_face_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    left_profile_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    right_profile_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    back_neck_url: Mapped[str | None] = mapped_column(Text, nullable=True)

    face_shape: Mapped[str | None] = mapped_column(String(60), nullable=True)
    hair_length: Mapped[str | None] = mapped_column(String(60), nullable=True)
    hair_texture: Mapped[str | None] = mapped_column(String(60), nullable=True)
    hair_density: Mapped[str | None] = mapped_column(String(60), nullable=True)
    hair_color: Mapped[str | None] = mapped_column(String(80), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    owner: Mapped[User] = relationship(back_populates="hair_profile_record")
