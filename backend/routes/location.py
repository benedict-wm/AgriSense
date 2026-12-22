from fastapi import APIRouter, Query
from backend.services.weather_service import search_indian_locations, reverse_geocode, fetch_live_weather

router = APIRouter(prefix="/api/location", tags=["location"])


@router.get("/search")
def location_search(q: str = Query(..., min_length=1, description="Indian state, district, or city")):
    return {"results": search_indian_locations(q)}


@router.get("/reverse")
def location_reverse(lat: float = Query(...), lon: float = Query(...)):
    place = reverse_geocode(lat, lon)
    weather = fetch_live_weather(lat, lon)
    return {"location": place, "weather": weather}
