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


_POSTGRES_USER_COLUMNS = [
    ("segment", "VARCHAR(32) DEFAULT 'feminino'"),
    ("onboarding_completed", "BOOLEAN DEFAULT FALSE"),
    ("height_cm", "DOUBLE PRECISION"),
    ("weight_kg", "DOUBLE PRECISION"),
    ("bust_cm", "DOUBLE PRECISION"),
    ("waist_cm", "DOUBLE PRECISION"),
    ("hips_cm", "DOUBLE PRECISION"),
]


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

        # Idempotent schema evolution for existing Postgres tables
        if conn.dialect.name == "postgresql":
            for col_name, col_def in _POSTGRES_USER_COLUMNS:
                await conn.execute(
                    text(f"ALTER TABLE users ADD COLUMN IF NOT EXISTS {col_name} {col_def}")
                )
