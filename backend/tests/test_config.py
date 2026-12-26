"""Settings tests.

Production databases (Railway Postgres) sometimes hand out a legacy
``postgres://`` URL, which SQLAlchemy 2.0 rejects. Settings must normalize it
to ``postgresql://`` while leaving every other scheme untouched.
"""

from app.config import Settings


def test_postgres_scheme_is_normalized():
    s = Settings(database_url="postgres://u:p@host:5432/db")
    assert s.database_url == "postgresql://u:p@host:5432/db"


def test_sqlite_url_unchanged():
    s = Settings(database_url="sqlite:///./finances.db")
    assert s.database_url == "sqlite:///./finances.db"


def test_postgresql_url_unchanged():
    s = Settings(database_url="postgresql://u:p@host:5432/db")
    assert s.database_url == "postgresql://u:p@host:5432/db"
