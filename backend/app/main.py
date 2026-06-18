from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .database.database import engine, Base
from .models import models
from .routers import auth, devices, monitoring, dashboard
from .config import settings
from .database.seed import seed_db
from .database.database import SessionLocal


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Créer les tables
    Base.metadata.create_all(bind=engine)
    # Seeder la base de données avec un admin par défaut
    db = SessionLocal()
    try:
        seed_db(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="API de supervision et gestion d'équipements réseau",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://localhost:80", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(monitoring.router)
app.include_router(dashboard.router)


@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.VERSION,
        "docs": "/docs",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
