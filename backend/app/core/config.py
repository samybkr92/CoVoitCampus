from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(BASE_DIR.parent / ".env"), str(BASE_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "CoVoitCampus API"
    environment: str = "development"
    debug: bool = False
    api_root_path: str = ""

    database_url: str = f"sqlite:///{BASE_DIR / 'covoitcampus_dev.db'}"
    database_url_unpooled: str | None = None

    jwt_secret_key: str = "dev-only-insecure-secret-change-me-before-production-0000"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 1440

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    osrm_base_url: str = "https://router.project-osrm.org"
    nominatim_base_url: str = "https://nominatim.openstreetmap.org"
    routing_timeout_seconds: float = 4.0
    route_cache_ttl_hours: int = 168

    local_timezone: str = "Africa/Algiers"
    fuel_prices_path: str = str(BASE_DIR / "data" / "prix_carburant.json")
    locations_path: str = str(BASE_DIR / "data" / "locations.json")

    @field_validator("database_url", "database_url_unpooled", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+psycopg://", 1)
        if value.startswith("postgresql://") and "+psycopg" not in value:
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def validate_production_safety(self) -> None:
        if self.environment.lower() == "production":
            if (
                "CHANGE_ME" in self.jwt_secret_key
                or "dev-only-insecure" in self.jwt_secret_key
                or len(self.jwt_secret_key) < 32
            ):
                raise RuntimeError(
                    "JWT_SECRET_KEY must be a random secret (>= 32 chars) in production."
                )
            if "*" in self.cors_origin_list:
                raise RuntimeError(
                    "CORS_ORIGINS must list explicit allowed origins instead of '*' in production."
                )


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_production_safety()
    return settings
