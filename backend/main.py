from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.data.soil_profiles import SOIL_PROFILES
from backend.routes.location import router as location_router
from backend.routes.soil import router as soil_router
from backend.routes.recommend import router as recommend_router
from backend.routes.voice import router as voice_router
from backend.services.ml_service import ml_service

app = FastAPI(
    title="AGRISENSE API",
    description="Pan-India multilingual crop recommendation and yield estimation API (zero paid APIs).",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(location_router)
app.include_router(soil_router)
app.include_router(recommend_router)
app.include_router(voice_router)


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "AGRISENSE API",
        "metrics": ml_service.meta["metrics"],
        "dataset_rows": ml_service.stats["dataset_rows"],
        "crops_supported": len(ml_service.meta["crop_classes"]),
    }


@app.get("/api/soils")
def list_soils():
    return {"soils": list(SOIL_PROFILES.values())}
