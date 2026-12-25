from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ModeLLISA API"
    app_env: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"

    # Security & Auth
    secret_key: str = "change-me-in-production-modellisa-secret-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    # Database (SQLite async default for local dev; Railway injects DATABASE_URL for PostgreSQL)
    database_url: str = "sqlite+aiosqlite:///./modellisa.db"

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Gemini API (google-genai >= 3.8.0)
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-helium"
    gemini_image_model: str = "gemini-nano-banana-2.1"

    # Cloudflare R2 Storage
    r2_account_id: str | None = None
    r2_access_key_id: str | None = None
    r2_secret_access_key: str | None = None
    r2_bucket_name: str = "modellisa-media"
    r2_public_base_url: str | None = None

    # Stripe Billing
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    frontend_url: str = "http://localhost:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def async_database_url(self) -> str:
        url = self.database_url
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+asyncpg://", 1)
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+asyncpg://", 1)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
