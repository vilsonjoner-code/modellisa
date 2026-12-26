from collections.abc import AsyncGenerator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

engine = create_async_engine(
    settings.async_database_url,
    echo=settings.debug,
    pool_pre_ping=True,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


_POSTGRES_MIGRATIONS: list[tuple[str, str, str]] = [
    ("users", "segment", "VARCHAR(32) DEFAULT 'feminino'"),
    ("users", "onboarding_completed", "BOOLEAN DEFAULT FALSE"),
    ("users", "height_cm", "DOUBLE PRECISION"),
    ("users", "weight_kg", "DOUBLE PRECISION"),
    ("users", "bust_cm", "DOUBLE PRECISION"),
    ("users", "waist_cm", "DOUBLE PRECISION"),
    ("users", "hips_cm", "DOUBLE PRECISION"),
    ("users", "hair_profile", "VARCHAR(160)"),
    ("garments", "neutrality", "VARCHAR(32) DEFAULT 'neutro'"),
    ("garments", "ideal_temp_min_c", "INTEGER"),
    ("garments", "ideal_temp_max_c", "INTEGER"),
    ("garments", "metal_tone", "VARCHAR(32)"),
    ("outfits", "finishing_touch", "JSON"),
    ("trips", "luggage_type", "VARCHAR(32) DEFAULT 'bordo_10kg'"),
    ("trips", "min_temp_c", "DOUBLE PRECISION"),
    ("trips", "max_temp_c", "DOUBLE PRECISION"),
    ("trips", "rain_chance_pct", "INTEGER"),
    ("trips", "weather_source", "VARCHAR(32) DEFAULT 'seasonal-estimate'"),
    ("trips", "accessories_note", "TEXT"),
    ("trips", "trip_nail_recommendation", "JSON"),
    ("user_hair_profiles", "front_face_url", "TEXT"),
    ("user_hair_profiles", "left_profile_url", "TEXT"),
    ("user_hair_profiles", "right_profile_url", "TEXT"),
    ("user_hair_profiles", "back_neck_url", "TEXT"),
    ("user_hair_profiles", "face_shape", "VARCHAR(60)"),
    ("user_hair_profiles", "hair_length", "VARCHAR(60)"),
    ("user_hair_profiles", "hair_texture", "VARCHAR(60)"),
    ("user_hair_profiles", "hair_density", "VARCHAR(60)"),
    ("user_hair_profiles", "hair_color", "VARCHAR(80)"),
    ("user_hair_profiles", "updated_at", "TIMESTAMPTZ DEFAULT NOW()"),
]


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        if conn.dialect.name == "postgresql":
            for table, col_name, col_def in _POSTGRES_MIGRATIONS:
                await conn.execute(
                    text(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {col_name} {col_def}")
                )
            await conn.execute(
                text("ALTER TABLE users DROP COLUMN IF EXISTS tryon_credits")
            )
