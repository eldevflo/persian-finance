from fastapi import FastAPI

from app import models as _models  # noqa: F401 — registers models on Base.metadata

app = FastAPI(title="Persian Finance API", version="0.1.0")


@app.get("/health")
def health():
    return {"status": "ok"}
