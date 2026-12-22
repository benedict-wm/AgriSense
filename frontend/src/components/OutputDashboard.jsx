import React, { useState } from 'react';
import {
  Volume2,
  Square,
  Sprout,
  FlaskConical,
  Bug,
  Droplets,
  ChevronDown,
  RotateCcw,
  Sparkles,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { getLocalizedCropName } from '../i18n/cropNames';
import { useSpeechReadout } from '../hooks/useSpeechReadout';
import WeatherPill from './WeatherPill';
import ComparisonReport from './ComparisonReport';

function YieldRangeBar({ minVal, midVal, maxVal, unit, label }) {
  const span = Math.max(0.1, maxVal * 1.18);
  const leftPct = Math.max(0, Math.min(82, (minVal / span) * 100));
  const widthPct = Math.max(12, Math.min(100 - leftPct, ((maxVal - minVal) / span) * 100));
  const midPct = Math.max(leftPct + 4, Math.min(leftPct + widthPct - 4, (midVal / span) * 100));

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-forest-200/85">
          <TrendingUp className="h-3.5 w-3.5" />
          {label}
        </p>
        <p className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          {minVal} – {maxVal}{' '}
          <span className="text-xs font-medium text-mist-300">{unit}</span>
        </p>
      </div>

      {/* Honest range visualizer */}
      <div className="relative h-3 w-full rounded-full bg-forest-950/80 border border-forest-100/12 overflow-hidden">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-forest-500/70 via-forest-300 to-mist-200/90"
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
        />
        <div
          className="absolute top-0 bottom-0 w-1 rounded-full bg-white shadow"
          style={{ left: `${midPct}%` }}
          title={`Expected median: ${midVal} ${unit}`}
        />
      </div>

      <div className="flex justify-between text-[10px] text-mist-400">
        <span>Conservative: {minVal} {unit}</span>
        <span>Median: {midVal} {unit}</span>
        <span>Strong season: {maxVal} {unit}</span>
      </div>
    </div>
  );
}

