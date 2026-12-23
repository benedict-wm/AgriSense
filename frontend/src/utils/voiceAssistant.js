import { getLocalizedCropName } from '../i18n/cropNames';
import {
  VOICE_REPLIES,
  VOICE_SEASON_CROPS,
  VOICE_SEASON_LABELS,
  VOICE_SOIL_NAMES,
  detectScriptLanguage,
} from '../i18n/voiceCopy';

const INTENT_KEYWORDS = {
  greeting: [
    'hello', 'hi ', 'hey', 'namaste', 'good morning', 'good afternoon', 'good evening',
    'నమస్కారం', 'హలో', 'హాయ్',
    'नमस्ते', 'नमस्कार', 'हेलो', 'हाय',
    'வணக்கம்', 'ஹலோ',
    'ನಮಸ್ಕಾರ', 'നമസ്കാരം', 'নমস্কার', 'નમસ્તે', 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ', 'ନମସ୍କାର',
  ],
  cropPlant: [
    'crop', 'crops', 'plant', 'plants', 'grow', 'best crop', 'which crop', 'seed', 'seeds', 'harvest', 'yield',
    'పంట', 'పంటలు', 'మొక్క', 'మొక్కలు', 'విత్తనం', 'దిగుబడి', 'మంచి పంట',
    'फ़सल', 'फसल', 'पौधे', 'पौधा', 'बीज', 'खेती', 'उपज', 'सही फ़सल', 'सही फसल',
    'பயிர்', 'செடி', 'விதை', 'மகசூல்', 'சிறந்த பயிர்',
    'ಬೆಳೆ', 'ಸಸಿ', 'വിള', 'ചെടി', 'पीक', 'रोपे', 'ফসল', 'গাছ', 'પાક', 'છોડ', 'ਫ਼ਸਲ', 'ਪੌਦੇ', 'ଫସଲ', 'ଗଛ',
  ],
  gps: [
    'use my gps', 'use gps', 'detect my location', 'find my location',
    'జీపీఎస్', 'gps వాడు', 'లొకేషన్ గుర్తించు',
    'जीपीएस', 'मेरी लोकेशन', 'लोकेशन बताओ',
    'ஜிபிஎஸ்', 'இடம் கண்டறி',
    'ಜಿಪಿಎಸ್', 'ജിപിഎസ്', 'জিপিএস', 'જીપીએસ', 'ਜੀਪੀਐਸ', 'ଜିପିଏସ୍',
  ],
  analyze: [
    'analyze my farm', 'run analysis', 'start analysis', 'get recommendation',
    'విశ్లేషించు', 'విశ్లేషణ', 'నా పొలాన్ని',
    'विश्लेषण', 'जांच शुरू', 'चेक करो',
    'ஆய்வு', 'பண்ணையை ஆய்வு',
    'ವಿಶ್ಲೇಷಣೆ', 'വിശകലനം', 'বিশ্লেষণ', 'વિશ્લેષણ', 'ਵਿਸ਼ਲੇਸ਼ਣ', 'ବିଶ୍ଳେଷଣ',
  ],
  weather: [
    'weather', 'rain', 'temp', 'temperature', 'forecast', '7-day', 'wind', 'climate',
    'వాతావరణం', 'వర్షం', 'ఉష్ణోగ్రత', 'గాలి', '7-రోజుల', '7 రోజుల', 'ఎండ',
    'मौसम', 'बारिश', 'वर्षा', 'तापमान', 'हवा', '7 दिन',
    'வானிலை', 'மழை', 'வெப்பநிலை', 'காற்று',
    'ಹವಾಮಾನ', 'ಮಳೆ', 'ತಾಪಮಾನ',
    'കാലാവസ്ഥ', 'മഴ', 'താപനില',
    'हवामान', 'पाऊस',
    'আবহাওয়া', 'বৃষ্টি', 'তাপমাত্রা',
    'હવામાન', 'વરસાદ', 'તાપમાન',
    'ਮੌਸਮ', 'ਮੀਂਹ', 'ਤਾਪਮਾਨ',
    'ପାଣିପାଗ', 'ବର୍ଷା', 'ତାପମାତ୍ରା',
  ],
  fertilizer: [
    'fertilizer', 'fertiliser', 'schedule', 'urea', 'dap', 'npk', 'manure', 'dose',
    'ఎరువు', 'ఎరువుల', 'యూరియా', 'షెడ్యూల్', 'మోతాదు',
    'उर्वरक', 'खाद', 'यूरिया', 'डीएपी', 'सारणी',
    'உரம்', 'உர', 'யூரியா', 'அட்டவணை',
    'ಗೊಬ್ಬರ', 'ವೇಳಾಪಟ್ಟಿ',
    'വളം', 'വള',
    'खत', 'वेळापत्रक',
    'সার',
    'ખાતર',
    'ਖਾਦ',
    'ସାର',
  ],
  pest: [
    'pest', 'disease', 'spray', 'protect', 'bug', 'insect', 'fungus', 'neem',
    'పురుగు', 'పురుగుల', 'తెగులు', 'తెగుళ్ల', 'రక్షణ', 'పిచికారీ', 'మందు', 'వేప',
    'कीट', 'रोग', 'छिड़काव', 'सुरक्षा', 'दवा', 'नीम',
    'பூச்சி', 'நோய்', 'பாதுகாப்பு', 'மருந்து',
    'ಕೀಟ', 'ರೋಗ', 'ರಕ್ಷಣೆ',
    'കീട', 'രോഗ', 'സംരക്ഷണം',
    'कीड', 'रोग', 'फवारणी',
    'পোকা', 'রোগ', 'সুরক্ষা',
    'જીવાત', 'રોગ', 'રક્ષણ',
    'ਕੀੜੇ', 'ਬਿਮਾਰੀ', 'ਸੁਰੱਖਿਆ',
    'କୀଟ', 'ରୋଗ', 'ସୁରକ୍ଷା',
  ],
  drainage: [
    'drain', 'drainage', 'texture', 'waterlog', 'moisture',
    'పారుదల', 'తేమ', 'ఆకృతి', 'నీరు నిల',
    'जल निकासी', 'नमी', 'बनावट',
    'வடிகால்', 'ஈரப்பதம்',
    'ಬಸಿಯುವಿಕೆ', 'ತೇವಾಂಶ',
    'നീർവാർച്ച', 'ഈർപ്പം',
    'निचरा', 'ओलावा',
    'নিষ্কাশন', 'আর্দ্রতা',
    'નિતાર', 'ભેજ',
    'ਨਿਕਾਸ', 'ਨਮੀ',
    'ନିଷ୍କାସନ', 'ଆର୍ଦ୍ରତା',
  ],
  soil: [
    'soil', 'ph', 'nitrogen', 'phosphorus', 'potassium', 'nutrients',
    'నేల', 'మట్టి', 'పీహెచ్', 'నైట్రోజన్', 'ఫాస్పరస్', 'పొటాషియం', 'పోషకాలు',
    'मिट्टी', 'मृदा', 'पीएच', 'नाइट्रोजन', 'पोटैशियम', 'पोषक',
    'மண்', 'ஊட்டச்சத்து', 'நைட்ரஜன்',
    'ಮಣ್ಣು', 'ಪೋಷಕಾಂಶ',
    'മണ്ണ്', 'പോഷക',
    'माती', 'पोषक',
    'মাটি', 'পুষ্টি',
    'જમીન', 'પોષક',
    'ਮਿੱਟੀ', 'ਪੋਸ਼ਕ',
    'ମାଟି', 'ପୋଷକ',
  ],
  navNutrients: [
    'show nutrient', 'open nutrient', 'go to nutrient', 'minerals',
    'ఖనిజ', 'పోషకాల పేజీ', 'పోషకాలు చూపు',
    'पोषक तत्व दिखाओ', 'खनिज',
    'ஊட்டச்சத்து பக்கம்',
  ],
  navReport: [
    'crop care', 'go to care', 'show care', 'open report', 'show report',
    'నివేదిక', 'సంరక్షణ పేజీ',
    'रिपोर्ट दिखाओ', 'रिपोर्ट खोलो',
    'அறிக்கை',
  ],
  navHome: ['go home', 'open home', 'హోమ్', 'होम पेज', 'முகப்பு'],
  navLogin: ['sign in', 'log in', 'login', 'account', 'లాగిన్', 'लॉग इन', 'உள்நுழை'],
};

