import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, LocateFixed, Loader2, Ruler, Globe, ArrowDown, CalendarDays } from 'lucide-react';
import { searchLocations } from '../../services/api';
import { useGeolocation } from '../../hooks/useGeolocation';
import LanguageSwitcher from '../LanguageSwitcher';

export function detectIndianSeasonDisplay(seasonId, t) {
  if (seasonId === 'Summer') return t?.seasonZaid || 'Zaid';
  return t?.seasons?.[seasonId] || seasonId || 'Rabi';
}

/**
 * Page 3 — LOCATION:
 * Automatically switches the ENTIRE site to the detected state's local language
 * on GPS lookup, suggestion click, OR pressing Enter/blurring a typed Indian city/state!
 */
export default function LocationPage({
  t,
  lang,
  langAuto,
  onLangChange,
  form,
  setForm,
  detectedInfo,
  onLocationResolved,
  onNext,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const { locate, loading: gpsLoading, error: gpsError } = useGeolocation();
  const l = t.location;

  useEffect(() => {
    const q = form.locationQuery?.trim();
    if (!q || q.length < 2 || form.selectedFromList) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchLocations(q);
        setSuggestions(res);
      } catch {
        setSuggestions([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [form.locationQuery, form.selectedFromList]);

  async function resolveTypedLocation() {
    const q = form.locationQuery?.trim();
    if (!q || q.length < 2 || form.selectedFromList) return;
    try {
      const res = await searchLocations(q);
      if (res?.[0]) pickSuggestion(res[0]);
    } catch {
      // ignore lookup error
    }
  }

  async function handleGps() {
    try {
      const data = await locate();
      const loc = data.location;
      setForm((prev) => ({
        ...prev,
        locationQuery: loc.display_name,
        state: loc.state,
        latitude: loc.latitude,
        longitude: loc.longitude,
        soilType: prev.soilTouched ? prev.soilType : loc.suggested_soil || prev.soilType,
        selectedFromList: true,
      }));
      setShowSuggest(false);
      onLocationResolved?.(loc);
    } catch {
      // displayed via gpsError
    }
  }

  function pickSuggestion(item) {
    setForm((prev) => ({
      ...prev,
      locationQuery: item.display_name,
      state: item.state,
      latitude: item.latitude,
      longitude: item.longitude,
      soilType: prev.soilTouched ? prev.soilType : item.suggested_soil || prev.soilType,
      selectedFromList: true,
    }));
    setSuggestions([]);
    setShowSuggest(false);
    onLocationResolved?.(item);
  }

  return (
    <section
      id="section-location"
      className="relative min-h-screen w-full flex items-center px-6 sm:px-12 lg:px-16 py-24"
    >
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="w-full max-w-md glass-card-strong rounded-[30px] p-6 sm:p-7 space-y-5"
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#98E68C]">
            {l.step}
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-gradient-sage">
            {l.title}
          </h2>
          <p className="mt-1 text-xs text-mist-300/80">{l.sub}</p>
        </div>

        {/* Read-only auto-detected season badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#98E68C]/30 bg-[#47CF92]/12 px-3 py-1.5 text-[11px] text-[#d5f7da]">
          <CalendarDays className="h-3.5 w-3.5 text-[#98E68C]" />
          <span>
            {l.autoSeason}:{' '}
            <strong className="font-semibold text-white">
              {detectIndianSeasonDisplay(form.season, t)}
            </strong>
          </span>
        </div>

        {/* District/City Search + GPS */}
        <div className="space-y-2 relative">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-medium uppercase tracking-wider text-mist-300">
              {l.districtLabel}
            </label>
            <button
              type="button"
              onClick={handleGps}
              disabled={gpsLoading}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-forest-100 hover:border-[#98E68C]/50 transition disabled:opacity-60"
            >
              {gpsLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <LocateFixed className="h-3 w-3 text-[#98E68C]" />
              )}
              <span>{gpsLoading ? t.locating : t.useGps}</span>
            </button>
          </div>

          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98E68C]" />
            <input
              type="text"
              value={form.locationQuery}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => {
                setTimeout(() => {
                  setShowSuggest(false);
                  resolveTypedLocation();
                }, 180);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  resolveTypedLocation();
                }
              }}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  locationQuery: e.target.value,
                  selectedFromList: false,
                  latitude: null,
                  longitude: null,
                }))
              }
              placeholder={t.locationPlaceholder}
              className="glass-input w-full rounded-xl py-3 pl-10 pr-3.5 text-sm placeholder:text-mist-400/60"
            />

            {showSuggest && suggestions.length > 0 && (
              <div className="glass-card-strong absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl p-1 max-h-52 overflow-y-auto">
                {suggestions.map((item, idx) => (
                  <button
                    key={`${item.display_name}-${idx}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pickSuggestion(item);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs text-mist-100 hover:bg-[#47CF92]/20 transition"
                  >
                    <span className="font-medium truncate">{item.display_name}</span>
                    <span className="text-[10px] text-[#98E68C]/90 ml-2 shrink-0">
                      {item.detected_language_name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {(detectedInfo || gpsError) && (
            <div className="text-[11px] flex flex-wrap gap-2 items-center">
              {detectedInfo && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#47CF92]/18 border border-[#98E68C]/25 px-2.5 py-0.5 text-[#dff8e3]">
                  <Globe className="h-3 w-3 text-[#98E68C]" />
                  {detectedInfo.detected_language_name} · {detectedInfo.state}
                </span>
              )}
              {gpsError && <span className="text-mist-300">{gpsError}</span>}
            </div>
          )}
        </div>

        {/* Language override */}
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5">
          <span className="text-xs text-mist-200 font-medium">{l.uiLang}</span>
          <LanguageSwitcher value={lang} autoDetected={langAuto} onChange={onLangChange} />
        </div>

        {/* Farm Size */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-300">
            <Ruler className="h-3.5 w-3.5 text-[#98E68C]" />
            {l.farmSize}
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0.1"
              max="5000"
              step="0.1"
              value={form.landAcres}
              onChange={(e) => setForm((prev) => ({ ...prev, landAcres: e.target.value }))}
              className="glass-input flex-1 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            />
            <div className="flex rounded-xl border border-white/10 bg-black/50 p-0.5">
              {[
                { id: 'acres', label: l.acres },
                { id: 'hectares', label: l.hectares },
              ].map((unit) => (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, landUnit: unit.id }))}
                  className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                    form.landUnit === unit.id
                      ? 'bg-[#47CF92]/35 text-white'
                      : 'text-mist-300 hover:text-white'
                  }`}
                >
                  {unit.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="mint-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
        >
          <span>{l.next}</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    </section>
  );
}
