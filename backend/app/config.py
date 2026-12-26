from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./finances.db"

    @field_validator("database_url")
    @classmethod
    def _normalize_postgres_scheme(cls, v: str) -> str:
        # Railway (and some others) emit the legacy ``postgres://`` scheme,
        # which SQLAlchemy 2.0 rejects. Rewrite it to ``postgresql://``.
        if v.startswith("postgres://"):
            return "postgresql://" + v[len("postgres://") :]
        return v

    # Run `alembic upgrade head` on app startup. Disabled under the test suite.
    run_migrations_on_startup: bool = True
    jwt_secret: str = "change-me-in-production"
    jwt_access_ttl_min: int = 15
    jwt_refresh_ttl_days: int = 30
    otp_ttl_min: int = 5
    # Allowed CORS origins for the browser frontend.
    # Override via env var as a JSON array: CORS_ORIGINS='["https://app.example.com"]'
    # or as a comma-separated string: CORS_ORIGINS="https://app.example.com,https://www.example.com"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]


settings = Settings()