const SOIL_KEYWORDS = [
  { key: 'red', words: ['red soil', 'red', 'ఎర్ర', 'लाल', 'செம்மண்', 'ಕೆಂಪು', 'ചെമ്മണ്ണ്', 'तांबडी', 'লাল', 'લાલ', 'ਲਾਲ', 'ଲାଲ'] },
  { key: 'black', words: ['black soil', 'black', 'నల్ల', 'काली', 'கரிசல்', 'ಕಪ್ಪು', 'കറുത്ത', 'काळी', 'কালো', 'કાળી', 'ਕਾਲੀ', 'କଳା'] },
  { key: 'sandy', words: ['sandy soil', 'sandy', 'ఇసుక', 'रेतीली', 'மணல்', 'ಮರಳು', 'മണൽ', 'वालुकामय', 'বেলে', 'રેતાળ', 'ਰੇਤਲੀ', 'ବାଲିଆ'] },
  { key: 'alluvial', words: ['alluvial soil', 'alluvial', 'ఒండ్రు', 'जलोढ़', 'வண்டல்', 'ಮೆಕ್ಕಲು', 'എക്കൽ', 'गाळाची', 'পলি', 'કાંપવાળી', 'ਜਲੋੜ੍ਹ', 'ପଟୁ'] },
];

