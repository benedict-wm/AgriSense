import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, FlaskConical, CloudRain } from 'lucide-react';

function CompareBar({ label, value, max, unit, accent }) {
  const pct = max > 0 ? Math.max(8, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-mist-200">{label}</span>
        <span className="font-semibold text-white">
          {value} {unit}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-forest-950/75 border border-forest-100/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className={`h-full rounded-full ${accent}`}
        />
      </div>
    </div>
  );
}

export default function ComparisonReport({ open, t, comparison, soil }) {
  if (!comparison || !soil) return null;
  const maxYield = Math.max(comparison.state_yield_t_acre, comparison.india_yield_t_acre, 0.5) * 1.15;
  const maxRain = Math.max(comparison.state_rainfall_mm, comparison.india_rainfall_mm, 500) * 1.15;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
            {/* State vs All-India Yield & Rainfall */}
            <div className="glass-card rounded-2xl p-5 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-200">
                    <BarChart3 className="h-3.5 w-3.5" />
                    {t.yieldCompare}
                  </h4>
                  <span className="rounded-full bg-forest-400/20 px-2 py-0.5 text-[10px] font-medium text-forest-100">
                    {comparison.yield_delta_pct >= 0 ? '+' : ''}
                    {comparison.yield_delta_pct}% vs India
                  </span>
                </div>
                <CompareBar
                  label={comparison.state_name}
                  value={comparison.state_yield_t_acre}
                  max={maxYield}
                  unit="t/ac"
                  accent="bg-gradient-to-r from-forest-400 to-forest-200"
                />
                <CompareBar
                  label={t.allIndiaAvg}
                  value={comparison.india_yield_t_acre}
                  max={maxYield}
                  unit="t/ac"
                  accent="bg-gradient-to-r from-mist-500 to-mist-300"
                />
              </div>

              <div className="h-px bg-forest-100/10" />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mist-200">
                    <CloudRain className="h-3.5 w-3.5" />
                    {t.rainCompare}
                  </h4>
                  <span className="rounded-full bg-mist-400/20 px-2 py-0.5 text-[10px] font-medium text-mist-100">
                    {comparison.rainfall_delta_pct >= 0 ? '+' : ''}
                    {comparison.rainfall_delta_pct}% vs India
                  </span>
                </div>
                <CompareBar
                  label={comparison.state_name}
                  value={comparison.state_rainfall_mm}
                  max={maxRain}
                  unit="mm"
                  accent="bg-gradient-to-r from-mist-400 to-forest-300"
                />
                <CompareBar
                  label={t.allIndiaAvg}
                  value={comparison.india_rainfall_mm}
                  max={maxRain}
                  unit="mm"
                  accent="bg-gradient-to-r from-mist-600 to-mist-400"
                />
              </div>
            </div>

            {/* Soil Nutrient Breakdown */}
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest-200">
                  <FlaskConical className="h-3.5 w-3.5" />
                  {t.soilBreakdown}
                </h4>
                <span className="rounded-full border border-forest-300/30 bg-forest-500/20 px-2.5 py-0.5 text-[10px] font-medium text-forest-100">
                  {soil.is_estimated ? t.estimatedBadge : t.measuredBadge}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'N', label: 'Nitrogen (N)', value: `${soil.N}`, unit: 'kg/ha', color: 'from-forest-400 to-forest-300', pct: Math.min(100, (soil.N / 140) * 100) },
                  { key: 'P', label: 'Phosphorus (P)', value: `${soil.P}`, unit: 'kg/ha', color: 'from-mist-400 to-forest-300', pct: Math.min(100, (soil.P / 140) * 100) },
                  { key: 'K', label: 'Potassium (K)', value: `${soil.K}`, unit: 'kg/ha', color: 'from-forest-300 to-mist-200', pct: Math.min(100, (soil.K / 200) * 100) },
                  { key: 'ph', label: 'Soil pH', value: `${soil.ph}`, unit: 'pH', color: 'from-mist-300 to-forest-200', pct: Math.min(100, ((soil.ph - 3.5) / 6.0) * 100) },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl border border-forest-100/12 bg-forest-950/50 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] text-mist-300">
                      <span>{item.label}</span>
                      {soil.estimated_fields?.[item.key] && (
                        <span className="text-[9px] uppercase tracking-wide text-mist-400">est</span>
                      )}
                    </div>
                    <p className="text-lg font-semibold text-white">
                      {item.value} <span className="text-[11px] font-normal text-mist-400">{item.unit}</span>
                    </p>
                    <div className="h-1.5 rounded-full bg-forest-900/90 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                        style={{ width: `${Math.max(10, item.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-mist-300/85">
                Source: <span className="text-mist-100">{soil.source}</span> · {soil.texture} · Water retention:{' '}
                <span className="text-forest-200">{soil.water_retention}</span>
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
