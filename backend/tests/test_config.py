"""Settings tests.

Production databases (Render/Railway Postgres) hand out a ``postgres://`` or
``postgresql://`` URL with no driver. SQLAlchemy 2.1 defaults such a URL to
the psycopg (v3) driver, but we ship psycopg2 — so Settings pins the driver
explicitly to ``postgresql+psycopg2://`` while leaving sqlite and any
already-qualified driver untouched.
"""

from app.config import Settings


def test_postgres_scheme_gets_psycopg2_driver():
    s = Settings(database_url="postgres://u:p@host:5432/db")
    assert s.database_url == "postgresql+psycopg2://u:p@host:5432/db"


def test_postgresql_scheme_gets_psycopg2_driver():
    s = Settings(database_url="postgresql://u:p@host:5432/db")
    assert s.database_url == "postgresql+psycopg2://u:p@host:5432/db"


def test_explicit_driver_is_preserved():
    s = Settings(database_url="postgresql+psycopg2://u:p@host:5432/db")
    assert s.database_url == "postgresql+psycopg2://u:p@host:5432/db"


def test_sqlite_url_unchanged():
    s = Settings(database_url="sqlite:///./finances.db")
    assert s.database_url == "sqlite:///./finances.db"