function hasAny(text, words) {
  return words.some((w) => text.includes(w));
}

export function isLikelyFarmQuestion(rawInput) {
  const q = (rawInput || '').trim().toLowerCase();
  if (!q) return false;
  return (
    q.includes('?') ||
    hasAny(q, INTENT_KEYWORDS.greeting) ||
    hasAny(q, INTENT_KEYWORDS.cropPlant) ||
    hasAny(q, INTENT_KEYWORDS.weather) ||
    hasAny(q, INTENT_KEYWORDS.fertilizer) ||
    hasAny(q, INTENT_KEYWORDS.pest) ||
    hasAny(q, INTENT_KEYWORDS.drainage) ||
    hasAny(q, INTENT_KEYWORDS.soil) ||
    hasAny(q, INTENT_KEYWORDS.gps) ||
    hasAny(q, INTENT_KEYWORDS.analyze) ||
    hasAny(q, INTENT_KEYWORDS.navNutrients) ||
    hasAny(q, INTENT_KEYWORDS.navReport) ||
    hasAny(q, INTENT_KEYWORDS.navHome) ||
    hasAny(q, INTENT_KEYWORDS.navLogin)
  );
}

function cleanSpokenCrop(name) {
  // Prefer the single natural name before any slash (e.g., "వరి / బియ్యం" -> "వరి")
  return (name || '').split('/')[0].trim();
}

/**
 * Parses spoken/typed commands & farm questions in ANY supported Indian language.
 * Always replies STRICTLY in the detected input script language (or active UI language).
 * Returns { reply, replyLang, action? }.
 */
