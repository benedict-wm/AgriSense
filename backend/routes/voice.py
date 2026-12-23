import re
import requests
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response

router = APIRouter(prefix="/api", tags=["voice"])

SUPPORTED_TTS_LANGS = {"en", "hi", "ta", "te", "kn", "ml", "mr", "bn", "gu", "pa"}
TTS_ENDPOINT = "https://translate.google.com/translate_tts"
MAX_CHUNK = 165
MAX_TOTAL_CHARS = 650


def _split_tts_chunks(text: str, max_len: int = MAX_CHUNK) -> list[str]:
    clean = re.sub(r"\s+", " ", (text or "").strip())
    if not clean:
        return []
    if len(clean) > MAX_TOTAL_CHARS:
        clean = clean[:MAX_TOTAL_CHARS].rsplit(" ", 1)[0]

    # Split on English and Indic sentence punctuation first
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
                words = part.split(" ")
                for w in words:
                    if len(cur) + len(w) + 1 <= max_len:
                        cur = f"{cur} {w}".strip() if cur else w
                    else:
                        if cur:
                            chunks.append(cur)
                        cur = w[:max_len]
    if cur:
        chunks.append(cur)
    return chunks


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
