import os
import re
from typing import Any, Optional

import requests
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field

from backend.config import ROOT_DIR

router = APIRouter(prefix="/api", tags=["voice"])

SUPPORTED_TTS_LANGS = {"en", "hi", "ta", "te", "kn", "ml", "mr", "bn", "gu", "pa"}
TTS_ENDPOINT = "https://translate.google.com/translate_tts"
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
MAX_CHUNK = 165
MAX_TOTAL_CHARS = 650

LANGUAGE_NAMES = {
    "en": "English",
    "hi": "Hindi (हिन्दी)",
    "ta": "Tamil (தமிழ்)",
    "te": "Telugu (తెలుగు)",
    "kn": "Kannada (ಕನ್ನಡ)",
    "ml": "Malayalam (മലയാളം)",
    "mr": "Marathi (मराठी)",
    "bn": "Bengali (বাংলা)",
    "gu": "Gujarati (ગુજરાતી)",
    "pa": "Punjabi (ਪੰਜਾਬੀ)",
    "or": "Odia (ଓଡ଼ିଆ)",
}


def _read_env_value(key: str, default: str = "") -> str:
    """Reads from process env first, then repo-root .env file (zero extra packages)."""
    val = os.getenv(key)
    if val:
        return val.strip()
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return default
    try:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == key:
                return v.strip().strip('"').strip("'")
    except Exception:
        pass
    return default


def _get_gemini_config() -> tuple[str, str]:
    api_key = _read_env_value("GEMINI_API_KEY")
    model = _read_env_value("GEMINI_MODEL", "gemini-2.5-flash") or "gemini-2.5-flash"
    return api_key, model


def _split_tts_chunks(text: str, max_len: int = MAX_CHUNK) -> list[str]:
    clean = re.sub(r"\s+", " ", (text or "").strip())
    if not clean:
        return []
    if len(clean) > MAX_TOTAL_CHARS:
        clean = clean[:MAX_TOTAL_CHARS].rsplit(" ", 1)[0]

    parts = re.split(r"(?<=[.!?।॥,;])\s+", clean)
    chunks: list[str] = []
    cur = ""
    for part in parts:
        part = part.strip()
        if not part:
            continue
        if len(cur) + len(part) + 1 <= max_len:
            cur = f"{cur} {part}".strip() if cur else part
        else:
            if cur:
                chunks.append(cur)
                cur = ""
            if len(part) <= max_len:
                cur = part
            else:
                for w in part.split(" "):
                    if len(cur) + len(w) + 1 <= max_len:
                        cur = f"{cur} {w}".strip() if cur else w
                    else:
                        if cur:
                            chunks.append(cur)
                        cur = w[:max_len]
    if cur:
        chunks.append(cur)
    return chunks


class ChatTurn(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|model)$")
    text: str


class VoiceChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=600)
    lang: str = Field("en", min_length=2, max_length=10)
    history: list[ChatTurn] = Field(default_factory=list)
    form: Optional[dict[str, Any]] = None
    result: Optional[dict[str, Any]] = None


def _build_farm_context(form: Optional[dict[str, Any]], result: Optional[dict[str, Any]]) -> str:
    lines: list[str] = []
    if result:
        loc = result.get("location") or {}
        w = result.get("weather") or {}
        s = result.get("soil") or {}
        top = result.get("top_crop") or {}
        yr = top.get("yield_range") or {}
        alts = [a.get("crop_name") for a in (result.get("alternatives") or [])[:3] if a.get("crop_name")]
        care = top.get("care_plan") or {}
        fert = (care.get("fertilizer_stages") or [])[:2]
        pests = [p.get("name") for p in (care.get("pest_cards") or [])[:3] if p.get("name")]

        lines.append(f"Location: {loc.get('display_name') or loc.get('state') or 'Unknown'}")
        lines.append(f"Season: {result.get('season', 'Unknown')}")
        lines.append(
            f"Soil: {s.get('soil_label', '')} | N={s.get('N')} P={s.get('P')} K={s.get('K')} kg/ha | pH={s.get('ph')} ({'estimated' if s.get('is_estimated') else 'measured'})"
        )
        if result.get("soil_physics"):
            sp = result["soil_physics"]
            lines.append(f"Soil Texture/Drainage: {sp.get('soil_texture', '')}, {sp.get('water_drainage', '')}, feel={sp.get('moisture_feel', '')}")
        if w:
            lines.append(
                f"Live Weather: {w.get('temperature_c')}°C (feels {w.get('feels_like_c')}°C), humidity {w.get('humidity_pct')}%, 7-day rain {w.get('rainfall_mm_7d')} mm, wind {w.get('wind_kmh')} km/h, condition: {w.get('condition')}"
            )
        if top:
            lines.append(
                f"Top Recommended Crop: {top.get('crop_name')} | Yield range: {yr.get('per_acre_min_t')}–{yr.get('per_acre_max_t')} t/acre (total {yr.get('total_min_t')}–{yr.get('total_max_t')} tonnes) | Water need: {top.get('water_need')}"
            )
        if alts:
            lines.append(f"Alternative Crops: {', '.join(alts)}")
        if result.get("drainage_warning"):
            lines.append(f"Drainage Warning: {result['drainage_warning']}")
        if fert:
            stage_txt = "; ".join(f"{st.get('stage')}: {st.get('dosage')}" for st in fert)
            lines.append(f"Fertilizer Stages: {stage_txt}")
        if pests:
            lines.append(f"Common Pests: {', '.join(pests)}")
    elif form:
        sp = form.get("soilPhysics") or {}
        lines.append(f"Entered Location: {form.get('locationQuery') or 'Not provided yet'}")
        lines.append(f"Auto-detected Season: {form.get('season') or 'Rabi'}")
        lines.append(f"Selected Soil Type: {form.get('soilType') or 'alluvial'}")
        lines.append(f"Land Area: {form.get('landAcres') or '2.5'} {form.get('landUnit') or 'acres'}")
        lines.append(f"Soil Feel: texture={sp.get('soilTexture', 'Loamy')}, drainage={sp.get('waterDrainage', 'Moderate')}")
        lines.append("Note: Full live weather & ML crop report has not been run yet.")
    return "\n".join(lines) if lines else "No farm data entered yet."


