import React from 'react';
import { motion } from 'framer-motion';
import { Layers, Droplets, Hand, Sparkles, Loader2, ArrowDown, AlertTriangle } from 'lucide-react';

const TEXTURES = ['Clay', 'Loamy', 'Silty', 'Sandy', 'Rocky'];
const DRAINAGE = ['Poor / Waterlogs', 'Moderate', 'Well-drained', 'Fast / Dry'];
const MOISTURE_FEELS = ['Sticky', 'Soft ball', 'Crumbly', 'Gritty'];

/**
 * Page 5 — DRAINAGE (Compact docked card, max-w-[400px])
 * Topsoil Depth & Compaction removed so deep roots & soil art stay wide open across the viewport.
 */
export default function SoilPhysicsPage({ form, setForm, onAnalyze, submitting, drainageWarning }) {
  const phys = form.soilPhysics;
  const setPhys = (patch) =>
    setForm((prev) => ({
      ...prev,
      soilPhysics: { ...prev.soilPhysics, ...patch },
    }));

  const canAnalyze = Boolean(form.locationQuery?.trim());

  return (
    <section
      id="section-drainage"
      className="relative min-h-screen w-full flex items-center px-6 sm:px-12 lg:px-16 py-24"
    >
      <motion.div
        initial={{ opacity: 0, x: -22 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-[400px] glass-card-strong rounded-[28px] p-5 sm:p-6 space-y-5"
      >
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#98E68C]">
            03 · Texture &amp; Drainage
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-gradient-sage">
            Quick soil feel check
          </h2>
        </div>

        {/* Soil Texture */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-200">
            <Layers className="h-3.5 w-3.5 text-[#47CF92]" />
            Soil Texture
          </label>
          <div className="flex flex-wrap gap-1.5">
            {TEXTURES.map((opt) => {
              const active = phys.soilTexture === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPhys({ soilTexture: opt })}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium border transition ${
                    active
                      ? 'bg-[#47CF92]/22 border-[#98E68C]/75 text-white'
                      : 'bg-black/45 border-white/12 text-mist-200 hover:border-white/30'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Water Drainage */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-200">
            <Droplets className="h-3.5 w-3.5 text-[#67c8de]" />
            Water Drainage
          </label>
          <div className="flex flex-wrap gap-1.5">
            {DRAINAGE.map((opt) => {
              const active = phys.waterDrainage === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPhys({ waterDrainage: opt })}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium border transition ${
                    active
                      ? 'bg-[#67c8de]/20 border-[#67c8de]/65 text-white'
                      : 'bg-black/45 border-white/12 text-mist-200 hover:border-white/30'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Moisture Feel */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-200">
            <Hand className="h-3.5 w-3.5 text-[#98E68C]" />
            Moisture Feel
          </label>
          <div className="flex flex-wrap gap-1.5">
            {MOISTURE_FEELS.map((opt) => {
              const active = phys.moistureFeel === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPhys({ moistureFeel: opt })}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium border transition ${
                    active
                      ? 'bg-[#47CF92]/20 border-[#98E68C]/70 text-white'
                      : 'bg-black/45 border-white/12 text-mist-200 hover:border-white/30'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {drainageWarning && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-100">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
            <span>{drainageWarning}</span>
          </div>
        )}

        <button
          type="button"
          disabled={submitting || !canAnalyze}
          onClick={onAnalyze}
          className="mint-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Analyzing Farm…</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>Analyze My Farm</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>

        {!canAnalyze && (
          <p className="text-[10px] text-center text-mist-400">
            Enter your District or City on Page 3 first.
          </p>
        )}
      </motion.div>
    </section>
  );
}