export function processVoiceInput(rawInput, { form, result, langCode }) {
  const input = (rawInput || '').trim();
  const q = input.toLowerCase();

  // If the user speaks/types in Telugu/Hindi/Tamil/etc. script, force reply strictly in THAT language.
  const replyLang = detectScriptLanguage(input, langCode || 'en');
  const R = VOICE_REPLIES[replyLang] || VOICE_REPLIES.en;
  const soilNames = VOICE_SOIL_NAMES[replyLang] || VOICE_SOIL_NAMES.en;
  const seasonNames = VOICE_SEASON_LABELS[replyLang] || VOICE_SEASON_LABELS.en;

  // ── 1. Voice Navigation & App Control Commands ──
  const locMatch = input.match(/(?:set|change|update|my)\s+(?:the\s+)?location\s+(?:to|as)\s+([a-zA-Z\s,]+?)(?:\.|$)/i);
  if (locMatch?.[1]) {
    const place = locMatch[1].trim();
    return {
      reply: R.setLocation(place),
      replyLang,
      action: { type: 'set_location', value: place },
    };
  }

  // Handle direct "location is X" or "I am in X" / "from X" phrases in English
  const directLocMatch = input.match(/^(?:i(?:'m| am)\s+(?:in|from)|location\s+is|district\s+is|my\s+district\s+is|city\s+is)\s+(.+?)(?:\.|$)/i);
  if (directLocMatch?.[1]) {
    const place = directLocMatch[1].trim();
    return {
      reply: R.setLocation(place),
      replyLang,
      action: { type: 'set_location', value: place },
    };
  }

  if (hasAny(q, INTENT_KEYWORDS.gps)) {
    return { reply: R.useGps(), replyLang, action: { type: 'use_gps' } };
  }

  // Soil selection command (only when explicit selection word OR clear soil type phrase)
  if (q.includes('select') || q.includes('set') || q.includes('choose') || q.includes('ఎంచుకో') || q.includes('चुन') || q.includes('தேர்வு')) {
    for (const s of SOIL_KEYWORDS) {
      if (hasAny(q, s.words)) {
        return {
          reply: R.setSoil(soilNames[s.key]),
          replyLang,
          action: { type: 'set_soil', value: s.key },
        };
      }
    }
  }

  if (q.includes('drainage')) {
    if (q.includes('well')) return { reply: R.setDrainage('Well-drained'), replyLang, action: { type: 'set_drainage', value: 'Well-drained' } };
    if (q.includes('poor') || q.includes('waterlog')) return { reply: R.setDrainage('Poor / Waterlogs'), replyLang, action: { type: 'set_drainage', value: 'Poor / Waterlogs' } };
    if (q.includes('moderate')) return { reply: R.setDrainage('Moderate'), replyLang, action: { type: 'set_drainage', value: 'Moderate' } };
    if (q.includes('fast') || q.includes('dry')) return { reply: R.setDrainage('Fast / Dry'), replyLang, action: { type: 'set_drainage', value: 'Fast / Dry' } };
  }

  if (hasAny(q, INTENT_KEYWORDS.analyze)) {
    if (!form?.locationQuery?.trim()) {
      return { reply: R.analyzeNeedLocation(), replyLang, action: { type: 'navigate', target: 'section-location' } };
    }
    return { reply: R.analyzeStart(form.locationQuery), replyLang, action: { type: 'analyze' } };
  }

  if (hasAny(q, INTENT_KEYWORDS.navNutrients)) {
    return { reply: R.navNutrients(), replyLang, action: { type: 'navigate', target: 'section-molecules' } };
  }
  if (hasAny(q, INTENT_KEYWORDS.navReport)) {
    return { reply: R.navReport(), replyLang, action: { type: 'navigate', target: 'section-report' } };
  }
  if (hasAny(q, INTENT_KEYWORDS.navHome)) {
    return { reply: R.navHome(), replyLang, action: { type: 'navigate', target: 'section-plant' } };
  }
  if (hasAny(q, INTENT_KEYWORDS.navLogin)) {
    return { reply: R.navLogin(), replyLang, action: { type: 'navigate', target: 'section-auth' } };
  }

  // ── 2. Context-Aware Farm Q&A Using Real Live Data (100% Native Reply) ──
  const seasonKey = result?.season || form?.season || 'Rabi';
  const seasonLabel = seasonNames[seasonKey] || seasonKey;
  const soilKey = form?.soilType || 'alluvial';
  const soilLabel = soilNames[soilKey] || result?.soil?.soil_label || soilNames.alluvial;
  const drainage = form?.soilPhysics?.waterDrainage || 'Moderate';

  if (!result) {
    const seasonCrops = VOICE_SEASON_CROPS[replyLang]?.[seasonKey] || VOICE_SEASON_CROPS.en.Rabi;
    if (hasAny(q, INTENT_KEYWORDS.greeting) || q === 'hi') {
      return { reply: R.greeting(), replyLang };
    }
    if (hasAny(q, INTENT_KEYWORDS.weather)) {
      return { reply: R.needLocationWeather(), replyLang };
    }
    if (hasAny(q, INTENT_KEYWORDS.fertilizer)) {
      return { reply: R.generalFertilizer({ soil: soilLabel }), replyLang };
    }
    if (hasAny(q, INTENT_KEYWORDS.pest)) {
      return { reply: R.generalPest(), replyLang };
    }
    if (hasAny(q, INTENT_KEYWORDS.cropPlant)) {
      return { reply: R.generalCrop({ soil: soilLabel, season: seasonLabel, crops: seasonCrops }), replyLang };
    }
    if (hasAny(q, INTENT_KEYWORDS.soil) || hasAny(q, INTENT_KEYWORDS.drainage)) {
      return { reply: R.generalSoil({ soil: soilLabel }), replyLang };
    }
    return { reply: R.helpGeneral({ season: seasonLabel, crops: seasonCrops }), replyLang };
  }

  const cropName = cleanSpokenCrop(getLocalizedCropName(result.top_crop.crop_id, replyLang));
  const altName = result.alternatives?.[0]
    ? cleanSpokenCrop(getLocalizedCropName(result.alternatives[0].crop_id, replyLang))
    : '';
  const yr = result.top_crop.yield_range;
  const w = result.weather;
  const s = result.soil;
  const place = result.location?.display_name || result.location?.state || '';

  if (hasAny(q, INTENT_KEYWORDS.weather)) {
    return {
      reply: R.weather({
        place,
        temp: w.temperature_c,
        hum: w.humidity_pct,
        rain: w.rainfall_mm_7d,
        wind: w.wind_kmh,
      }),
      replyLang,
    };
  }

  if (hasAny(q, INTENT_KEYWORDS.fertilizer)) {
    return {
      reply: R.fertilizer({ crop: cropName, soil: soilLabel, n: s.N, p: s.P, k: s.K, ph: s.ph }),
      replyLang,
    };
  }

  if (hasAny(q, INTENT_KEYWORDS.pest)) {
    return { reply: R.pest({ crop: cropName }), replyLang };
  }

  if (hasAny(q, INTENT_KEYWORDS.drainage)) {
    return { reply: R.drainage({ soil: soilLabel, drain: drainage, crop: cropName }), replyLang };
  }

  if (hasAny(q, INTENT_KEYWORDS.soil)) {
    return {
      reply: R.soil({ soil: soilLabel, n: s.N, p: s.P, k: s.K, ph: s.ph, est: s.is_estimated }),
      replyLang,
    };
  }

  return {
    reply: R.bestCrop({
      place,
      season: seasonLabel,
      soil: soilLabel,
      crop: cropName,
      minA: yr.per_acre_min_t,
      maxA: yr.per_acre_max_t,
      minT: yr.total_min_t,
      maxT: yr.total_max_t,
      alt: altName,
    }),
    replyLang,
  };
}
