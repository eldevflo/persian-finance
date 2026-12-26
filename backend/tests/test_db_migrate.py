"""Tests for the startup auto-migration helper."""

from sqlalchemy import create_engine, inspect

from app.db_migrate import run_migrations


def test_run_migrations_brings_fresh_db_to_head(tmp_path):
    db_file = tmp_path / "startup.db"
    url = f"sqlite:///{db_file}"

    run_migrations(url)

    engine = create_engine(url)
    try:
        inspector = inspect(engine)
        tables = set(inspector.get_table_names())
        assert "alembic_version" in tables
        assert "users" in tables
        cols = {c["name"] for c in inspector.get_columns("users")}
        assert {"monthly_income", "income_month_key", "onboarding_completed"} <= cols
    finally:
        engine.dispose()
