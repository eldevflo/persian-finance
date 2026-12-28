"""CORS middleware tests.

Ensures the FastAPI app sends correct CORS headers so the browser frontend
(Vite dev server at http://localhost:5173) can call the API.
"""

FRONTEND_ORIGIN = "http://localhost:5173"
FRONTEND_ORIGIN_IP = "http://127.0.0.1:5173"
# Vite falls back to 5174 when 5173 is already in use, so that origin must
# also be allowed for local development.
FRONTEND_ORIGIN_ALT = "http://localhost:5174"


def test_cors_header_returned_for_allowed_origin(client):
    """A GET /health with a known frontend Origin should echo that origin back."""
    response = client.get("/health", headers={"Origin": FRONTEND_ORIGIN})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN


def test_cors_preflight_allowed_for_frontend_origin(client):
    """An OPTIONS preflight from the frontend origin should be accepted."""
    response = client.options(
        "/health",
        headers={
            "Origin": FRONTEND_ORIGIN,
            "Access-Control-Request-Method": "GET",
        },
    )
    # Starlette's CORSMiddleware returns 200 for allowed preflights.
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN


def test_cors_header_returned_for_127_origin(client):
    """127.0.0.1 variant of the dev server is also allowed."""
    response = client.get("/health", headers={"Origin": FRONTEND_ORIGIN_IP})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN_IP


def test_cors_header_returned_for_vite_fallback_port(client):
    """Vite's 5174 fallback port is also an allowed origin."""
    response = client.get("/health", headers={"Origin": FRONTEND_ORIGIN_ALT})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == FRONTEND_ORIGIN_ALT
