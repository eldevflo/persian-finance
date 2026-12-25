from fastapi import FastAPI

from app import models as _models  # noqa: F401 — registers models on Base.metadata
from app.auth import router as auth_router
from app.users import router as users_router

app = FastAPI(title="Persian Finance API", version="0.1.0")

app.include_router(auth_router)
app.include_router(users_router)


@app.get("/health")
def health():
    return {"status": "ok"}
