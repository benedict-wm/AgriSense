from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
BACKEND_DIR = ROOT_DIR / "backend"
ARTIFACTS_DIR = BACKEND_DIR / "ml" / "artifacts"

CROP_REC_CSV = DATA_DIR / "Crop_recommendation.csv"
CROP_YIELD_CSV = DATA_DIR / "crop_yield.csv"

CROP_MODEL_PATH = ARTIFACTS_DIR / "crop_model.joblib"
YIELD_MODEL_PATH = ARTIFACTS_DIR / "yield_model.joblib"
ENCODERS_PATH = ARTIFACTS_DIR / "encoders.joblib"
REGIONAL_STATS_PATH = ARTIFACTS_DIR / "regional_stats.json"

OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
OPEN_METEO_WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse"

HECTARES_PER_ACRE = 0.40468564224
SEASONS = ["Kharif", "Rabi", "Whole Year", "Summer", "Autumn", "Winter"]
