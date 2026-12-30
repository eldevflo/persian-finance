from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models as _models  # noqa: F401 — registers models on Base.metadata
from app.auth import router as auth_router
from app.categories import router as categories_router
from app.config import settings
from app.db import SessionLocal
from app.db_migrate import run_migrations
from app.recurring_expenses import router as recurring_expenses_router
from app.seed import seed_default_categories
from app.summary import router as summary_router
from app.transactions import router as transactions_router
from app.users import router as users_router


@asynccontextmanager
async def lifespan(app: FastAPI):  # noqa: ANN001
    """Apply pending migrations, then seed system-level categories on startup."""
    if settings.run_migrations_on_startup:
        run_migrations()
    db = SessionLocal()
    try:
        seed_default_categories(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Persian Finance API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(categories_router)
app.include_router(transactions_router)
app.include_router(recurring_expenses_router)
app.include_router(summary_router)


@app.get("/health")
def health():
    return {"status": "ok"}
