import React, { useMemo, useState } from 'react';
import {
  Thermometer,
  Droplets,
  CloudRain,
  Wind,
  MapPin,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  CheckCircle2,
  FlaskConical,
  Bug,
  Leaf,
  ShieldCheck,
  AlertCircle,
  Volume2,
  Square,
  RotateCcw,
} from 'lucide-react';
import { getLocalizedCropName } from '../../i18n/cropNames';
import { VOICE_REPLIES, VOICE_SEASON_LABELS, VOICE_SOIL_NAMES } from '../../i18n/voiceCopy';
import { useSpeechReadout } from '../../hooks/useSpeechReadout';

function dedupeLocation(label) {
  if (!label) return 'India';
  const seen = new Set();
  return label
    .split(',')
    .map((p) => p.trim())
    .filter((p) => {
      const k = p.toLowerCase();
      if (!p || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .join(', ');
}

function CompactSevenDayChart({ days }) {
  if (!days || days.length === 0) return null;
  const maxT = Math.max(...days.map((d) => d.temp_max_c), 34);
  const minT = Math.min(...days.map((d) => d.temp_min_c), 16);
  const maxR = Math.max(...days.map((d) => d.rain_mm), 6);
  const spanT = Math.max(4, maxT - minT);

  const W = 540;
  const H = 128;
  const padX = 28;
  const padY = 18;
  const stepX = (W - padX * 2) / Math.max(1, days.length - 1);

  const hiPts = days
    .map((d, i) => `${padX + i * stepX},${padY + (1 - (d.temp_max_c - minT) / spanT) * (H - padY * 2 - 22)}`)
    .join(' ');
  const loPts = days
    .map((d, i) => `${padX + i * stepX},${padY + (1 - (d.temp_min_c - minT) / spanT) * (H - padY * 2 - 22)}`)
    .join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[360px] h-32">
        {days.map((d, i) => {
          const x = padX + i * stepX;
          const barH = Math.max(2, (d.rain_mm / maxR) * 28);
          return (
            <g key={d.date || i}>
              <rect x={x - 10} y={H - 22 - barH} width="20" height={barH} rx="4" fill="rgba(103, 200, 222, 0.34)" />
              <text x={x} y={H - 7} textAnchor="middle" fill="rgba(220,235,228,0.72)" fontSize="9.5">
                {new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}
              </text>
            </g>
          );
        })}
        <polyline fill="none" stroke="#98E68C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={hiPts} />
        <polyline fill="none" stroke="#8ab4cf" strokeWidth="1.4" strokeDasharray="3 3" points={loPts} />
        {days.map((d, i) => {
          const x = padX + i * stepX;
          const yHi = padY + (1 - (d.temp_max_c - minT) / spanT) * (H - padY * 2 - 22);
          return (
            <g key={`p-${i}`}>
              <circle cx={x} cy={yHi} r="2.8" fill="#98E68C" />
              <text x={x} y={yHi - 7} textAnchor="middle" fill="#eefaf0" fontSize="9.5" fontWeight="600">
                {Math.round(d.temp_max_c)}°
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function FinalReportPage({
  t,
  langCode,
  result,
  landUnit = 'acres',
  onRunAnalysis,
  onAnalyzeAnother,
}) {
  const [selectedCropId, setSelectedCropId] = useState(null);
  const [careTab, setCareTab] = useState('fertilizer');
  const { speak, stop, speaking, supported } = useSpeechReadout();
  const r = t.report;

  const top3 = useMemo(() => {
    if (!result) return [];
    return [result.top_crop, ...(result.alternatives || []).slice(0, 2)].filter(Boolean);
  }, [result]);

  if (!result || top3.length === 0) {
    return (
      <section id="section-report" className="min-h-screen w-full flex items-center justify-center px-6 py-24">
        <div className="glass-card-strong rounded-[30px] p-9 text-center max-w-lg space-y-4">
          <CloudRain className="mx-auto h-9 w-9 text-[#98E68C]" />
          <h2 className="text-2xl sm:text-3xl font-bold text-gradient-sage">{r.title}</h2>
          <p className="text-xs sm:text-sm text-mist-300/85">{r.emptyBody}</p>
          <button
            type="button"
            onClick={onRunAnalysis}
            className="mint-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{r.completeBtn}</span>
          </button>
        </div>
      </section>
    );
  }

  const { weather, location, soil, drainage_warning: drainageWarning, season } = result;
  const cleanPlace = dedupeLocation(location?.display_name || location?.state);
  const seasonLabel = season === 'Summer' ? t.seasonZaid : (t.seasons?.[season] || season);
  const activeCrop = top3.find((c) => c.crop_id === selectedCropId) || top3[0];
  const localName = getLocalizedCropName(activeCrop.crop_id, langCode);
  const isHa = landUnit === 'hectares';
  const yr = activeCrop.yield_range;
  const perMin = isHa ? (yr.per_acre_min_t * 2.471).toFixed(2) : yr.per_acre_min_t;
  const perMax = isHa ? (yr.per_acre_max_t * 2.471).toFixed(2) : yr.per_acre_max_t;
  const unitLabel = isHa ? 't / ha' : 't / ac';
  const care = activeCrop.care_plan || {
    fertilizer_stages: [],
    pest_cards: [],
    disclaimer: 'Verify exact dosage with your local Krishi Vigyan Kendra (KVK) or agronomist before spraying.',
  };

  const localizedSoil = t.soilNames?.[soil?.soil_type] || soil?.soil_label;
  const localizedIrr = result.irrigation_source ? (t.soilPage?.irrigation?.[result.irrigation_source] || result.irrigation_source) : null;
  const localizedDrain = result.soil_physics?.water_drainage ? (t.drainage?.drainOpts?.[result.soil_physics.water_drainage] || result.soil_physics.water_drainage) : null;
  const fitTags = [localizedSoil, `${r.seasonTag}: ${seasonLabel}`, localizedIrr, localizedDrain].filter(Boolean);

  function handleVoice() {
    if (speaking) {
      stop();
      return;
    }
    const R = VOICE_REPLIES[langCode] || VOICE_REPLIES.en;
    const soilNames = VOICE_SOIL_NAMES[langCode] || VOICE_SOIL_NAMES.en;
    const seasonNames = VOICE_SEASON_LABELS[langCode] || VOICE_SEASON_LABELS.en;
    const altName = top3[1] ? getLocalizedCropName(top3[1].crop_id, langCode).split('/')[0].trim() : '';
    const spokenCrop = localName.split('/')[0].trim();
    const cropSentence = R.bestCrop({
      place: cleanPlace,
      season: seasonNames[season] || seasonLabel,
      soil: soilNames[soil?.soil_type] || localizedSoil,
      crop: spokenCrop,
      minA: yr.per_acre_min_t,
      maxA: yr.per_acre_max_t,
      minT: yr.total_min_t,
      maxT: yr.total_max_t,
      alt: altName,
    });
    const weatherSentence = R.weather({
      place: cleanPlace,
      temp: weather.temperature_c,
      hum: weather.humidity_pct,
      rain: weather.rainfall_mm_7d,
      wind: weather.wind_kmh,
    });
    speak(`${cropSentence} ${weatherSentence}`, langCode);
  }

  return (
    <section
      id="section-report"
      className="relative min-h-screen w-full max-w-[1260px] mx-auto px-4 sm:px-8 py-24 flex flex-col justify-center space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#98E68C]">
            {r.step}
          </span>
          <h2 className="mt-1 text-2xl sm:text-4xl font-bold tracking-tight text-gradient-sage">
            {r.title}
          </h2>
        </div>

        <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs text-white">
          <MapPin className="h-3.5 w-3.5 text-[#98E68C]" />
          {cleanPlace}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          {[
            { icon: Thermometer, label: r.temp, value: `${weather.temperature_c}°C`, sub: `${r.feels} ${weather.feels_like_c ?? weather.temperature_c}° · ${weather.temp_min_c ?? '—'}°/${weather.temp_max_c ?? '—'}°` },
            { icon: Droplets, label: r.humidity, value: `${weather.humidity_pct}%`, sub: weather.condition },
            { icon: CloudRain, label: r.rain7d, value: `${weather.rainfall_mm_7d} mm`, sub: weather.is_live ? r.liveOpenMeteo : r.regionalEst },
            { icon: Wind, label: r.wind, value: `${weather.wind_kmh} km/h`, sub: `UV ${weather.uv_index ?? 7} · ${weather.sunshine_hrs ?? 7.2}h ${r.sun}` },
          ].map((m) => (
            <div key={m.label} className="glass-card rounded-2xl p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-mist-300">
                <m.icon className="h-3.5 w-3.5 text-[#98E68C]" />
                <span>{m.label}</span>
              </div>
              <p className="text-xl font-bold text-white tabular-nums">{m.value}</p>
              <p className="text-[10px] text-mist-400 truncate">{m.sub}</p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 glass-card-strong rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mist-200">
              {r.trend}
            </h3>
            <div className="flex items-center gap-3 text-[10px] text-mist-300">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#98E68C]" /> {r.maxC}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#8ab4cf]" /> {r.minC}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-[#67c8de]/60" /> {r.rain}</span>
            </div>
          </div>
          <CompactSevenDayChart days={weather.forecast_7d} />
        </div>
      </div>

      {drainageWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-100">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
          <span>{drainageWarning}</span>
        </div>
      )}

      <div className="glass-card-strong rounded-[28px] p-5 sm:p-6 space-y-4 border border-[#98E68C]/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-black/45 p-1 border border-white/10">
            {top3.map((c, idx) => {
              const active = c.crop_id === activeCrop.crop_id;
              return (
                <button
                  key={c.crop_id}
                  type="button"
                  onClick={() => setSelectedCropId(c.crop_id)}
                  className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-[#98E68C] to-[#47CF92] text-[#0c1b12]'
                      : 'text-mist-300 hover:text-white'
                  }`}
                >
                  #{idx + 1} · {getLocalizedCropName(c.crop_id, langCode)} ({c.confidence_pct}%)
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-mist-300">{r.waterNeed}: <strong className="text-white">{activeCrop.water_need}</strong></span>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h3 className="text-3xl sm:text-4xl font-bold text-gradient-sage">
              {localName}
              {langCode !== 'en' && localName !== activeCrop.crop_name && (
                <span className="ml-2.5 text-lg font-medium text-mist-300">({activeCrop.crop_name})</span>
              )}
            </h3>
            <p className="text-xs sm:text-sm text-mist-100/90 leading-relaxed">
              <strong className="text-white">{r.fitsFarm}:</strong> {activeCrop.summary}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {fitTags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/45 px-2.5 py-1 text-[10px] text-[#dff8e3]">
                  <CheckCircle2 className="h-3 w-3 text-[#98E68C]" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-black/50 px-4 py-3 text-left sm:text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wider text-mist-400 flex items-center sm:justify-end gap-1">
              <TrendingUp className="h-3 w-3 text-[#98E68C]" /> {r.expectedYield}
            </p>
            <p className="text-2xl font-bold text-white tabular-nums">
              {perMin} – {perMax} <span className="text-xs font-normal text-mist-300">{unitLabel}</span>
            </p>
            <p className="text-[11px] text-[#98E68C]">
              {r.total}: {yr.total_min_t}–{yr.total_max_t} {t.tonnes} ({yr.land_acres} ac)
            </p>
          </div>
        </div>
      </div>

      <div className="glass-card-strong rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-full bg-black/50 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setCareTab('fertilizer')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                careTab === 'fertilizer' ? 'bg-white text-[#111412]' : 'text-mist-300 hover:text-white'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {r.fertTab}
            </button>
            <button
              type="button"
              onClick={() => setCareTab('pest')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                careTab === 'pest' ? 'bg-white text-[#111412]' : 'text-mist-300 hover:text-white'
              }`}
            >
              <Bug className="h-3.5 w-3.5" />
              {r.pestTab}
            </button>
          </div>
          <span className="text-[10px] text-mist-400">{r.tailoredFor}: {localName}</span>
        </div>

        {careTab === 'fertilizer' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {care.fertilizer_stages.map((st) => (
              <div key={st.stage} className="rounded-2xl border border-white/10 bg-black/45 p-3.5 flex flex-col justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-white">{st.stage}</span>
                    <span className="text-[9.5px] text-[#98E68C]">{st.timing}</span>
                  </div>
                  <p className="text-[11px] text-mist-200/90 leading-relaxed">{st.inputs}</p>
                </div>
                <div className="space-y-1 border-t border-white/10 pt-2">
                  <p className="text-[10px] font-semibold text-white">{r.dose}: {st.dosage}</p>
                  <p className="text-[10px] text-[#b4e6ba] flex items-start gap-1">
                    <Leaf className="h-3 w-3 shrink-0 mt-0.5" />
                    <span>{st.organic}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {care.pest_cards.map((p) => (
              <div key={p.name} className="rounded-2xl border border-white/10 bg-black/45 p-3.5 space-y-2">
                <div>
                  <h4 className="text-xs font-bold text-white">{p.name}</h4>
                  <span className="inline-block mt-1 rounded-full bg-white/8 px-2 py-0.5 text-[9.5px] text-mist-300">{p.risk}</span>
                </div>
                <div className="space-y-1 text-[11px] leading-relaxed">
                  <p className="text-[#c1f0c7]"><strong className="text-[#98E68C]">{r.organicFirst}:</strong> {p.organic}</p>
                  <p className="text-mist-200/85"><strong className="text-white">{r.ifSevere}:</strong> {p.chemical}</p>
                </div>
                <div className="border-t border-white/10 pt-2 text-[10px] text-mist-300 flex flex-col gap-0.5">
                  <span className="flex items-start gap-1"><ShieldCheck className="h-3 w-3 shrink-0 text-[#67c8de]" />{p.safety}</span>
                  <span className="text-mist-400">{r.waiting}: {p.waiting_period}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 text-[11px] text-mist-400 pt-1">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#98E68C]" />
          <span>{care.disclaimer}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        {supported && (
          <button
            type="button"
            onClick={handleVoice}
            className="mint-cta inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold"
          >
            {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
            <span>{speaking ? t.stopBtn : t.listenBtn}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onAnalyzeAnother}
          className="glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold text-white hover:border-[#98E68C]/50 transition"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#98E68C]" />
          <span>{t.newAnalysis}</span>
        </button>
      </div>
    </section>
  );
}
