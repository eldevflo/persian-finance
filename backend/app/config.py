from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./finances.db"

    @field_validator("database_url")
    @classmethod
    def _normalize_postgres_scheme(cls, v: str) -> str:
        # Managed Postgres (Render/Railway) hands out a driverless
        # ``postgres://`` or ``postgresql://`` URL. SQLAlchemy 2.1 defaults
        # such URLs to psycopg (v3), but we ship psycopg2 — so pin the driver
        # explicitly. A URL that already names a driver is left untouched.
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://") :]
        if v.startswith("postgresql://"):
            v = "postgresql+psycopg2://" + v[len("postgresql://") :]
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
    # 5173 is Vite's default; 5174 is the fallback it uses when 5173 is taken.
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ]


settings = Settings()
