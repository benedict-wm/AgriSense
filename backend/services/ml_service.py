"""
Loads trained RandomForest models & regional statistics and computes:
  - Top recommended crop + alternatives (season-aware ranking)
  - Honest min–max yield range (per acre AND total tonnes for the user's land)
  - State vs. All-India yield & rainfall comparison bars
  - Practical fertilizer, pest, and irrigation advice
"""
from __future__ import annotations

import json
import numpy as np
import pandas as pd
import joblib

from backend.config import (
    CROP_MODEL_PATH,
    ENCODERS_PATH,
    HECTARES_PER_ACRE,
    REGIONAL_STATS_PATH,
    YIELD_MODEL_PATH,
)
from backend.services.advisory_service import get_crop_advisory, get_water_need, build_care_plan


class MLService:
    def __init__(self) -> None:
        self.crop_model = None
        self.yield_model = None
        self.meta = None
        self.stats = None
        self._load()

    def _load(self) -> None:
        if not (CROP_MODEL_PATH.exists() and YIELD_MODEL_PATH.exists() and ENCODERS_PATH.exists() and REGIONAL_STATS_PATH.exists()):
            from backend.ml.train import main as train_main
            train_main()

        self.crop_model = joblib.load(CROP_MODEL_PATH)
        self.yield_model = joblib.load(YIELD_MODEL_PATH)
        self.meta = joblib.load(ENCODERS_PATH)
        with open(REGIONAL_STATS_PATH, "r", encoding="utf-8") as f:
            self.stats = json.load(f)

    def _predict_yield_range(self, crop_key: str, state: str, season: str, annual_rainfall_mm: float, land_acres: float) -> dict:
        encoder = self.meta["encoder"]
        known_crops = {c.lower(): c for c in self.stats["known_crops"]}
        crop_title = known_crops.get(crop_key, crop_key.title())

        # Match state/season gracefully if unseen
        known_states = set(self.stats["known_states"])
        state_in = state if state in known_states else "Maharashtra"
        known_seasons = set(self.stats["known_seasons"])
        season_in = season if season in known_seasons else "Kharif"

        cat_df = pd.DataFrame([{"Crop": crop_title, "Season": season_in, "State": state_in}])
        X_cat = encoder.transform(cat_df)
        X = np.hstack([X_cat, np.array([[float(annual_rainfall_mm)]])])

        # Collect tree-level predictions for honest spread (20th–80th percentile)
        tree_preds = np.array([tree.predict(X)[0] for tree in self.yield_model.estimators_], dtype=float)
        mean_t_ha = float(np.mean(tree_preds))
        p20_t_ha = float(np.percentile(tree_preds, 20))
        p80_t_ha = float(np.percentile(tree_preds, 80))

        # Ensure a realistic honest range even if trees agree tightly
        spread = max(p80_t_ha - p20_t_ha, mean_t_ha * 0.24)
        low_t_ha = max(0.2, mean_t_ha - spread * 0.55)
        high_t_ha = max(low_t_ha + 0.15, mean_t_ha + spread * 0.55)

        min_per_acre = round(low_t_ha * HECTARES_PER_ACRE, 2)
        max_per_acre = round(high_t_ha * HECTARES_PER_ACRE, 2)
        mid_per_acre = round(mean_t_ha * HECTARES_PER_ACRE, 2)

        acres = max(0.1, float(land_acres))
        return {
            "crop_title": crop_title,
            "per_acre_min_t": min_per_acre,
            "per_acre_max_t": max_per_acre,
            "per_acre_mid_t": mid_per_acre,
            "total_min_t": round(min_per_acre * acres, 2),
            "total_max_t": round(max_per_acre * acres, 2),
            "total_mid_t": round(mid_per_acre * acres, 2),
            "land_acres": round(acres, 2),
            "unit": "tonnes",
        }

    def _build_comparison(self, crop_key: str, state: str, live_rainfall_est: float) -> dict:
        india_crop = self.stats["all_india_crop_yield"].get(crop_key)
        state_crop = self.stats["state_crop_yield"].get(state, {}).get(crop_key)
        india_rain = float(self.stats["all_india_rainfall_mm"])
        state_rain = float(self.stats["state_rainfall_mm"].get(state, india_rain))

        india_yield_acre = india_crop["mean_t_acre"] if india_crop else 0.0
        state_yield_acre = state_crop["mean_t_acre"] if state_crop else india_yield_acre

        yield_delta_pct = (
            round(((state_yield_acre - india_yield_acre) / india_yield_acre) * 100, 1)
            if india_yield_acre > 0
            else 0.0
        )
        rain_delta_pct = (
            round(((state_rain - india_rain) / india_rain) * 100, 1)
            if india_rain > 0
            else 0.0
        )

        return {
            "state_name": state,
            "has_state_crop_history": state_crop is not None,
            "state_yield_t_acre": round(float(state_yield_acre), 2),
            "india_yield_t_acre": round(float(india_yield_acre), 2),
            "yield_delta_pct": yield_delta_pct,
            "state_rainfall_mm": round(state_rain, 1),
            "india_rainfall_mm": round(india_rain, 1),
            "rainfall_delta_pct": rain_delta_pct,
            "seasonal_live_rainfall_est_mm": round(float(live_rainfall_est), 1),
            "samples_state": int(state_crop["samples"]) if state_crop else 0,
            "samples_india": int(india_crop["samples"]) if india_crop else 0,
        }

    def recommend(
        self,
        soil: dict,
        weather: dict,
        state: str,
        season: str,
        land_acres: float,
        irrigation_source: str | None = None,
        crop_goal: str | None = None,
        previous_crop: str | None = None,
        soil_physics: dict | None = None,
    ) -> dict:
        features = pd.DataFrame([{
            "N": soil["N"],
            "P": soil["P"],
            "K": soil["K"],
            "temperature": weather["temperature_c"],
            "humidity": weather["humidity_pct"],
            "ph": soil["ph"],
            "rainfall": weather["rainfall_mm_seasonal_est"],
        }])

        proba = self.crop_model.predict_proba(features)[0]
        classes = self.crop_model.classes_

        LOW_WATER = {"chickpea", "lentil", "mothbeans", "mungbean", "blackgram", "pigeonpeas", "pomegranate", "muskmelon"}
        WATER_LOVING = {"rice", "jute", "banana", "coconut"}
        CASH_CROPS = {"cotton", "grapes", "pomegranate", "mango", "banana", "coffee", "jute", "apple"}
        SOIL_BUILDERS = {"chickpea", "lentil", "mungbean", "blackgram", "pigeonpeas", "mothbeans", "kidneybeans"}
        HIGH_YIELD = {"banana", "papaya", "watermelon", "muskmelon", "grapes", "rice", "maize", "pomegranate"}

        goal = (crop_goal or "").lower()
        irr = (irrigation_source or "").lower()
        prev = (previous_crop or "").strip().lower()
        phys = soil_physics or {}
        drainage = (phys.get("water_drainage") or "").lower()
        texture = (phys.get("soil_texture") or "").lower()
        compacted = bool(phys.get("is_compacted", False))

        drainage_warning = None
        if "poor" in drainage or "waterlog" in drainage:
            drainage_warning = "Your soil waterlogs easily — prioritize raised beds, open drainage channels, and moisture-tolerant crops."
        elif "excessive" in drainage or "quick" in drainage:
            drainage_warning = "Your soil dries out quickly — mulch beds, add organic compost/FYM, and favor drought-resilient or drip-irrigated crops."
        elif compacted:
            drainage_warning = "Compacted surface crust detected — deep ploughing or green manuring before sowing will boost root depth and yield."

        def score_for_season(target_season: str):
            ranked_s = []
            for idx, crop_key in enumerate(classes):
                raw_prob = float(proba[idx])
                adv = get_crop_advisory(crop_key)
                season_match = target_season in adv["seasons"]
                score = raw_prob * (1.28 if season_match else 0.72)

                if irr == "rainfed" and crop_key in LOW_WATER:
                    score *= 1.18
                elif irr in ("drip", "canal", "borewell") and crop_key in HIGH_YIELD:
                    score *= 1.08

                if "low water" in goal and crop_key in LOW_WATER:
                    score *= 1.25
                elif "cash" in goal and crop_key in CASH_CROPS:
                    score *= 1.22
                elif "soil" in goal and crop_key in SOIL_BUILDERS:
                    score *= 1.25
                elif "yield" in goal and crop_key in HIGH_YIELD:
                    score *= 1.18

                # Soil Physics refinement (Page 5)
                if ("poor" in drainage or "waterlog" in drainage) and crop_key in WATER_LOVING:
                    score *= 1.14
                elif ("excessive" in drainage or "sandy" in texture) and crop_key in LOW_WATER:
                    score *= 1.20
                elif "loam" in texture:
                    score *= 1.05
                elif "clay" in texture and crop_key in ("cotton", "rice", "wheat", "chickpea"):
                    score *= 1.12

                if prev and prev in crop_key:
                    score *= 0.78

                ranked_s.append((crop_key, score, raw_prob, season_match, adv))
            ranked_s.sort(key=lambda x: x[1], reverse=True)
            return ranked_s

        ranked = score_for_season(season)
        total_score = sum(x[1] for x in ranked) or 1.0

        annual_rain = float(self.stats["state_rainfall_mm"].get(state, self.stats["all_india_rainfall_mm"]))
        recommendations = []
        for crop_key, score, raw_prob, season_match, adv in ranked[:4]:
            yr = self._predict_yield_range(crop_key, state, season, annual_rain, land_acres)
            recommendations.append({
                "crop_id": crop_key,
                "crop_name": crop_key.title(),
                "confidence_pct": round(min(97.0, max(12.0, (score / total_score) * 100 * 1.45)), 1),
                "raw_model_prob_pct": round(raw_prob * 100, 1),
                "season_match": season_match,
                "water_need": get_water_need(crop_key),
                "archetype": adv["archetype"],
                "accent": adv["accent"],
                "summary": adv["summary"],
                "fertilizer": adv["fertilizer"],
                "pest": adv["pest"],
                "irrigation": adv["irrigation"],
                "care_plan": build_care_plan(crop_key),
                "yield_range": yr,
            })

        # Build seasonal top-3 crop tabs for Page 6 (Kharif, Rabi, Zaid/Summer)
        seasonal_picks = {}
        for s_key, s_label in (("Kharif", "Kharif"), ("Rabi", "Rabi"), ("Summer", "Zaid")):
            r_list = score_for_season(s_key)
            s_tot = sum(x[1] for x in r_list) or 1.0
            seasonal_picks[s_label] = [
                {
                    "crop_id": ck,
                    "crop_name": ck.title(),
                    "fit_pct": round(min(96.0, max(15.0, (sc / s_tot) * 100 * 1.45)), 1),
                    "water_need": get_water_need(ck),
                    "summary": ad["summary"],
                    "yield_range": self._predict_yield_range(ck, state, s_key, annual_rain, land_acres),
                    "care_plan": build_care_plan(ck),
                }
                for ck, sc, _, _, ad in r_list[:3]
            ]

        top = recommendations[0]
        comparison = self._build_comparison(top["crop_id"], state, weather["rainfall_mm_seasonal_est"])

        return {
            "top_crop": top,
            "alternatives": recommendations[1:],
            "seasonal_picks": seasonal_picks,
            "drainage_warning": drainage_warning,
            "comparison": comparison,
            "model_metrics": self.meta["metrics"],
            "dataset_rows": self.stats["dataset_rows"],
        }


ml_service = MLService()
