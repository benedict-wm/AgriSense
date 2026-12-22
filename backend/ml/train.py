"""
Train AGRISENSE ML models from data/Crop_recommendation.csv and data/crop_yield.csv.

Outputs inside backend/ml/artifacts/:
  - crop_model.joblib       (RandomForestClassifier)
  - yield_model.joblib      (RandomForestRegressor)
  - encoders.joblib         (OrdinalEncoder + metadata)
  - regional_stats.json     (State vs All-India yield & rainfall lookup stats)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OrdinalEncoder

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT))

from backend.config import (
    ARTIFACTS_DIR,
    CROP_MODEL_PATH,
    CROP_REC_CSV,
    CROP_YIELD_CSV,
    ENCODERS_PATH,
    HECTARES_PER_ACRE,
    REGIONAL_STATS_PATH,
    YIELD_MODEL_PATH,
)


def train_crop_classifier() -> tuple[RandomForestClassifier, float]:
    df = pd.read_csv(CROP_REC_CSV)
    feature_cols = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    X = df[feature_cols]
    y = df["label"].astype(str).str.strip().str.lower()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    clf = RandomForestClassifier(
        n_estimators=180,
        max_depth=16,
        min_samples_split=3,
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)
    acc = float(accuracy_score(y_test, clf.predict(X_test)))
    print(f"[CropClassifier] Validation accuracy: {acc:.4f} ({len(clf.classes_)} crops)")
    return clf, acc


def train_yield_regressor() -> tuple[RandomForestRegressor, OrdinalEncoder, dict, float]:
    df = pd.read_csv(CROP_YIELD_CSV)
    df.columns = [c.strip() for c in df.columns]
    df["Crop"] = df["Crop"].astype(str).str.strip()
    df["Season"] = df["Season"].astype(str).str.strip()
    df["State"] = df["State"].astype(str).str.strip()
    df = df.dropna(subset=["Crop", "Season", "State", "Annual_Rainfall", "Yield"])
    df = df[df["Yield"] > 0].copy()

    cat_cols = ["Crop", "Season", "State"]
    encoder = OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)
    X_cat = encoder.fit_transform(df[cat_cols])
    X_num = df[["Annual_Rainfall"]].to_numpy(dtype=float)
    X = np.hstack([X_cat, X_num])
    y = df["Yield"].to_numpy(dtype=float)  # tonnes / hectare

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    reg = RandomForestRegressor(
        n_estimators=160,
        max_depth=18,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    reg.fit(X_train, y_train)
    r2 = float(r2_score(y_test, reg.predict(X_test)))
    print(f"[YieldRegressor] Validation R2: {r2:.4f} ({len(df)} rows)")

    # Build State vs All-India lookup stats
    all_india_crop_yield: dict[str, dict] = {}
    for crop, grp in df.groupby("Crop"):
        ys = grp["Yield"].to_numpy(dtype=float)
        all_india_crop_yield[crop.lower()] = {
            "mean_t_ha": round(float(np.mean(ys)), 3),
            "p20_t_ha": round(float(np.percentile(ys, 20)), 3),
            "p80_t_ha": round(float(np.percentile(ys, 80)), 3),
            "mean_t_acre": round(float(np.mean(ys) * HECTARES_PER_ACRE), 3),
            "p20_t_acre": round(float(np.percentile(ys, 20) * HECTARES_PER_ACRE), 3),
            "p80_t_acre": round(float(np.percentile(ys, 80) * HECTARES_PER_ACRE), 3),
            "mean_rainfall": round(float(grp["Annual_Rainfall"].mean()), 1),
            "samples": int(len(grp)),
        }

    state_crop_yield: dict[str, dict[str, dict]] = {}
    for (state, crop), grp in df.groupby(["State", "Crop"]):
        ys = grp["Yield"].to_numpy(dtype=float)
        state_crop_yield.setdefault(state, {})[crop.lower()] = {
            "mean_t_ha": round(float(np.mean(ys)), 3),
            "p20_t_ha": round(float(np.percentile(ys, 20)), 3),
            "p80_t_ha": round(float(np.percentile(ys, 80)), 3),
            "mean_t_acre": round(float(np.mean(ys) * HECTARES_PER_ACRE), 3),
            "p20_t_acre": round(float(np.percentile(ys, 20) * HECTARES_PER_ACRE), 3),
            "p80_t_acre": round(float(np.percentile(ys, 80) * HECTARES_PER_ACRE), 3),
            "mean_rainfall": round(float(grp["Annual_Rainfall"].mean()), 1),
            "samples": int(len(grp)),
        }

    state_rainfall = (
        df.groupby("State")["Annual_Rainfall"].mean().round(1).to_dict()
    )
    india_rainfall = round(float(df["Annual_Rainfall"].mean()), 1)

    stats = {
        "all_india_rainfall_mm": india_rainfall,
        "state_rainfall_mm": state_rainfall,
        "all_india_crop_yield": all_india_crop_yield,
        "state_crop_yield": state_crop_yield,
        "known_crops": sorted(df["Crop"].unique().tolist()),
        "known_states": sorted(df["State"].unique().tolist()),
        "known_seasons": sorted(df["Season"].unique().tolist()),
        "dataset_rows": {
            "crop_recommendation": int(len(pd.read_csv(CROP_REC_CSV))),
            "crop_yield": int(len(df)),
        },
        "source_note": "Trained on local CSV datasets matching Kaggle Crop_recommendation.csv and crop_yield.csv schemas.",
    }
    return reg, encoder, stats, r2


def main() -> None:
    if not CROP_REC_CSV.exists() or not CROP_YIELD_CSV.exists():
        print("CSV datasets missing — generating starter datasets first...")
        from data.generate_datasets import main as gen_main
        gen_main()

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    clf, acc = train_crop_classifier()
    reg, encoder, stats, r2 = train_yield_regressor()

    joblib.dump(clf, CROP_MODEL_PATH)
    joblib.dump(reg, YIELD_MODEL_PATH)
    joblib.dump(
        {
            "encoder": encoder,
            "crop_features": ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"],
            "yield_cat_cols": ["Crop", "Season", "State"],
            "crop_classes": clf.classes_.tolist(),
            "metrics": {"crop_accuracy": round(acc, 4), "yield_r2": round(r2, 4)},
        },
        ENCODERS_PATH,
    )
    with open(REGIONAL_STATS_PATH, "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2)

    print(f"Saved ML artifacts to {ARTIFACTS_DIR}")


if __name__ == "__main__":
    main()
