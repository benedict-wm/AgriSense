import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

const SOIL_PREVIEW_DEFAULTS = {
  red: { soil_label: 'Red Soil', N: 42, P: 38, K: 46, ph: 6.1, source: 'Regional Baseline Preview' },
  black: { soil_label: 'Black Soil', N: 66, P: 54, K: 72, ph: 7.6, source: 'Regional Baseline Preview' },
  sandy: { soil_label: 'Sandy Soil', N: 28, P: 24, K: 32, ph: 7.2, source: 'Regional Baseline Preview' },
  alluvial: { soil_label: 'Alluvial Soil', N: 86, P: 52, K: 56, ph: 6.7, source: 'Regional Baseline Preview' },
};

function MineralCaption({ symbol, formula, title, mineralDesc, value, unit, note, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.65, delay, ease: 'easeOut' }}
      className="rounded-xl border border-white/12 bg-black/55 backdrop-blur-md px-4 py-3 text-center w-full max-w-[230px] mx-auto"
    >
      <div className="flex items-baseline justify-center gap-2">
        <span className="text-sm font-semibold text-white">{symbol}</span>
        <span className="text-xs text-mist-200">{title}</span>
        <span className="font-mono text-[10px] text-forest-200/75">{formula}</span>
      </div>
      <p className="mt-1 font-mono tabular-nums text-lg font-medium text-white">
        {value}
        {unit && <span className="ml-1 text-[11px] font-sans text-mist-300/80">{unit}</span>}
      </p>
      <p className="mt-0.5 text-[10px] text-mist-400">
        {mineralDesc} · <span className="uppercase tracking-wider">{note}</span>
      </p>
    </motion.div>
  );
}

/**
 * Page 4 — Geological 3D Nutrient Models in Pure #000000 Void:
 * Clean captions aligned directly underneath each of the 4 natural 3D mineral clusters
 * rendered by NutrientMineralsScene.jsx (never overlapping the rocks/crystals!).
 */
export default function SoilHorizonReveal({ soil, form, onViewForecast }) {
  const base = SOIL_PREVIEW_DEFAULTS[form?.soilType] || SOIL_PREVIEW_DEFAULTS.alluvial;
  const activeSoil = soil || {
    ...base,
    N: form?.nutrients?.N !== '' && form?.nutrients?.N != null ? form.nutrients.N : base.N,
    P: form?.nutrients?.P !== '' && form?.nutrients?.P != null ? form.nutrients.P : base.P,
    K: form?.nutrients?.K !== '' && form?.nutrients?.K != null ? form.nutrients.K : base.K,
    ph: form?.nutrients?.ph !== '' && form?.nutrients?.ph != null ? form.nutrients.ph : base.ph,
    estimated_fields: {
      N: !form?.nutrients?.N,
      P: !form?.nutrients?.P,
      K: !form?.nutrients?.K,
      ph: !form?.nutrients?.ph,
    },
  };
  const est = activeSoil.estimated_fields || {};

  return (
    <section
      id="section-molecules"
      className="relative min-h-screen w-full flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-20"
    >
      <div className="text-center space-y-1.5 pt-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-forest-200/80">
          Deep Underground · Mineral Nutrient Specimens
        </p>
        <p className="text-xs text-mist-300/75">
          {activeSoil.soil_label} — {activeSoil.source}
        </p>
      </div>

      {/* 2×2 quadrant layout aligned right below each floating 3D geological mineral model */}
      <div className="w-full max-w-[980px] mx-auto grid grid-cols-1 sm:grid-cols-2 gap-y-24 sm:gap-y-44 gap-x-12 pt-28 pb-6">
        <MineralCaption
          symbol="N"
          formula="NO₃⁻"
          title="Nitrogen"
          mineralDesc="Quartz-like crystalline shard"
          value={activeSoil.N}
          unit="kg/ha"
          note={est.N ? 'estimated' : 'measured'}
          delay={0.08}
        />
        <MineralCaption
          symbol="P"
          formula="P₂O₅"
          title="Phosphorus"
          mineralDesc="Porous phosphate stone"
          value={activeSoil.P}
          unit="kg/ha"
          note={est.P ? 'estimated' : 'measured'}
          delay={0.18}
        />
        <MineralCaption
          symbol="K"
          formula="K₂O"
          title="Potassium"
          mineralDesc="Sylvite potash crystal"
          value={activeSoil.K}
          unit="kg/ha"
          note={est.K ? 'estimated' : 'measured'}
          delay={0.28}
        />
        <MineralCaption
          symbol="pH"
          formula="H⁺"
          title="Soil Balance"
          mineralDesc="Veined basalt pebbles"
          value={activeSoil.ph}
          unit=""
          note={est.ph ? 'estimated' : 'measured'}
          delay={0.38}
        />
      </div>

      <div className="flex justify-center pb-2">
        <button
          type="button"
          onClick={onViewForecast}
          className="glass-pill inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-forest-100 hover:border-forest-300/50 transition"
        >
          <span>View Weather, Forecast &amp; Care Report</span>
          <ArrowDown className="h-3.5 w-3.5 text-forest-300" />
        </button>
      </div>
    </section>
  );
}
