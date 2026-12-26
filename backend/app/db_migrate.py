"""Run Alembic migrations programmatically (used on app startup).

Keeping this out of ``main`` makes it importable and testable on its own.
The Alembic ``env.py`` reads the database URL from the config, so we inject
``settings.database_url`` to respect any env-var override rather than the
``sqlalchemy.url`` hard-coded in ``alembic.ini``.
"""

from pathlib import Path

from alembic import command
from alembic.config import Config

from app.config import settings

# backend/app/db_migrate.py -> backend/alembic.ini
_ALEMBIC_INI = Path(__file__).resolve().parent.parent / "alembic.ini"


def _alembic_config(database_url: str) -> Config:
    # Passing the absolute ini path makes Alembic's ``%(here)s`` (and thus
    # ``script_location``) resolve correctly regardless of the process cwd.
    cfg = Config(str(_ALEMBIC_INI))
    cfg.set_main_option("sqlalchemy.url", database_url)
    return cfg


def run_migrations(database_url: str | None = None) -> None:
    """Upgrade the target database to the latest Alembic revision."""
    command.upgrade(_alembic_config(database_url or settings.database_url), "head")
