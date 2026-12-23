"""
Free, zero-API-key location geocoding and live weather powered by Open-Meteo
(+ OpenStreetMap Nominatim for browser GPS reverse geocoding).
"""
from __future__ import annotations

import requests

from backend.config import (
    NOMINATIM_REVERSE_URL,
    OPEN_METEO_GEOCODE_URL,
    OPEN_METEO_WEATHER_URL,
)
from backend.data.state_languages import detect_language_for_state, normalize_state

HEADERS = {"User-Agent": "AGRISENSE-Hackathon-App/1.0 (https://agrisense.local)"}


WMO_WEATHER_MAP = {
    0: ("Clear Sky", "sun"),
    1: ("Mainly Clear", "sun"),
    2: ("Partly Cloudy", "partly_cloudy"),
    3: ("Overcast", "cloudy"),
    45: ("Misty", "fog"),
    48: ("Foggy", "fog"),
    51: ("Light Drizzle", "rain"),
    53: ("Moderate Drizzle", "rain"),
    55: ("Dense Drizzle", "rain"),
    61: ("Light Rain", "rain"),
    63: ("Moderate Rain", "rain"),
    65: ("Heavy Rain", "rain"),
    71: ("Light Snow", "cloudy"),
    80: ("Rain Showers", "rain"),
    81: ("Moderate Showers", "rain"),
    82: ("Heavy Showers", "rain"),
    95: ("Thunderstorm", "storm"),
}

# Fallback coordinates for major Indian cities/states if offline or rate-limited
FALLBACK_PLACES = {
    "pune": ("Pune", "Maharashtra", 18.5204, 73.8567),
    "mumbai": ("Mumbai", "Maharashtra", 19.0760, 72.8777),
    "nagpur": ("Nagpur", "Maharashtra", 21.1458, 79.0882),
    "bengaluru": ("Bengaluru", "Karnataka", 12.9716, 77.5946),
    "bangalore": ("Bengaluru", "Karnataka", 12.9716, 77.5946),
    "chennai": ("Chennai", "Tamil Nadu", 13.0827, 80.2707),
    "coimbatore": ("Coimbatore", "Tamil Nadu", 11.0168, 76.9558),
    "hyderabad": ("Hyderabad", "Telangana", 17.3850, 78.4867),
    "vijayawada": ("Vijayawada", "Andhra Pradesh", 16.5062, 80.6480),
    "kochi": ("Kochi", "Kerala", 9.9312, 76.2673),
    "thiruvananthapuram": ("Thiruvananthapuram", "Kerala", 8.5241, 76.9366),
    "kolkata": ("Kolkata", "West Bengal", 22.5726, 88.3639),
    "ahmedabad": ("Ahmedabad", "Gujarat", 23.0225, 72.5714),
    "jaipur": ("Jaipur", "Rajasthan", 26.9124, 75.7873),
    "ludhiana": ("Ludhiana", "Punjab", 30.9010, 75.8573),
    "amritsar": ("Amritsar", "Punjab", 31.6340, 74.8723),
    "lucknow": ("Lucknow", "Uttar Pradesh", 26.8467, 80.9462),
    "patna": ("Patna", "Bihar", 25.5941, 85.1376),
    "bhopal": ("Bhopal", "Madhya Pradesh", 23.2599, 77.4126),
    "indore": ("Indore", "Madhya Pradesh", 22.7196, 75.8577),
    "bhubaneswar": ("Bhubaneswar", "Odisha", 20.2961, 85.8245),
    "guwahati": ("Guwahati", "Assam", 26.1445, 91.7362),
    "delhi": ("Delhi", "Delhi", 28.6139, 77.2090),
    "chandigarh": ("Chandigarh", "Chandigarh", 30.7333, 76.7794),
    "raipur": ("Raipur", "Chhattisgarh", 21.2514, 81.6296),
    "ranchi": ("Ranchi", "Jharkhand", 23.3441, 85.3096),
    "shimla": ("Shimla", "Himachal Pradesh", 31.1048, 77.1734),
    "dehradun": ("Dehradun", "Uttarakhand", 30.3165, 78.0322),
    "punjab": ("Ludhiana", "Punjab", 30.9010, 75.8573),
    "maharashtra": ("Pune", "Maharashtra", 18.5204, 73.8567),
    "tamil nadu": ("Thanjavur", "Tamil Nadu", 10.7870, 79.1378),
    "karnataka": ("Mysuru", "Karnataka", 12.2958, 76.6394),
    "kerala": ("Thrissur", "Kerala", 10.5276, 76.2144),
    "telangana": ("Warangal", "Telangana", 17.9689, 79.5941),
    "andhra pradesh": ("Guntur", "Andhra Pradesh", 16.3067, 80.4365),
    "gujarat": ("Anand", "Gujarat", 22.5645, 72.9289),
    "rajasthan": ("Kota", "Rajasthan", 25.2138, 75.8648),
    "west bengal": ("Bardhaman", "West Bengal", 23.2324, 87.8615),
    "uttar pradesh": ("Varanasi", "Uttar Pradesh", 25.3176, 82.9739),
    "madhya pradesh": ("Indore", "Madhya Pradesh", 22.7196, 75.8577),
    "odisha": ("Cuttack", "Odisha", 20.4625, 85.8830),
    "bihar": ("Patna", "Bihar", 25.5941, 85.1376),
    "haryana": ("Karnal", "Haryana", 29.6857, 76.9905),
    "assam": ("Guwahati", "Assam", 26.1445, 91.7362),
}


