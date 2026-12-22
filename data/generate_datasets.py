"""
Generates realistic, agronomically grounded starter datasets matching the exact
schemas of the public Kaggle datasets:
  1. data/Crop_recommendation.csv  (N,P,K,temperature,humidity,ph,rainfall,label)
  2. data/crop_yield.csv           (Crop,Crop_Year,Season,State,Area,Production,Annual_Rainfall,Fertilizer,Pesticide,Yield)

You can drop the original Kaggle CSV files into data/ at any time and re-run:
  python backend/ml/train.py
"""
from __future__ import annotations

import os
import numpy as np
import pandas as pd

SEED = 42
rng = np.random.default_rng(SEED)

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

# (N_mean, N_sd, P_mean, P_sd, K_mean, K_sd, temp_mean, temp_sd, hum_mean, hum_sd, ph_mean, ph_sd, rain_mean, rain_sd)
CROP_SPECS: dict[str, tuple[float, ...]] = {
    "rice":        (80, 12, 48, 8,  40, 6,  23.7, 2.2, 82.2, 4.5, 6.4, 0.5, 236, 32),
    "maize":       (78, 12, 48, 8,  20, 4,  22.4, 2.6, 65.1, 6.0, 6.2, 0.5, 85,  16),
    "chickpea":    (40, 10, 68, 8,  80, 6,  18.9, 1.8, 16.9, 3.0, 7.3, 0.6, 80,  11),
    "kidneybeans": (21, 7,  67, 8,  20, 4,  20.1, 2.5, 21.6, 3.2, 5.7, 0.3, 106, 18),
    "pigeonpeas":  (21, 7,  67, 8,  20, 4,  27.7, 4.5, 48.1, 10,  5.8, 0.6, 149, 26),
    "mothbeans":   (21, 7,  48, 8,  20, 4,  28.2, 2.3, 53.2, 6.5, 6.8, 0.9, 51,  13),
    "mungbean":    (21, 7,  47, 8,  20, 4,  28.5, 1.6, 85.5, 3.0, 6.7, 0.3, 48,  8),
    "blackgram":   (40, 10, 67, 8,  19, 4,  30.0, 2.6, 65.1, 3.5, 7.1, 0.4, 68,  8),
    "lentil":      (19, 7,  68, 8,  19, 4,  24.5, 2.8, 64.8, 3.0, 6.9, 0.4, 46,  6),
    "pomegranate": (19, 7,  19, 6,  40, 5,  21.8, 2.2, 90.1, 3.0, 6.4, 0.5, 107, 6),
    "banana":      (100, 11, 82, 8, 50, 5,  27.4, 1.5, 80.4, 3.2, 6.0, 0.3, 105, 10),
    "mango":       (20, 7,  27, 6,  30, 5,  31.2, 2.7, 50.2, 3.5, 5.8, 0.6, 95,  6),
    "grapes":      (23, 7,  132, 9, 200, 6, 23.8, 7.5, 81.9, 2.2, 6.0, 0.3, 70,  6),
    "watermelon":  (99, 10, 17, 6,  50, 5,  25.6, 1.1, 85.2, 3.0, 6.5, 0.3, 51,  6),
    "muskmelon":   (100, 10, 18, 6, 50, 5,  28.7, 1.0, 92.3, 1.8, 6.4, 0.2, 25,  4),
    "apple":       (21, 7,  134, 9, 200, 6, 22.6, 0.9, 92.3, 1.6, 5.9, 0.3, 113, 8),
    "orange":      (20, 7,  17, 6,  10, 3,  22.8, 4.2, 92.2, 2.0, 7.0, 0.5, 110, 7),
    "papaya":      (50, 10, 59, 8,  50, 5,  33.7, 4.8, 92.4, 1.8, 6.7, 0.2, 143, 35),
    "coconut":     (22, 7,  17, 6,  31, 4,  27.4, 1.4, 94.8, 2.8, 6.0, 0.3, 176, 25),
    "cotton":      (118, 11, 46, 8, 20, 4,  24.0, 1.2, 79.8, 3.0, 6.9, 0.5, 80,  11),
    "jute":        (78, 10, 47, 8,  40, 5,  25.0, 1.2, 79.6, 5.5, 6.7, 0.4, 175, 16),
    "coffee":      (101, 10, 29, 7, 30, 5,  25.5, 1.5, 58.9, 5.8, 6.8, 0.4, 158, 26),
}