def _clean_ai_reply(text: str) -> str:
    clean = re.sub(r"[*_`#>\[\]]+", "", text or "")
    clean = re.sub(r"\s+", " ", clean).strip()
    return clean


@router.get("/voice/status")
def voice_status():
    api_key, model = _get_gemini_config()
    return {
        "gemini_configured": bool(api_key),
        "model": model if api_key else None,
    }


@router.post("/voice/chat")
def voice_chat(payload: VoiceChatRequest):
    api_key, primary_model = _get_gemini_config()
    lang_code = payload.lang.lower().split("-")[0]
    if lang_code not in LANGUAGE_NAMES:
        lang_code = "en"
    lang_name = LANGUAGE_NAMES[lang_code]

    if not api_key:
        return {
            "reply": None,
            "lang": lang_code,
            "provider": "fallback",
            "reason": "GEMINI_API_KEY not configured in .env or environment.",
        }

    farm_ctx = _build_farm_context(payload.form, payload.result)
    system_prompt = (
        f"You are AGRISENSE, a warm, practical Indian agricultural voice assistant.\n"
        f"STRICT LANGUAGE RULE: Reply ONLY in {lang_name} using its native script. "
        f"Never switch to English sentences or mix languages (only keep universal short units like NPK, pH, or KVK if needed).\n"
        f"VOICE STYLE RULE: Write 2 to 3 short, natural, easy-to-speak sentences. "
        f"Do NOT use markdown, asterisks, bullet points, numbered lists, or emojis.\n"
        f"SAFETY RULE: For chemical pesticides or exact fertilizer doses, briefly remind the farmer to confirm with their local Krishi Vigyan Kendra (KVK).\n"
        f"If live weather or ML yield is missing because no city was given yet, answer the farming question helpfully first, then lightly mention they can name their district/city for live local weather.\n\n"
        f"CURRENT FARM CONTEXT:\n{farm_ctx}"
    )

    contents: list[dict[str, Any]] = []
    for turn in payload.history[-6:]:
        role = "model" if turn.role in ("assistant", "model") else "user"
        txt = (turn.text or "").strip()
        if txt:
            contents.append({"role": role, "parts": [{"text": txt}]})
    contents.append({"role": "user", "parts": [{"text": payload.message.strip()}]})

    body = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.45,
            "maxOutputTokens": 240,
        },
    }

    models_to_try = [primary_model]
    for fallback_model in ("gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"):
        if fallback_model not in models_to_try:
            models_to_try.append(fallback_model)

    last_error = "Gemini request failed"
    for model in models_to_try:
        try:
            resp = requests.post(
                f"{GEMINI_BASE_URL}/{model}:generateContent",
                params={"key": api_key},
                json=body,
                timeout=15,
            )
            if resp.status_code == 404:
                last_error = f"Model {model} not found"
                continue
            if resp.status_code != 200:
                last_error = f"HTTP {resp.status_code}: {resp.text[:160]}"
                break
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                last_error = "No response candidates returned"
                continue
            parts = ((candidates[0].get("content") or {}).get("parts")) or []
            reply_text = _clean_ai_reply(" ".join(p.get("text", "") for p in parts))
            if reply_text:
                return {
                    "reply": reply_text,
                    "lang": lang_code,
                    "provider": "gemini",
                    "model": model,
                }
        except Exception as exc:
            last_error = str(exc)
            break

    return {
        "reply": None,
        "lang": lang_code,
        "provider": "fallback",
        "reason": last_error,
    }


@router.get("/tts")
def text_to_speech(
    text: str = Query(..., min_length=1, max_length=1000),
    lang: str = Query("en", min_length=2, max_length=8),
):
    code = lang.lower().split("-")[0]
    if code not in SUPPORTED_TTS_LANGS:
        raise HTTPException(
            status_code=404,
            detail=f"Cloud TTS fallback not available for language '{code}'.",
        )

    chunks = _split_tts_chunks(text)
    if not chunks:
        raise HTTPException(status_code=400, detail="Empty text.")

    audio_parts: list[bytes] = []
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
        )
    }

    for chunk in chunks:
        try:
            resp = requests.get(
                TTS_ENDPOINT,
                params={
                    "ie": "UTF-8",
                    "client": "tw-ob",
                    "tl": code,
                    "q": chunk,
                },
                headers=headers,
                timeout=8,
            )
            if resp.status_code != 200 or not resp.content:
                raise HTTPException(
                    status_code=503,
                    detail="TTS service temporarily unavailable.",
                )
            audio_parts.append(resp.content)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail=f"TTS fetch failed: {exc}",
            ) from exc

    return Response(
        content=b"".join(audio_parts),
        media_type="audio/mpeg",
        headers={
            "Cache-Control": "public, max-age=3600",
            "X-TTS-Lang": code,
        },
    )
