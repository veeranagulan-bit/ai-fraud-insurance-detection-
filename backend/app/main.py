from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .database import init_db
from .scoring_engine import ScoringEngine, CLAIMS_CSV
from .routers import auth, claims, dashboard, intelligence, investigations, audit


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db(CLAIMS_CSV)
    app.state.engine = ScoringEngine()
    yield


app = FastAPI(
    title="Insurance Fraud Detection & Investigation API",
    description="Live API wrapping the real fraud_project ML/DL/NLP/Agentic-AI artifacts.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten before any real deployment
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    # Never leak raw internals to the client; log server-side in a real deployment.
    return JSONResponse(status_code=500, content={"detail": "Internal server error. Please try again."})


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(claims.router)
app.include_router(dashboard.router)
app.include_router(intelligence.router)
app.include_router(investigations.router)
app.include_router(audit.router)