# Indian states with baseline annual rainfall (mm) and yield multiplier
STATE_SPECS: dict[str, tuple[float, float]] = {
    "Andhra Pradesh": (940, 1.12),
    "Arunachal Pradesh": (2750, 0.88),
    "Assam": (2280, 0.92),
    "Bihar": (1180, 0.98),
    "Chhattisgarh": (1320, 0.90),
    "Goa": (2900, 1.02),
    "Gujarat": (820, 1.08),
    "Haryana": (610, 1.24),
    "Himachal Pradesh": (1250, 1.05),
    "Jharkhand": (1280, 0.86),
    "Karnataka": (1140, 1.06),
    "Kerala": (2920, 1.08),
    "Madhya Pradesh": (1060, 0.97),
    "Maharashtra": (1120, 1.00),
    "Manipur": (1650, 0.92),
    "Meghalaya": (2850, 0.90),
    "Mizoram": (2450, 0.86),
    "Nagaland": (1950, 0.89),
    "Odisha": (1460, 0.93),
    "Punjab": (650, 1.28),
    "Rajasthan": (490, 0.84),
    "Sikkim": (2620, 0.91),
    "Tamil Nadu": (960, 1.15),
    "Telangana": (960, 1.08),
    "Tripura": (2150, 0.94),
    "Uttar Pradesh": (990, 1.12),
    "Uttarakhand": (1540, 1.04),
    "West Bengal": (1750, 1.10),
    "Jammu and Kashmir": (1020, 0.98),
    "Delhi": (680, 1.02),
    "Puducherry": (1250, 1.14),
}

# Realistic base yields in tonnes per hectare (matching Indian agricultural statistics)
# (base_yield_t_ha, allowed_seasons)
YIELD_CROPS: dict[str, tuple[float, list[str]]] = {
    "Rice":        (3.8,  ["Kharif", "Rabi", "Summer", "Autumn", "Winter", "Whole Year"]),
    "Maize":       (3.1,  ["Kharif", "Rabi", "Summer", "Whole Year"]),
    "Wheat":       (3.5,  ["Rabi", "Winter"]),
    "Chickpea":    (1.15, ["Rabi", "Winter"]),
    "Kidneybeans": (0.95, ["Kharif", "Rabi"]),
    "Pigeonpeas":  (0.92, ["Kharif", "Whole Year"]),
    "Mothbeans":   (0.55, ["Kharif", "Summer"]),
    "Mungbean":    (0.68, ["Kharif", "Summer", "Rabi"]),
    "Blackgram":   (0.72, ["Kharif", "Rabi", "Summer"]),
    "Lentil":      (0.98, ["Rabi", "Winter"]),
    "Pomegranate": (11.2, ["Whole Year", "Rabi", "Kharif"]),
    "Banana":      (34.5, ["Whole Year"]),
    "Mango":       (9.4,  ["Whole Year", "Summer"]),
    "Grapes":      (21.0, ["Whole Year", "Rabi"]),
    "Watermelon":  (22.5, ["Summer", "Whole Year"]),
    "Muskmelon":   (18.0, ["Summer", "Whole Year"]),
    "Apple":       (11.8, ["Whole Year", "Autumn"]),
    "Orange":      (10.6, ["Whole Year", "Winter"]),
    "Papaya":      (38.0, ["Whole Year"]),
    "Coconut":     (10.4, ["Whole Year"]),
    "Cotton":      (1.85, ["Kharif", "Whole Year"]),
    "Jute":        (2.65, ["Kharif"]),
    "Coffee":      (1.10, ["Whole Year"]),
    "Sugarcane":   (74.0, ["Whole Year", "Kharif"]),
    "Groundnut":   (1.82, ["Kharif", "Rabi", "Summer"]),
    "Soyabean":    (1.30, ["Kharif"]),
    "Potato":      (22.8, ["Rabi", "Winter", "Kharif"]),
}

SEASON_MULT = {
    "Kharif": 1.00,
    "Rabi": 1.04,
    "Whole Year": 1.08,
    "Summer": 0.90,
    "Autumn": 0.96,
    "Winter": 0.98,
}


