import React, { useEffect, useState } from 'react';
import { Sprout, Mic } from 'lucide-react';
import PlantParallaxStage from './components/PlantParallaxStage';
import IntroLoader from './components/IntroLoader';
import LanguageSwitcher from './components/LanguageSwitcher';
import VoiceModeDrawer from './components/VoiceModeDrawer';
import HeroSection from './components/sections/HeroSection';
import AuthPage from './components/sections/AuthPage';
import LocationPage from './components/sections/LocationPage';
import SoilPage from './components/sections/SoilPage';
import SoilPhysicsPage from './components/sections/SoilPhysicsPage';
import SoilHorizonReveal from './components/sections/SoilHorizonReveal';
import FinalReportPage from './components/sections/FinalReportPage';
import { useT } from './i18n/translations';
import { getRecommendation, reverseLocate } from './services/api';

function autoDetectCurrentSeason() {
  const m = new Date().getMonth() + 1;
  if (m >= 6 && m <= 10) return 'Kharif';
  if (m === 4 || m === 5) return 'Summer';
  return 'Rabi';
}

const INITIAL_FORM = {
  locationQuery: '',
  state: '',
  latitude: null,
  longitude: null,
  soilType: 'alluvial',
  soilTouched: false,
  season: autoDetectCurrentSeason(),
  landAcres: '2.5',
  landUnit: 'acres',
  irrigationSource: '',
  previousCrop: '',
  cropGoal: '',
  nutrients: { N: '', P: '', K: '', ph: '' },
  soilSourceLabel: '',
  selectedFromList: false,
  soilPhysics: {
    soilTexture: 'Loamy',
    waterDrainage: 'Moderate',
    moistureFeel: 'Soft ball',
  },
};

const ALL_PAGES = [
  { id: 'section-plant', label: 'HOME' },
  { id: 'section-auth', label: 'LOGIN' },
  { id: 'section-location', label: 'LOCATION' },
  { id: 'section-soil', label: 'SOIL' },
  { id: 'section-drainage', label: 'DRAINAGE' },
  { id: 'section-molecules', label: 'NUTRIENTS' },
  { id: 'section-report', label: 'REPORT' },
];

const PLOTS_KEY = 'agrisense_saved_plots_v1';
const USER_KEY = 'agrisense_active_user_v1';

