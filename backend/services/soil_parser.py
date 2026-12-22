"""
Zero-paid-API Soil Health Card / Soil Test Document parser.
Supports PDF, TXT, CSV, and JSON locally via pypdf + regex.
For JPG/PNG scans, returns a clean image-received status so users can confirm/edit N, P, K, pH manually.
"""
from __future__ import annotations

import io
import re
from pypdf import PdfReader

PATTERNS = {
    "N": [
        r"(?:available\s+)?nitrogen\s*(?:\(\s*n\s*\))?\s*[:=\-]?\s*(\d{1,3}(?:\.\d{1,2})?)",
        r"\bn\s*[:=]\s*(\d{1,3}(?:\.\d{1,2})?)",
    ],
    "P": [
        r"(?:available\s+)?phosphor(?:us|ous)\s*(?:\(\s*p\s*\))?\s*[:=\-]?\s*(\d{1,3}(?:\.\d{1,2})?)",
        r"\bp\s*[:=]\s*(\d{1,3}(?:\.\d{1,2})?)",
    ],
    "K": [
        r"(?:available\s+)?potassium\s*(?:\(\s*k\s*\))?\s*[:=\-]?\s*(\d{1,3}(?:\.\d{1,2})?)",
        r"\bk\s*[:=]\s*(\d{1,3}(?:\.\d{1,2})?)",
    ],
    "ph": [
        r"\bp\s*h\s*(?:value|level)?\s*[:=\-]?\s*(\d(?:\.\d{1,2})?)",
    ],
}


def _extract_values(text: str) -> dict[str, float]:
    found: dict[str, float] = {}
    cleaned = re.sub(r"[,\t]+", " ", text.lower())
    for key, regexes in PATTERNS.items():
        for rx in regexes:
            m = re.search(rx, cleaned, flags=re.IGNORECASE)
            if m:
                val = float(m.group(1))
                if key == "ph" and 3.0 <= val <= 10.5:
                    found[key] = round(val, 2)
                    break
                if key in ("N", "P", "K") and 0 <= val <= 600:
                    # Indian Soil Health Cards often report N/P/K in kg/ha (~1x-3x model scale)
                    found[key] = round(val if val <= 200 else min(140.0, val / 3.0), 1)
                    break
    return found


def parse_soil_document(filename: str, content: bytes) -> dict:
    ext = (filename.rsplit(".", 1)[-1] if "." in filename else "").lower()
    raw_text = ""

    if ext in ("png", "jpg", "jpeg", "webp"):
        return {
            "filename": filename,
            "file_type": ext,
            "parsed": False,
            "values": {},
            "message": "Soil Health Card image attached. Because AGRISENSE uses zero paid cloud OCR APIs, please confirm N, P, K, and pH below (or upload a PDF/TXT/CSV report for auto-extraction).",
        }

    try:
        if ext == "pdf":
            reader = PdfReader(io.BytesIO(content))
            raw_text = "\n".join((page.extract_text() or "") for page in reader.pages)
        else:
            raw_text = content.decode("utf-8", errors="ignore")
    except Exception as exc:
        return {
            "filename": filename,
            "file_type": ext,
            "parsed": False,
            "values": {},
            "message": f"Could not read text from {filename} ({exc}). You can enter N, P, K, and pH manually below.",
        }

    values = _extract_values(raw_text)
    if values:
        return {
            "filename": filename,
            "file_type": ext,
            "parsed": True,
            "values": values,
            "extracted_keys": list(values.keys()),
            "message": f"Extracted {', '.join(k.upper() if k != 'ph' else 'pH' for k in values)} from {filename}. You can adjust any value before running analysis.",
        }

    return {
        "filename": filename,
        "file_type": ext,
        "parsed": False,
        "values": {},
        "message": f"No N, P, K, or pH numbers matched inside {filename}. Please enter values manually or rely on honest regional defaults.",
    }