def generate_crop_recommendation() -> pd.DataFrame:
    rows = []
    for label, spec in CROP_SPECS.items():
        (nm, ns, pm, ps, km, ks, tm, ts, hm, hs, phm, phs, rm, rs) = spec
        n_samples = 100
        N = np.clip(rng.normal(nm, ns, n_samples), 0, 140)
        P = np.clip(rng.normal(pm, ps, n_samples), 5, 145)
        K = np.clip(rng.normal(km, ks, n_samples), 5, 205)
        temp = np.clip(rng.normal(tm, ts, n_samples), 8.5, 44.0)
        hum = np.clip(rng.normal(hm, hs, n_samples), 14.0, 99.5)
        ph = np.clip(rng.normal(phm, phs, n_samples), 3.6, 9.6)
        rain = np.clip(rng.normal(rm, rs, n_samples), 20.0, 300.0)
        for i in range(n_samples):
            rows.append({
                "N": int(round(N[i])),
                "P": int(round(P[i])),
                "K": int(round(K[i])),
                "temperature": round(float(temp[i]), 2),
                "humidity": round(float(hum[i]), 2),
                "ph": round(float(ph[i]), 2),
                "rainfall": round(float(rain[i]), 2),
                "label": label,
            })
    df = pd.DataFrame(rows).sample(frac=1, random_state=SEED).reset_index(drop=True)
    return df


def generate_crop_yield() -> pd.DataFrame:
    rows = []
    years = list(range(2010, 2023))
    for state, (base_rain, state_mult) in STATE_SPECS.items():
        for crop, (base_yield, seasons) in YIELD_CROPS.items():
            # Skip clearly implausible combos so state averages feel genuinely Indian
            if crop == "Apple" and state not in ("Himachal Pradesh", "Jammu and Kashmir", "Uttarakhand", "Arunachal Pradesh", "Sikkim"):
                continue
            if crop == "Coffee" and state not in ("Karnataka", "Kerala", "Tamil Nadu", "Andhra Pradesh", "Odisha", "Assam"):
                continue
            if crop == "Coconut" and state not in ("Kerala", "Tamil Nadu", "Karnataka", "Andhra Pradesh", "Goa", "Odisha", "West Bengal", "Gujarat", "Maharashtra", "Puducherry"):
                continue
            if crop == "Jute" and state not in ("West Bengal", "Bihar", "Assam", "Odisha", "Tripura", "Meghalaya", "Andhra Pradesh", "Uttar Pradesh"):
                continue

            for season in seasons:
                for year in rng.choice(years, size=min(4, len(years)), replace=False):
                    rain = float(np.clip(rng.normal(base_rain, base_rain * 0.16), 250, 3800))
                    rain_factor = float(np.clip(0.88 + 0.22 * (rain / max(base_rain, 1.0)), 0.72, 1.18))
                    if base_rain < 650 and crop in ("Rice", "Jute"):
                        rain_factor *= 0.82
                    year_trend = 1.0 + 0.008 * (year - 2010)
                    noise = float(rng.normal(1.0, 0.11))
                    y = max(0.25, base_yield * state_mult * SEASON_MULT[season] * rain_factor * year_trend * noise)
                    area = float(np.round(rng.uniform(1200, 145000), 1))
                    production = float(np.round(area * y, 1))
                    fert_per_ha = float(np.clip(rng.normal(132, 24), 45, 220))
                    pest_per_ha = float(np.clip(rng.normal(0.30, 0.09), 0.08, 0.75))
                    rows.append({
                        "Crop": crop,
                        "Crop_Year": int(year),
                        "Season": season,
                        "State": state,
                        "Area": area,
                        "Production": production,
                        "Annual_Rainfall": round(rain, 1),
                        "Fertilizer": round(area * fert_per_ha, 1),
                        "Pesticide": round(area * pest_per_ha, 2),
                        "Yield": round(float(y), 3),
                    })
    return pd.DataFrame(rows)


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    rec_path = os.path.join(OUT_DIR, "Crop_recommendation.csv")
    yield_path = os.path.join(OUT_DIR, "crop_yield.csv")

    rec_df = generate_crop_recommendation()
    yield_df = generate_crop_yield()

    rec_df.to_csv(rec_path, index=False)
    yield_df.to_csv(yield_path, index=False)
    print(f"Generated {rec_path} ({len(rec_df)} rows, {rec_df['label'].nunique()} crops)")
    print(f"Generated {yield_path} ({len(yield_df)} rows, {yield_df['State'].nunique()} states, {yield_df['Crop'].nunique()} crops)")


if __name__ == "__main__":
    main()