export default function App() {
  const [lang, setLang] = useState('en');
  const [langAuto, setLangAuto] = useState(false);
  const [manualLangChosen, setManualLangChosen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [detectedInfo, setDetectedInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [savedPlots, setSavedPlots] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PLOTS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [introProgress, setIntroProgress] = useState(0);
  const [showLoader, setShowLoader] = useState(true);
  const [activeStage, setActiveStage] = useState(0);

  const t = useT(lang);

  useEffect(() => {
    let start = null;
    const duration = 620;
    let raf;
    function step(ts) {
      if (!start) start = ts;
      const p = Math.min(1, (ts - start) / duration);
      setIntroProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setTimeout(() => setShowLoader(false), 140);
      }
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const ids = ALL_PAGES.map((d) => d.id);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = ids.indexOf(entry.target.id);
            if (idx >= 0) setActiveStage(idx);
          }
        });
      },
      { threshold: 0.35 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  function scrollToId(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Silently auto-detect state language on startup ONLY if GPS permission was already granted
  useEffect(() => {
    if (!navigator.permissions || !navigator.geolocation) return;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (perm.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(async (pos) => {
          try {
            const data = await reverseLocate(pos.coords.latitude, pos.coords.longitude);
            const loc = data?.location;
            if (!loc) return;
            setForm((prev) =>
              prev.locationQuery
                ? prev
                : {
                    ...prev,
                    locationQuery: loc.display_name,
                    state: loc.state,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                    soilType: prev.soilTouched ? prev.soilType : loc.suggested_soil || prev.soilType,
                    selectedFromList: true,
                  }
            );
            setDetectedInfo(loc);
            if (loc.detected_language) {
              setLang(loc.detected_language);
              setLangAuto(true);
            }
          } catch {
            // silently keep default
          }
        });
      })
      .catch(() => {});
  }, []);

  function handleLocationResolved(loc, forceAuto = true) {
    setDetectedInfo(loc);
    if (loc?.detected_language && (forceAuto || !manualLangChosen)) {
      setLang(loc.detected_language);
      setLangAuto(true);
      if (forceAuto) setManualLangChosen(false);
    }
  }

  function handleAuthChange(nextUser) {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
      if (nextUser.preferredLang) setLang(nextUser.preferredLang);
      if (nextUser.defaultRegion && !form.locationQuery) {
        setForm((prev) => ({ ...prev, locationQuery: nextUser.defaultRegion }));
      }
      scrollToId('section-location');
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }

  function handleSaveCurrentPlot() {
    if (!result) return;
    const yr = result.top_crop.yield_range;
    const entry = {
      id: Date.now().toString(),
      crop: result.top_crop.crop_name,
      location: result.location.display_name,
      season: result.season === 'Summer' ? 'Zaid' : result.season,
      soil: result.soil.soil_label,
      yieldRange: `${yr.per_acre_min_t}–${yr.per_acre_max_t} t/ac`,
      savedAt: new Date().toLocaleDateString('en-IN'),
    };
    const next = [entry, ...savedPlots];
    setSavedPlots(next);
    localStorage.setItem(PLOTS_KEY, JSON.stringify(next));
  }

  function handleDeletePlot(id) {
    const next = savedPlots.filter((p) => p.id !== id);
    setSavedPlots(next);
    localStorage.setItem(PLOTS_KEY, JSON.stringify(next));
  }

  async function runAnalysis(overrideForm = null, opts = {}) {
    const { scrollToResults = true } = opts;
    const activeForm = overrideForm || form;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        location_query: (activeForm.locationQuery || '').trim(),
        state: activeForm.state || undefined,
        latitude: activeForm.latitude ?? undefined,
        longitude: activeForm.longitude ?? undefined,
        soil_type: activeForm.soilType,
        season: activeForm.season,
        land_acres: parseFloat(activeForm.landAcres) || 2.0,
        land_unit: activeForm.landUnit,
        irrigation_source: activeForm.irrigationSource || undefined,
        previous_crop: (activeForm.previousCrop || '').trim() || undefined,
        crop_goal: activeForm.cropGoal || undefined,
        soil_texture: activeForm.soilPhysics.soilTexture,
        water_drainage: activeForm.soilPhysics.waterDrainage,
        moisture_feel: activeForm.soilPhysics.moistureFeel,
        manual_n: activeForm.nutrients.N !== '' ? parseFloat(activeForm.nutrients.N) : undefined,
        manual_p: activeForm.nutrients.P !== '' ? parseFloat(activeForm.nutrients.P) : undefined,
        manual_k: activeForm.nutrients.K !== '' ? parseFloat(activeForm.nutrients.K) : undefined,
        manual_ph: activeForm.nutrients.ph !== '' ? parseFloat(activeForm.nutrients.ph) : undefined,
        soil_source_label: activeForm.soilSourceLabel || undefined,
      };
      const data = await getRecommendation(payload);
      setResult(data);
      handleLocationResolved(data.location, false);

      if (scrollToResults) {
        setTimeout(() => {
          scrollToId('section-molecules');
        }, 180);
      }
      return data;
    } catch {
      setError('Could not complete analysis. Make sure the FastAPI backend is running on port 8000.');
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVoiceAction(action) {
    if (!action) return;
    if (action.type === 'navigate' && action.target) {
      scrollToId(action.target);
    } else if (action.type === 'set_location' && action.value) {
      setForm((prev) => ({
        ...prev,
        locationQuery: action.value,
        selectedFromList: false,
        latitude: null,
        longitude: null,
      }));
      scrollToId('section-location');
    } else if (action.type === 'set_soil' && action.value) {
      setForm((prev) => ({ ...prev, soilType: action.value, soilTouched: true }));
      scrollToId('section-soil');
    } else if (action.type === 'set_drainage' && action.value) {
      setForm((prev) => ({
        ...prev,
        soilPhysics: { ...prev.soilPhysics, waterDrainage: action.value },
      }));
      scrollToId('section-drainage');
    } else if (action.type === 'analyze') {
      await runAnalysis();
    } else if (action.type === 'use_gps' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          const data = await reverseLocate(pos.coords.latitude, pos.coords.longitude);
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
          handleLocationResolved(loc);
          scrollToId('section-location');
        } catch {
          // silently ignore GPS fallback errors
        }
      });
    }
  }

  return (
    <div className="relative min-h-screen bg-[#F4F7F5] text-mist-100">
      <PlantParallaxStage />

      <IntroLoader
        visible={showLoader}
        progress={introProgress}
        label={t.loader}
        onSkip={() => {
          setIntroProgress(1);
          setShowLoader(false);
        }}
      />

      {/* Persistent Frosted White Pill Navbar */}
      <header className="fixed top-3.5 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none flex justify-center">
        <div
          className="pointer-events-auto w-full max-w-[1320px] rounded-full px-3.5 sm:px-5 py-1.5 flex items-center justify-between gap-2 bg-[rgba(255,255,255,0.85)] border border-[rgba(17,20,18,0.08)] shadow-[0_8px_32px_rgba(17,20,18,0.12)]"
          style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
        >
          <button
            type="button"
            onClick={() => scrollToId('section-plant')}
            className="flex items-center gap-1.5 shrink-0 pl-1"
          >
            <Sprout className="h-4 w-4 text-[#288f61]" />
            <span className="font-serif-display text-sm sm:text-base font-bold tracking-[0.02em] text-[#111412]">
              AGRISENSE
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-4 shrink-0">
            {ALL_PAGES.map((link, idx) => {
              const active = activeStage === idx;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToId(link.id)}
                  className={`text-[9.5px] font-semibold uppercase tracking-[0.15em] whitespace-nowrap transition ${
                    active
                      ? 'text-[#0A0D0B] underline decoration-[#47CF92] decoration-2 underline-offset-4'
                      : 'text-[#1F2622] hover:text-[#0A0D0B]'
                  }`}
                >
                  {t.nav[link.label] || link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setVoiceOpen((v) => !v)}
              title={t.nav.voiceMode}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-semibold whitespace-nowrap border transition ${
                voiceOpen
                  ? 'bg-[#111412] border-[#111412] text-[#98E68C]'
                  : 'bg-white/90 border-black/10 text-[#111412] hover:border-[#288f61]/55'
              }`}
            >
              <Mic className="h-3.5 w-3.5 text-[#288f61]" />
              <span className="hidden sm:inline">{t.nav.voiceMode}</span>
            </button>

            <LanguageSwitcher
              value={lang}
              autoDetected={langAuto}
              tone="light"
              onChange={(code) => {
                setLang(code);
                setLangAuto(false);
                setManualLangChosen(true);
              }}
            />

            <button
              type="button"
              onClick={() => scrollToId('section-location')}
              className="hidden sm:inline-flex items-center rounded-full px-3.5 py-1.5 text-[10px] font-semibold whitespace-nowrap text-white transition hover:brightness-105"
              style={{
                background: 'linear-gradient(90deg, #98E68C 0%, #47CF92 100%)',
                boxShadow: '0 4px 14px rgba(71, 207, 146, 0.28)',
              }}
            >
              {t.nav.startAnalysis}
            </button>
          </div>
        </div>
      </header>

      {/* Right-side 7-dot progress indicator */}
      <nav
        aria-label="7-page progress"
        className="hidden md:flex fixed right-4 top-1/2 -translate-y-1/2 z-30 flex-col gap-3"
      >
        {ALL_PAGES.map((dot, idx) => {
          const active = activeStage === idx;
          const onLight = activeStage <= 1;
          return (
            <button
              key={dot.id}
              type="button"
              onClick={() => scrollToId(dot.id)}
              title={dot.label}
              className="group flex items-center justify-end gap-2"
            >
              <span
                className={`text-[8.5px] font-semibold tracking-[0.16em] transition ${
                  active
                    ? onLight
                      ? 'opacity-100 text-[#111412]'
                      : 'opacity-100 text-[#98E68C]'
                    : onLight
                    ? 'opacity-0 group-hover:opacity-80 text-[#444A46]'
                    : 'opacity-0 group-hover:opacity-85 text-mist-300'
                }`}
              >
                {t.nav[dot.label] || dot.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  active
                    ? onLight
                      ? 'h-4 w-1.5 bg-[#111412]'
                      : 'h-4 w-1.5 bg-[#47CF92]'
                    : onLight
                    ? 'h-1.5 w-1.5 bg-[#111412]/25 group-hover:bg-[#111412]/70'
                    : 'h-1.5 w-1.5 bg-white/30 group-hover:bg-[#98E68C]'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Modern Bottom-Right Floating Voice Mode Sheet */}
      <VoiceModeDrawer
        t={t}
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        langCode={lang}
        onLangChange={(code) => {
          setLang(code);
          setLangAuto(false);
          setManualLangChosen(true);
        }}
        result={result}
        form={form}
        setForm={setForm}
        onLocationResolved={handleLocationResolved}
        onAnalyzeForVoice={runAnalysis}
        onVoiceAction={handleVoiceAction}
      />

      {/* Exact 7-Page Flow */}
      <main className="relative z-10">
        <HeroSection
          t={t}
          onStart={() => scrollToId('section-auth')}
          onScrollDown={() => scrollToId('section-auth')}
        />

        <AuthPage
          t={t}
          user={user}
          onAuthChange={handleAuthChange}
          savedPlots={savedPlots}
          onSaveCurrentPlot={handleSaveCurrentPlot}
          onDeletePlot={handleDeletePlot}
          hasResult={Boolean(result)}
          onContinueGuest={() => scrollToId('section-location')}
        />

        <LocationPage
          t={t}
          lang={lang}
          langAuto={langAuto}
          onLangChange={(code) => {
            setLang(code);
            setLangAuto(false);
            setManualLangChosen(true);
          }}
          form={form}
          setForm={setForm}
          detectedInfo={detectedInfo}
          onLocationResolved={handleLocationResolved}
          onNext={() => scrollToId('section-soil')}
        />

        <SoilPage
          t={t}
          form={form}
          setForm={setForm}
          onNext={() => scrollToId('section-drainage')}
        />

        <SoilPhysicsPage
          t={t}
          form={form}
          setForm={setForm}
          onAnalyze={runAnalysis}
          submitting={submitting}
          drainageWarning={result?.drainage_warning}
        />

        <SoilHorizonReveal
          t={t}
          soil={result?.soil}
          form={form}
          onViewForecast={() => scrollToId('section-report')}
        />

        <FinalReportPage
          t={t}
          langCode={lang}
          result={result}
          landUnit={form.landUnit}
          onRunAnalysis={() =>
            scrollToId(form.locationQuery.trim() ? 'section-soil' : 'section-location')
          }
          onAnalyzeAnother={() => scrollToId('section-location')}
        />
      </main>
    </div>
  );
}
