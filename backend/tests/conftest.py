import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.db import Base, get_db
from app.main import app

TEST_DATABASE_URL = "sqlite://"  # in-memory SQLite

# Tests build the schema with Base.metadata.create_all against an in-memory
# DB, so the startup auto-migration (which targets the configured dev DB)
# must not fire when the TestClient lifespan runs.
settings.run_migrations_on_startup = False


@pytest.fixture(scope="session")
def engine():
    # StaticPool + isolation_level=None:
    #   - StaticPool: all threads share one in-memory SQLite connection (required
    #     because FastAPI dispatches sync endpoints to worker threads via anyio).
    #   - isolation_level=None: puts the DBAPI connection in autocommit mode so
    #     that SQLAlchemy does NOT issue implicit BEGIN/COMMIT around each
    #     statement. We issue our own explicit BEGIN so that a later ROLLBACK
    #     actually reaches SQLite and undoes the test's changes.
    _engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False, "isolation_level": None},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=_engine)
    yield _engine
    _engine.dispose()


@pytest.fixture()
def db_session(engine):
    """Each test gets a session wrapped in a transaction that is rolled back at
    teardown so that rows never leak between tests.

    Why the AUTOCOMMIT / manual-BEGIN approach?
    With SQLite + StaticPool in SQLAlchemy 2.x, the engine uses implicit BEGIN
    (autobegin). When a Session calls db.commit() inside a SAVEPOINT, SA emits
    RELEASE SAVEPOINT followed by an immediate COMMIT that persists the data to
    the shared connection permanently — a later ROLLBACK has nothing left to
    undo.

    Fix: set isolation_level=None on the DBAPI connection (autocommit mode) and
    issue an explicit BEGIN ourselves. Now:
      - Our BEGIN marks the start of an outer transaction.
      - session.begin_nested() opens a SAVEPOINT inside it.
      - The endpoint's db.commit() emits RELEASE SAVEPOINT (not COMMIT), because
        SQLite in autocommit mode does not auto-commit on RELEASE.
      - The restart listener opens a fresh SAVEPOINT after each release so
        repeated commit() calls within a single test stay inside the outer tx.
      - On teardown: session.close(), then ROLLBACK if a transaction is still
        active (the IntegrityError path calls db.rollback() which also ends the
        outer BEGIN; in that case we swallow the "no transaction" error).
    """
    connection = engine.connect()
    # Issue explicit BEGIN so SQLite knows we're in a transaction.
    connection.exec_driver_sql("BEGIN")

    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=connection
    )
    session = TestingSessionLocal()

    # Open the first SAVEPOINT.
    session.begin_nested()

    @event.listens_for(session, "after_transaction_end")
    def restart_savepoint(session, transaction):
        # After each SAVEPOINT ends (commit → RELEASE, or rollback → ROLLBACK
        # TO SAVEPOINT), open a new one so the next db.commit() inside the
        # endpoint still commits only to the savepoint, not the outer tx.
        if transaction.nested and not transaction._parent.nested:
            session.begin_nested()

    try:
        yield session
    finally:
        session.close()
        # If the endpoint called db.rollback() (IntegrityError path) the outer
        # BEGIN was already ended; swallow the resulting OperationalError.
        try:
            connection.exec_driver_sql("ROLLBACK")
        except Exception:
            pass
        connection.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
