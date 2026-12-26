"""Guard against Alembic migration / ORM model drift.

The rest of the suite builds the schema with ``Base.metadata.create_all``,
so it never exercises the Alembic migration chain.  That let a real dev
database (managed by Alembic) fall behind the models without any test
failing — e.g. a new ``users`` column present on the model and in a
migration, but never applied, produced a runtime 500.

This test applies every migration to a fresh SQLite database and asserts
the resulting schema contains every column the ORM models declare.  If a
future change adds a model column without a corresponding migration, this
test fails instead of production.
"""

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.db import Base
from app import models as _models  # noqa: F401 — registers tables on Base.metadata


def test_migrations_cover_all_model_columns(tmp_path):
    db_file = tmp_path / "migration_check.db"
    url = f"sqlite:///{db_file}"

    cfg = Config("alembic.ini")  # resolved from the backend working dir
    cfg.set_main_option("sqlalchemy.url", url)
    command.upgrade(cfg, "head")

    engine = create_engine(url)
    try:
        inspector = inspect(engine)
        migrated_tables = set(inspector.get_table_names())

        for table in Base.metadata.sorted_tables:
            assert table.name in migrated_tables, (
                f"table '{table.name}' is declared on a model but no migration creates it"
            )
            migrated_cols = {c["name"] for c in inspector.get_columns(table.name)}
            model_cols = set(table.columns.keys())
            missing = model_cols - migrated_cols
            assert not missing, (
                f"table '{table.name}' is missing migrated columns {sorted(missing)} "
                f"— a model column was added without a migration"
            )
    finally:
        engine.dispose()