def _dedupe_display_name(name: str, state: str) -> str:
    n = (name or "").strip()
    s = (state or "").strip()
    if not n:
        return s
    if not s:
        return n
    # Handle "Tamil Nadu, Tamil Nadu" or "Delhi, NCT of Delhi" or embedded state suffix
    parts = [p.strip() for p in n.split(",") if p.strip()]
    deduped: list[str] = []
    for p in parts:
        if p.lower() not in {d.lower() for d in deduped}:
            deduped.append(p)
    if s.lower() not in {d.lower() for d in deduped}:
        deduped.append(s)
    return ", ".join(deduped)


def _enrich_place(name: str, admin1: str, lat: float, lon: float, district: str = "", source: str = "open-meteo") -> dict:
    lang_info = detect_language_for_state(admin1 or name)
    return {
        "name": name,
        "district": district or name,
        "state": lang_info["state"],
        "country": "India",
        "latitude": round(float(lat), 4),
        "longitude": round(float(lon), 4),
        "display_name": _dedupe_display_name(name, lang_info["state"]),
        "detected_language": lang_info["lang"],
        "detected_language_name": lang_info["name"],
        "speech_locale": lang_info["speech"],
        "suggested_soil": lang_info["soil"],
        "source": source,
    }


def search_indian_locations(query: str, count: int = 6) -> list[dict]:
    q = (query or "").strip()
    if not q:
        return []
    # Open-Meteo geocoding handles Latin names cleanly; skip straight to Nominatim for Indic scripts
    if q.isascii():
        try:
            resp = requests.get(
                OPEN_METEO_GEOCODE_URL,
                params={"name": q, "count": count * 2, "language": "en", "format": "json"},
                headers=HEADERS,
                timeout=4,
            )
            resp.raise_for_status()
            data = resp.json()
            results = []
            for item in data.get("results", []):
                cc = str(item.get("country_code", "")).upper()
                country = str(item.get("country", ""))
                if cc and cc != "IN" and country.lower() != "india":
                    continue
                results.append(
                    _enrich_place(
                        name=item.get("name", q),
                        admin1=item.get("admin1", ""),
                        district=item.get("admin2", item.get("name", q)),
                        lat=item["latitude"],
                        lon=item["longitude"],
                        source="open-meteo",
                    )
                )
                if len(results) >= count:
                    break
            if results:
                return results
        except Exception:
            pass

    # Nominatim fallback (handles Telugu, Hindi, Tamil, Kannada, Malayalam, etc. scripts cleanly)
    try:
        nom = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={
                "q": q,
                "countrycodes": "in",
                "format": "json",
                "addressdetails": 1,
                "limit": count,
                "accept-language": "en",
            },
            headers=HEADERS,
            timeout=5,
        )
        nom.raise_for_status()
        nom_results = []
        for item in nom.json():
            addr = item.get("address", {})
            name = (
                addr.get("city")
                or addr.get("town")
                or addr.get("village")
                or addr.get("state_district")
                or addr.get("county")
                or item.get("name")
                or q
            )
            state = addr.get("state", "")
            district = addr.get("state_district") or addr.get("county") or name
            nom_results.append(
                _enrich_place(
                    name=name,
                    admin1=state,
                    district=district,
                    lat=float(item["lat"]),
                    lon=float(item["lon"]),
                    source="nominatim",
                )
            )
        if nom_results:
            return nom_results
    except Exception:
        pass

    # Graceful offline fallback match
    ql = q.lower()
    matches = []
    for k, (name, state, lat, lon) in FALLBACK_PLACES.items():
        if ql in k or ql in name.lower() or ql in state.lower():
            matches.append(_enrich_place(name, state, lat, lon, source="fallback"))
    # Deduplicate by display_name
    seen = set()
    unique = []
    for m in matches:
        if m["display_name"] not in seen:
            seen.add(m["display_name"])
            unique.append(m)
    if unique:
        return unique[:count]
    return [_enrich_place(q.title(), normalize_state(q), 20.5937, 78.9629, source="fallback")]


