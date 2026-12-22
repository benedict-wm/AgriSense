"""
Maps every Indian State & Union Territory to its primary local language,
Web Speech API BCP-47 voice tag, and typical dominant soil baseline.
"""

STATE_LANGUAGE_MAP: dict[str, dict[str, str]] = {
    "Andhra Pradesh": {"lang": "te", "name": "Telugu", "speech": "te-IN", "soil": "red"},
    "Arunachal Pradesh": {"lang": "en", "name": "English", "speech": "en-IN", "soil": "alluvial"},
    "Assam": {"lang": "bn", "name": "Bengali", "speech": "bn-IN", "soil": "alluvial"},
    "Bihar": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Chhattisgarh": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "red"},
    "Goa": {"lang": "mr", "name": "Marathi", "speech": "mr-IN", "soil": "red"},
    "Gujarat": {"lang": "gu", "name": "Gujarati", "speech": "gu-IN", "soil": "black"},
    "Haryana": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Himachal Pradesh": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Jharkhand": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "red"},
    "Karnataka": {"lang": "kn", "name": "Kannada", "speech": "kn-IN", "soil": "red"},
    "Kerala": {"lang": "ml", "name": "Malayalam", "speech": "ml-IN", "soil": "red"},
    "Madhya Pradesh": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "black"},
    "Maharashtra": {"lang": "mr", "name": "Marathi", "speech": "mr-IN", "soil": "black"},
    "Manipur": {"lang": "en", "name": "English", "speech": "en-IN", "soil": "alluvial"},
    "Meghalaya": {"lang": "en", "name": "English", "speech": "en-IN", "soil": "red"},
    "Mizoram": {"lang": "en", "name": "English", "speech": "en-IN", "soil": "red"},
    "Nagaland": {"lang": "en", "name": "English", "speech": "en-IN", "soil": "red"},
    "Odisha": {"lang": "or", "name": "Odia", "speech": "or-IN", "soil": "red"},
    "Punjab": {"lang": "pa", "name": "Punjabi", "speech": "pa-IN", "soil": "alluvial"},
    "Rajasthan": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "sandy"},
    "Sikkim": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Tamil Nadu": {"lang": "ta", "name": "Tamil", "speech": "ta-IN", "soil": "red"},
    "Telangana": {"lang": "te", "name": "Telugu", "speech": "te-IN", "soil": "black"},
    "Tripura": {"lang": "bn", "name": "Bengali", "speech": "bn-IN", "soil": "red"},
    "Uttar Pradesh": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Uttarakhand": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "West Bengal": {"lang": "bn", "name": "Bengali", "speech": "bn-IN", "soil": "alluvial"},
    "Jammu and Kashmir": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Ladakh": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "sandy"},
    "Delhi": {"lang": "hi", "name": "Hindi", "speech": "hi-IN", "soil": "alluvial"},
    "Chandigarh": {"lang": "pa", "name": "Punjabi", "speech": "pa-IN", "soil": "alluvial"},
    "Puducherry": {"lang": "ta", "name": "Tamil", "speech": "ta-IN", "soil": "alluvial"},
    "Andaman and Nicobar Islands": {"lang": "bn", "name": "Bengali", "speech": "bn-IN", "soil": "red"},
    "Lakshadweep": {"lang": "ml", "name": "Malayalam", "speech": "ml-IN", "soil": "sandy"},
    "Dadra and Nagar Haveli and Daman and Diu": {"lang": "gu", "name": "Gujarati", "speech": "gu-IN", "soil": "black"},
}

STATE_ALIASES = {
    "nct of delhi": "Delhi",
    "national capital territory of delhi": "Delhi",
    "orissa": "Odisha",
    "pondicherry": "Puducherry",
    "uttaranchal": "Uttarakhand",
    "tamilnadu": "Tamil Nadu",
    "bengal": "West Bengal",
    "j&k": "Jammu and Kashmir",
    "jammu & kashmir": "Jammu and Kashmir",
    "andaman & nicobar": "Andaman and Nicobar Islands",
}


def normalize_state(raw_state: str | None) -> str:
    if not raw_state:
        return "Maharashtra"
    cleaned = raw_state.strip()
    low = cleaned.lower()
    if low in STATE_ALIASES:
        return STATE_ALIASES[low]
    for state in STATE_LANGUAGE_MAP:
        if state.lower() == low:
            return state
    for state in STATE_LANGUAGE_MAP:
        if state.lower() in low or low in state.lower():
            return state
    return cleaned


def detect_language_for_state(raw_state: str | None) -> dict[str, str]:
    state = normalize_state(raw_state)
    info = STATE_LANGUAGE_MAP.get(state, {"lang": "en", "name": "English", "speech": "en-IN", "soil": "alluvial"})
    return {"state": state, **info}
