import { getLocalizedCropName } from '../i18n/cropNames';

/**
 * Parses spoken commands AND farm questions against the user's LIVE app state.
 * Returns { reply, action? } where action triggers real UI updates or navigation.
 */
export function processVoiceInput(rawInput, { form, result, langCode }) {
  const input = (rawInput || '').trim();
  const q = input.toLowerCase();

  // ── 1. Voice Navigation & App Control Commands ──
  const locMatch = input.match(/(?:set|change|update|my)\s+(?:the\s+)?location\s+(?:to|as)\s+([a-zA-Z\s,]+?)(?:\.|$)/i);
  if (locMatch?.[1]) {
    const place = locMatch[1].trim();
    return {
      reply: `Got it. I updated your location to ${place} and opened the location step.`,
      action: { type: 'set_location', value: place },
    };
  }

  if (q.includes('use my gps') || q.includes('use gps') || q.includes('detect my location') || q.includes('find my location')) {
    return {
      reply: 'Checking your GPS location now. I will automatically detect your state and local language.',
      action: { type: 'use_gps' },
    };
  }

  const soilMap = [
    { key: 'red', label: 'Red Soil' },
    { key: 'black', label: 'Black Soil' },
    { key: 'sandy', label: 'Sandy Soil' },
    { key: 'alluvial', label: 'Alluvial Soil' },
  ];
  for (const s of soilMap) {
    if ((q.includes('soil') || q.includes('select') || q.includes('set')) && q.includes(s.key)) {
      return {
        reply: `Selected ${s.label}. You can adjust moisture or drainage next, or say analyze my farm.`,
        action: { type: 'set_soil', value: s.key },
      };
    }
  }

  if (q.includes('drainage')) {
    if (q.includes('well')) {
      return { reply: 'Set water drainage to Well-drained.', action: { type: 'set_drainage', value: 'Well-drained' } };
    }
    if (q.includes('poor') || q.includes('waterlog')) {
      return { reply: 'Set water drainage to Poor or Waterlogs easily.', action: { type: 'set_drainage', value: 'Poor / Waterlogs' } };
    }
    if (q.includes('moderate')) {
      return { reply: 'Set water drainage to Moderate.', action: { type: 'set_drainage', value: 'Moderate' } };
    }
    if (q.includes('fast') || q.includes('dry')) {
      return { reply: 'Set water drainage to Fast and Dry.', action: { type: 'set_drainage', value: 'Fast / Dry' } };
    }
  }

  if (q.includes('analyze my farm') || q.includes('run analysis') || q.includes('start analysis') || q.includes('get recommendation')) {
    if (!form?.locationQuery?.trim()) {
      return {
        reply: 'Please tell me your city or district first, or say use my GPS.',
        action: { type: 'navigate', target: 'section-location' },
      };
    }
    return {
      reply: `Running live weather and ML crop analysis for ${form.locationQuery} now.`,
      action: { type: 'analyze' },
    };
  }

  if (q.includes('show nutrient') || q.includes('open nutrient') || q.includes('go to nutrient') || q.includes('minerals')) {
    return {
      reply: 'Opening your deep underground nutrient mineral breakdown.',
      action: { type: 'navigate', target: 'section-molecules' },
    };
  }
  if (q.includes('crop care') || q.includes('go to care') || q.includes('show care') || q.includes('report')) {
    return {
      reply: 'Opening your unified weather, forecast, and crop care report.',
      action: { type: 'navigate', target: 'section-report' },
    };
  }
  if (q.includes('go home') || q.includes('open home')) {
    return { reply: 'Returning to the home page.', action: { type: 'navigate', target: 'section-plant' } };
  }
  if (q.includes('sign in') || q.includes('log in') || q.includes('login') || q.includes('account')) {
    return { reply: 'Opening the sign in page where you can save your plots.', action: { type: 'navigate', target: 'section-auth' } };
  }

  // ── 2. Context-Aware Farm Q&A Using REAL Live Data ──
  const seasonLabel = (result?.season || form?.season) === 'Summer' ? 'Zaid' : (result?.season || form?.season || 'Rabi');
  const soilLabel = result?.soil?.soil_label || `${form?.soilType || 'alluvial'} soil`;
  const texture = form?.soilPhysics?.soilTexture || 'Loamy';
  const drainage = form?.soilPhysics?.waterDrainage || 'Moderate';

  if (!result) {
    if (q.includes('weather') || q.includes('rain')) {
      return {
        reply: `I need your location first to check live Open-Meteo weather. Say "Set location to Pune" or "Use my GPS".`,
      };
    }
    return {
      reply: `You currently have ${soilLabel}, ${texture} texture, and ${drainage} drainage set for ${seasonLabel}. Tell me your district or say "Use my GPS", then ask me to analyze your farm.`,
    };
  }

  const cropName = getLocalizedCropName(result.top_crop.crop_id, langCode);
  const yr = result.top_crop.yield_range;
  const w = result.weather;
  const s = result.soil;
  const place = result.location?.display_name || result.location?.state || 'your location';

  if (q.includes('weather') || q.includes('rain') || q.includes('temp') || q.includes('forecast') || q.includes('7-day') || q.includes('wind')) {
    return {
      reply: `Right now in ${place}, it is ${w.temperature_c} degrees Celsius with ${w.humidity_pct} percent humidity and ${w.condition.toLowerCase()}. Over the next 7 days, expect about ${w.rainfall_mm_7d} millimeters of rain and winds near ${w.wind_kmh} kilometers per hour.`,
    };
  }

  if (q.includes('fertilizer') || q.includes('schedule') || q.includes('urea') || q.includes('dap') || q.includes('npk') || q.includes('nutrient')) {
    const firstStage = result.top_crop.care_plan?.fertilizer_stages?.[0];
    const stageTip = firstStage ? ` Start at sowing with ${firstStage.dosage}.` : '';
    return {
      reply: `For ${cropName} on ${soilLabel} with N ${s.N}, P ${s.P}, K ${s.K}, and pH ${s.ph}.${stageTip} Split your nitrogen across vegetative and flowering stages and verify exact doses with your local KVK.`,
    };
  }

  if (q.includes('pest') || q.includes('disease') || q.includes('spray') || q.includes('protect') || q.includes('bug')) {
    const firstPest = result.top_crop.care_plan?.pest_cards?.[0];
    return {
      reply: `To protect ${cropName}, start organic with yellow sticky traps and neem oil spray at 3 milliliters per liter. ${firstPest ? `Watch out for ${firstPest.name}.` : ''} Always verify chemical sprays with your local KVK before applying.`,
    };
  }

  if (q.includes('drain') || q.includes('texture') || q.includes('water') || q.includes('moisture')) {
    const warn = result.drainage_warning ? ` ${result.drainage_warning}` : '';
    return {
      reply: `Your plot uses ${texture} soil with ${drainage} drainage and ${form?.soilPhysics?.moistureFeel || 'soft ball'} feel.${warn} ${cropName} fits well with ${result.top_crop.water_need} water need.`,
    };
  }

  if (q.includes('soil') || q.includes('ph') || q.includes('nitrogen') || q.includes('phosphorus') || q.includes('potassium')) {
    return {
      reply: `Your ${soilLabel} profile shows Nitrogen ${s.N}, Phosphorus ${s.P}, Potassium ${s.K} kilograms per hectare, and soil pH ${s.ph}. Values are ${s.is_estimated ? 'estimated regional defaults' : 'from your soil test'}.`,
    };
  }

  // Default: Best crop recommendation
  const altName = result.alternatives?.[0] ? getLocalizedCropName(result.alternatives[0].crop_id, langCode) : null;
  const altText = altName ? ` Your top alternative is ${altName}.` : '';
  return {
    reply: `For ${place} in ${seasonLabel} with ${soilLabel} and ${drainage} drainage, ${cropName} is your strongest match. Expected yield is ${yr.per_acre_min_t} to ${yr.per_acre_max_t} tonnes per acre, totaling ${yr.total_min_t} to ${yr.total_max_t} tonnes.${altText}`,
  };
}
