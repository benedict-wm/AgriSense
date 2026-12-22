from typing import Optional
from fastapi import APIRouter
from pydantic import BaseModel, Field

from backend.data.soil_profiles import resolve_soil_nutrients
from backend.data.state_languages import detect_language_for_state
from backend.services.ml_service import ml_service
from backend.services.weather_service import fetch_live_weather, search_indian_locations, _dedupe_display_name

router = APIRouter(prefix="/api", tags=["recommend"])


class RecommendRequest(BaseModel):
    location_query: str = Field(..., min_length=1)
    state: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    soil_type: str = "alluvial"
    season: str = "Kharif"
    land_acres: float = Field(default=2.0, gt=0, le=5000)
    land_unit: str = "acres"
    irrigation_source: Optional[str] = None
    previous_crop: Optional[str] = None
    crop_goal: Optional[str] = None
    soil_texture: Optional[str] = None
    water_drainage: Optional[str] = None
    topsoil_depth: Optional[str] = None
    is_compacted: Optional[bool] = False
    moisture_feel: Optional[str] = None
    manual_n: Optional[float] = Field(default=None, ge=0, le=300)
    manual_p: Optional[float] = Field(default=None, ge=0, le=300)
    manual_k: Optional[float] = Field(default=None, ge=0, le=400)
    manual_ph: Optional[float] = Field(default=None, ge=3.5, le=9.5)
    soil_source_label: Optional[str] = None


@router.post("/recommend")
def recommend_crop(payload: RecommendRequest):
    # Convert hectares to acres internally if user selected hectares
    acres = float(payload.land_acres) * (2.47105 if (payload.land_unit or "").lower() == "hectares" else 1.0)

    # Resolve coordinates & state if not passed directly
    if payload.latitude is not None and payload.longitude is not None and payload.state:
        lang_info = detect_language_for_state(payload.state)
        place = {
            "name": payload.location_query,
            "state": lang_info["state"],
            "latitude": payload.latitude,
            "longitude": payload.longitude,
            "display_name": _dedupe_display_name(payload.location_query, lang_info["state"]),
            "detected_language": lang_info["lang"],
            "detected_language_name": lang_info["name"],
            "speech_locale": lang_info["speech"],
            "suggested_soil": lang_info["soil"],
        }
    else:
        found = search_indian_locations(payload.location_query, count=1)
        place = found[0]

    state_name = place["state"]
    state_annual_rain = float(
        ml_service.stats["state_rainfall_mm"].get(state_name, ml_service.stats["all_india_rainfall_mm"])
    )
    weather = fetch_live_weather(place["latitude"], place["longitude"], fallback_annual_rainfall_mm=state_annual_rain)

    soil = resolve_soil_nutrients(
        soil_type=payload.soil_type,
        state=state_name,
        manual_n=payload.manual_n,
        manual_p=payload.manual_p,
        manual_k=payload.manual_k,
        manual_ph=payload.manual_ph,
        source_label=payload.soil_source_label,
    )

    soil_physics = {
        "soil_texture": payload.soil_texture,
        "water_drainage": payload.water_drainage,
        "topsoil_depth": payload.topsoil_depth,
        "is_compacted": payload.is_compacted,
        "moisture_feel": payload.moisture_feel,
    }

    prediction = ml_service.recommend(
        soil=soil,
        weather=weather,
        state=state_name,
        season=payload.season,
        land_acres=acres,
        irrigation_source=payload.irrigation_source,
        crop_goal=payload.crop_goal,
        previous_crop=payload.previous_crop,
        soil_physics=soil_physics,
    )

    return {
        "location": place,
        "weather": weather,
        "soil": soil,
        "soil_physics": soil_physics,
        "season": payload.season,
        "land_acres": round(acres, 2),
        "land_unit": payload.land_unit,
        "irrigation_source": payload.irrigation_source,
        "previous_crop": payload.previous_crop,
        "crop_goal": payload.crop_goal,
        **prediction,
    }