def reverse_geocode(lat: float, lon: float) -> dict:
    try:
        resp = requests.get(
            NOMINATIM_REVERSE_URL,
            params={"lat": lat, "lon": lon, "format": "json", "zoom": 10},
            headers=HEADERS,
            timeout=6,
        )
        resp.raise_for_status()
        addr = resp.json().get("address", {})
        name = (
            addr.get("city")
            or addr.get("town")
            or addr.get("village")
            or addr.get("county")
            or addr.get("state_district")
            or "Your Location"
        )
        state = addr.get("state", "Maharashtra")
        district = addr.get("state_district") or addr.get("county") or name
        return _enrich_place(name, state, lat, lon, district=district, source="nominatim-gps")
    except Exception:
        # Nearest fallback city by Euclidean distance
        best = min(
            FALLBACK_PLACES.values(),
            key=lambda p: (p[2] - lat) ** 2 + (p[3] - lon) ** 2,
        )
        return _enrich_place(best[0], best[1], lat, lon, source="gps-nearest")


def fetch_live_weather(lat: float, lon: float, fallback_annual_rainfall_mm: float = 1050.0) -> dict:
    try:
        resp = requests.get(
            OPEN_METEO_WEATHER_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m",
                "daily": "precipitation_sum,temperature_2m_max,temperature_2m_min,uv_index_max,sunshine_duration,weather_code",
                "forecast_days": 7,
                "timezone": "Asia/Kolkata",
            },
            headers=HEADERS,
            timeout=6,
        )
        resp.raise_for_status()
        payload = resp.json()
        cur = payload.get("current", {})
        daily = payload.get("daily", {})
        wcode = int(cur.get("weather_code", 1))
        condition, icon = WMO_WEATHER_MAP.get(wcode, ("Partly Cloudy", "partly_cloudy"))

        times = daily.get("time", [])
        tmaxs = daily.get("temperature_2m_max", [])
        tmins = daily.get("temperature_2m_min", [])
        precips = daily.get("precipitation_sum", [])
        uvs = daily.get("uv_index_max", [])
        suns = daily.get("sunshine_duration", [])
        dcodes = daily.get("weather_code", [])

        forecast_7d = []
        for i in range(len(times)):
            dc = int(dcodes[i]) if i < len(dcodes) and dcodes[i] is not None else wcode
            d_cond, d_icon = WMO_WEATHER_MAP.get(dc, ("Partly Cloudy", "partly_cloudy"))
            sun_hrs = round(float(suns[i]) / 3600.0, 1) if i < len(suns) and suns[i] is not None else 7.2
            forecast_7d.append({
                "date": times[i],
                "temp_max_c": round(float(tmaxs[i]), 1) if i < len(tmaxs) and tmaxs[i] is not None else 31.0,
                "temp_min_c": round(float(tmins[i]), 1) if i < len(tmins) and tmins[i] is not None else 21.0,
                "rain_mm": round(float(precips[i] or 0.0), 1) if i < len(precips) else 0.0,
                "uv_max": round(float(uvs[i] or 6.0), 1) if i < len(uvs) else 6.0,
                "sunshine_hrs": sun_hrs,
                "condition": d_cond,
                "icon": d_icon,
            })

        precip_7d = sum(d["rain_mm"] for d in forecast_7d)
        avg_uv = round(sum(d["uv_max"] for d in forecast_7d) / max(1, len(forecast_7d)), 1)
        avg_sun = round(sum(d["sunshine_hrs"] for d in forecast_7d) / max(1, len(forecast_7d)), 1)
        monthly_proxy = max(25.0, min(280.0, (fallback_annual_rainfall_mm / 12.0) * 1.15 + precip_7d * 1.8))

        return {
            "temperature_c": round(float(cur.get("temperature_2m", 27.0)), 1),
            "feels_like_c": round(float(cur.get("apparent_temperature", cur.get("temperature_2m", 27.5))), 1),
            "temp_min_c": forecast_7d[0]["temp_min_c"] if forecast_7d else 21.0,
            "temp_max_c": forecast_7d[0]["temp_max_c"] if forecast_7d else 31.5,
            "humidity_pct": round(float(cur.get("relative_humidity_2m", 68.0)), 1),
            "rainfall_mm_current": round(float(cur.get("rain", cur.get("precipitation", 0.0))), 1),
            "rainfall_mm_7d": round(float(precip_7d), 1),
            "rainfall_mm_seasonal_est": round(float(monthly_proxy), 1),
            "wind_kmh": round(float(cur.get("wind_speed_10m", 10.0)), 1),
            "uv_index": forecast_7d[0]["uv_max"] if forecast_7d else avg_uv,
            "sunshine_hrs": forecast_7d[0]["sunshine_hrs"] if forecast_7d else avg_sun,
            "forecast_7d": forecast_7d,
            "condition": condition,
            "icon": icon,
            "weather_code": wcode,
            "is_live": True,
            "source": "Open-Meteo Live Weather",
        }
    except Exception:
        from datetime import date, timedelta
        monthly_proxy = max(25.0, min(280.0, fallback_annual_rainfall_mm / 10.0))
        today = date.today()
        fallback_days = [
            {
                "date": (today + timedelta(days=i)).isoformat(),
                "temp_max_c": round(30.5 + (i % 3) * 0.8 - (i % 2) * 0.5, 1),
                "temp_min_c": round(21.2 + (i % 3) * 0.4, 1),
                "rain_mm": round([0.0, 2.4, 4.8, 1.2, 0.0, 3.0, 1.0][i], 1),
                "uv_max": round(6.5 + (i % 3) * 0.7, 1),
                "sunshine_hrs": round(7.4 - (i % 3) * 0.6, 1),
                "condition": "Partly Cloudy" if i % 2 == 0 else "Light Showers",
                "icon": "partly_cloudy" if i % 2 == 0 else "rain",
            }
            for i in range(7)
        ]
        return {
            "temperature_c": 27.4,
            "feels_like_c": 29.1,
            "temp_min_c": 21.2,
            "temp_max_c": 31.3,
            "humidity_pct": 66.0,
            "rainfall_mm_current": 0.0,
            "rainfall_mm_7d": 12.4,
            "rainfall_mm_seasonal_est": round(float(monthly_proxy), 1),
            "wind_kmh": 11.2,
            "uv_index": 7.1,
            "sunshine_hrs": 7.4,
            "forecast_7d": fallback_days,
            "condition": "Partly Cloudy",
            "icon": "partly_cloudy",
            "weather_code": 2,
            "is_live": False,
            "source": "Regional Climate Estimate (Offline Fallback)",
        }