function dedupeLocationLabel(displayName) {
  if (!displayName) return '';
  const seen = new Set();
  return displayName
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

export default function OutputDashboard({ t, langCode, result, onReset, onJumpToSoil }) {
  const [reportOpen, setReportOpen] = useState(false);
  const { speak, stop, speaking, supported } = useSpeechReadout();

  if (!result) {
    return (
      <section
        id="section-forecast"
        className="min-h-screen w-full flex items-center justify-center px-6 py-24"
      >
        <div className="glass-card-strong rounded-[30px] p-8 sm:p-10 text-center max-w-lg space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-500/20 border border-forest-300/30">
            <Sprout className="h-6 w-6 text-forest-300" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gradient-sage">
            AGRISENSE Forecast
          </h2>
          <p className="text-xs sm:text-sm text-mist-200/80 leading-relaxed">
            Enter your district or use GPS on Page 2, then confirm your soil profile on Page 3 to generate your live Open-Meteo weather snapshot, recommended crop, and honest yield range.
          </p>
          <button
            type="button"
            onClick={onJumpToSoil}
            className="sage-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Complete Location &amp; Soil</span>
          </button>
        </div>
      </section>
    );
  }
  const { top_crop: top, alternatives, weather, soil, comparison, location, season } = result;
  const cleanLocation = dedupeLocationLabel(location?.display_name || location?.state);
  const localTopName = getLocalizedCropName(top.crop_id, langCode);
  const showDualName = langCode !== 'en' && localTopName !== top.crop_name;
  const yr = top.yield_range;

  const fitTags = [
    soil?.soil_label,
    t.seasons[season] || season,
    result.irrigation_source || null,
    result.crop_goal || null,
  ].filter(Boolean);

  function handleVoice() {
    if (speaking) {
      stop();
      return;
    }
    const text = `${t.topPick}: ${localTopName}. ${t.yieldRange}: ${yr.per_acre_min_t} to ${yr.per_acre_max_t} ${t.tonnes} ${t.perAcre}. ${t.totalLand}: ${yr.total_min_t} to ${yr.total_max_t} ${t.tonnes}. ${t.fertilizerTitle}: ${top.fertilizer} ${t.pestTitle}: ${top.pest}`;
    speak(text, langCode);
  }

  return (
    <section
      id="section-forecast"
      className="min-h-screen w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-24 space-y-5 scroll-mt-6"
    >
      <div className="text-center space-y-1.5 mb-4">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-forest-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AGRISENSE Forecast</span>
        </span>
        <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-gradient-sage">
          Weather &amp; Crop Recommendation
        </h2>
      </div>

      {/* Live Open-Meteo weather metrics */}
      <WeatherPill t={t} weather={weather} />

      {/* Recommended Crop Hero Card */}
      <div className="glass-card-strong rounded-[32px] p-6 sm:p-9 space-y-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-forest-400/20 border border-forest-200/30 px-3 py-1 text-[11px] font-medium text-forest-100">
              <Sparkles className="h-3.5 w-3.5 text-forest-300" />
              <span>{t.topPick}</span>
              <span className="text-forest-300/70">·</span>
              <span>{cleanLocation}</span>
            </div>

            <h3 className="text-3xl sm:text-5xl font-bold tracking-tight text-gradient-sage">
              {localTopName}
              {showDualName && (
                <span className="ml-3 text-xl sm:text-2xl font-medium text-mist-300/90">
                  ({top.crop_name})
                </span>
              )}
            </h3>

            <p className="max-w-xl text-sm text-mist-100/90 leading-relaxed">
              <strong className="text-white font-medium">{t.whyFits}:</strong> {top.summary}
            </p>

            {/* Quick "Fits your farm" tags */}
            <div className="flex flex-wrap gap-2 pt-1">
              {fitTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-forest-200/20 bg-forest-950/45 px-2.5 py-1 text-[11px] text-forest-100"
                >
                  <CheckCircle2 className="h-3 w-3 text-forest-300" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {supported && (
              <button
                type="button"
                onClick={handleVoice}
                className="sage-button inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
              >
                {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
                <span>{speaking ? t.stopBtn : t.listenBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs text-mist-100 hover:border-forest-300/45 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.newAnalysis}</span>
            </button>
          </div>
        </div>

        {/* Visual Yield Range Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-forest-200/20 bg-forest-950/55 p-5">
            <YieldRangeBar
              minVal={yr.per_acre_min_t}
              midVal={yr.per_acre_mid_t}
              maxVal={yr.per_acre_max_t}
              unit="t / ac"
              label={`${t.yieldRange} · ${t.perAcre}`}
            />
          </div>

          <div className="rounded-2xl border border-mist-200/20 bg-mist-950/45 p-5">
            <YieldRangeBar
              minVal={yr.total_min_t}
              midVal={yr.total_mid_t}
              maxVal={yr.total_max_t}
              unit={t.tonnes}
              label={`${t.totalLand} (${yr.land_acres} ac)`}
            />
          </div>
        </div>

        {/* Practical Agronomic Guidance */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-forest-100/12 bg-forest-950/45 p-4 space-y-1.5">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-200">
              <FlaskConical className="h-3.5 w-3.5" />
              {t.fertilizerTitle}
            </h4>
            <p className="text-xs leading-relaxed text-mist-200/90">{top.fertilizer}</p>
          </div>

          <div className="rounded-2xl border border-forest-100/12 bg-forest-950/45 p-4 space-y-1.5">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mist-200">
              <Bug className="h-3.5 w-3.5 text-forest-300" />
              {t.pestTitle}
            </h4>
            <p className="text-xs leading-relaxed text-mist-200/90">{top.pest}</p>
          </div>

          <div className="rounded-2xl border border-forest-100/12 bg-forest-950/45 p-4 space-y-1.5">
            <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-200">
              <Droplets className="h-3.5 w-3.5 text-mist-300" />
              {t.irrigationTitle}
            </h4>
            <p className="text-xs leading-relaxed text-mist-200/90">{top.irrigation}</p>
          </div>
        </div>
      </div>

      {/* Alternative Crops */}
      {alternatives?.length > 0 && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-forest-200/90 flex items-center gap-2">
            <Sprout className="h-3.5 w-3.5" />
            {t.alternatives}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {alternatives.map((alt) => {
              const localAlt = getLocalizedCropName(alt.crop_id, langCode);
              const altDual = langCode !== 'en' && localAlt !== alt.crop_name;
              return (
                <div
                  key={alt.crop_id}
                  className="rounded-2xl border border-forest-100/15 bg-forest-950/45 p-4 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{localAlt}</span>
                      <span className="rounded-full bg-forest-500/20 px-2 py-0.5 text-[10px] font-medium text-forest-200">
                        {alt.confidence_pct}% fit
                      </span>
                    </div>
                    {altDual && <p className="text-[11px] text-mist-400">{alt.crop_name}</p>}
                  </div>
                  <div className="text-[11px] text-mist-200/90">
                    {alt.yield_range.per_acre_min_t} – {alt.yield_range.per_acre_max_t} {t.tonnes}/ac
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expandable Full Report */}
      <div>
        <button
          type="button"
          onClick={() => setReportOpen((o) => !o)}
          className="glass-card flex w-full items-center justify-between rounded-2xl px-5 py-4 text-left text-xs font-semibold text-mist-100 hover:border-forest-300/40 transition"
        >
          <span>{reportOpen ? t.hideReport : t.fullReport}</span>
          <ChevronDown
            className={`h-4 w-4 text-forest-300 transition-transform duration-300 ${
              reportOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <ComparisonReport open={reportOpen} t={t} comparison={comparison} soil={soil} />
      </div>

      <p className="text-center text-[11px] text-mist-400/75 pt-2">
        ML trained on local CSV datasets (RandomForest Classifier acc:{' '}
        {Math.round((result.model_metrics?.crop_accuracy || 0) * 100)}% · Yield Regressor R²:{' '}
        {result.model_metrics?.yield_r2}) · Weather via Open-Meteo (zero paid APIs)
      </p>
    </section>
  );
}
