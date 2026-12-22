"""
Baseline NPK & pH profiles for the 4 visual soil cards in AGRISENSE,
plus light regional nutrient adjustments based on Indian soil survey ranges.
All values are transparently flagged as estimated when no Soil Health Card is provided.
"""

SOIL_PROFILES: dict[str, dict] = {
    "red": {
        "id": "red",
        "label": "Red Soil",
        "N": 42,
        "P": 38,
        "K": 46,
        "ph": 6.1,
        "water_retention": "Moderate",
        "texture": "Loamy-sandy, iron-rich",
        "best_for": ["groundnut", "pigeonpeas", "cotton", "maize", "mango", "millet"],
        "color": "#a85c44",
    },
    "black": {
        "id": "black",
        "label": "Black Soil",
        "N": 66,
        "P": 54,
        "K": 72,
        "ph": 7.6,
        "water_retention": "High",
        "texture": "Deep clay (Regur), moisture-retentive",
        "best_for": ["cotton", "soyabean", "chickpea", "lentil", "wheat", "pomegranate"],
        "color": "#3d3935",
    },
    "sandy": {
        "id": "sandy",
        "label": "Sandy Soil",
        "N": 28,
        "P": 24,
        "K": 32,
        "ph": 7.2,
        "water_retention": "Low",
        "texture": "Coarse-granular, fast draining",
        "best_for": ["mothbeans", "mungbean", "watermelon", "muskmelon", "chickpea"],
        "color": "#c5a77c",
    },
    "alluvial": {
        "id": "alluvial",
        "label": "Alluvial Soil",
        "N": 86,
        "P": 52,
        "K": 56,
        "ph": 6.7,
        "water_retention": "Balanced",
        "texture": "Fine silt-loam, river-plain fertile",
        "best_for": ["rice", "wheat", "maize", "banana", "jute", "sugarcane"],
        "color": "#7b6c58",
    },
}

# Small regional N/P/K/pH adjustments for honest regional estimation
STATE_SOIL_OFFSETS: dict[str, dict[str, float]] = {
    "Punjab": {"N": 12, "P": 6, "K": 4, "ph": 0.3},
    "Haryana": {"N": 10, "P": 5, "K": 4, "ph": 0.3},
    "Uttar Pradesh": {"N": 6, "P": 2, "K": 2, "ph": 0.1},
    "West Bengal": {"N": 4, "P": 0, "K": -2, "ph": -0.4},
    "Kerala": {"N": -4, "P": -6, "K": -6, "ph": -0.8},
    "Assam": {"N": 2, "P": -4, "K": -4, "ph": -0.7},
    "Rajasthan": {"N": -6, "P": -4, "K": 2, "ph": 0.5},
    "Gujarat": {"N": -2, "P": 2, "K": 6, "ph": 0.3},
    "Maharashtra": {"N": -4, "P": 0, "K": 4, "ph": 0.1},
    "Tamil Nadu": {"N": 0, "P": 0, "K": 2, "ph": 0.1},
    "Karnataka": {"N": -2, "P": 0, "K": 0, "ph": -0.1},
    "Andhra Pradesh": {"N": 4, "P": 2, "K": 2, "ph": 0.0},
    "Telangana": {"N": 0, "P": 2, "K": 4, "ph": 0.1},
    "Odisha": {"N": -2, "P": -4, "K": -2, "ph": -0.4},
    "Madhya Pradesh": {"N": 0, "P": 2, "K": 2, "ph": 0.1},
}


def resolve_soil_nutrients(
    soil_type: str,
    state: str,
    manual_n: float | None = None,
    manual_p: float | None = None,
    manual_k: float | None = None,
    manual_ph: float | None = None,
    source_label: str | None = None,
) -> dict:
    key = (soil_type or "alluvial").strip().lower()
    if key not in SOIL_PROFILES:
        key = "alluvial"
    base = SOIL_PROFILES[key]
    off = STATE_SOIL_OFFSETS.get(state, {"N": 0, "P": 0, "K": 0, "ph": 0.0})

    est_n = round(max(10, min(140, base["N"] + off["N"])), 1)
    est_p = round(max(10, min(140, base["P"] + off["P"])), 1)
    est_k = round(max(10, min(200, base["K"] + off["K"])), 1)
    est_ph = round(max(4.5, min(9.0, base["ph"] + off["ph"])), 2)

    has_manual = any(v is not None for v in (manual_n, manual_p, manual_k, manual_ph))
    all_manual = all(v is not None for v in (manual_n, manual_p, manual_k, manual_ph))

    return {
        "soil_type": key,
        "soil_label": base["label"],
        "N": float(manual_n) if manual_n is not None else est_n,
        "P": float(manual_p) if manual_p is not None else est_p,
        "K": float(manual_k) if manual_k is not None else est_k,
        "ph": float(manual_ph) if manual_ph is not None else est_ph,
        "is_estimated": not all_manual,
        "source": (
            source_label
            if source_label
            else ("Manual Soil Test" if all_manual else ("Mixed (Soil Test + Regional Estimate)" if has_manual else f"Regional Estimate ({state} · {base['label']})"))
        ),
        "estimated_fields": {
            "N": manual_n is None,
            "P": manual_p is None,
            "K": manual_k is None,
            "ph": manual_ph is None,
        },
        "water_retention": base["water_retention"],
        "texture": base["texture"],
    }
