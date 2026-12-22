import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Upload,
  SlidersHorizontal,
  FileText,
  X,
  Droplets,
  ArrowDown,
} from 'lucide-react';
import { uploadSoilDocument } from '../../services/api';

const SOILS = [
  { id: 'red', img: '/soils/red.jpg' },
  { id: 'black', img: '/soils/black.jpg' },
  { id: 'sandy', img: '/soils/sandy.jpg' },
  { id: 'alluvial', img: '/soils/alluvial.jpg' },
];

const IRRIGATION_OPTIONS = ['Rainfed', 'Borewell', 'Canal', 'Drip/Sprinkler'];

/**
 * Page 4 — SOIL & WATER:
 * Soil Type cards, Soil Test Upload (PDF/CSV/TXT/Image), optional N/P/K/pH values,
 * and Water / Irrigation Source. Continues straight to Page 5 (Drainage).
 */
export default function SoilPage({ t, form, setForm, onNext }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [showSliders, setShowSliders] = useState(false);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadNotice('');
    try {
      const res = await uploadSoilDocument(file);
      setUploadedName(file.name);
      setUploadNotice(res.message || 'Soil report processed.');
      if (res.values && Object.keys(res.values).length > 0) {
        setForm((prev) => ({
          ...prev,
          nutrients: {
            N: res.values.N ?? prev.nutrients.N,
            P: res.values.P ?? prev.nutrients.P,
            K: res.values.K ?? prev.nutrients.K,
            ph: res.values.ph ?? prev.nutrients.ph,
          },
          soilSourceLabel: `Soil Health Card (${file.name})`,
        }));
      }
      setShowSliders(true);
    } catch {
      setUploadNotice('Upload failed. Choose a soil texture or adjust N, P, K, pH sliders.');
    } finally {
      setUploading(false);
    }
  }

  function clearUpload() {
    setUploadedName('');
    setUploadNotice('');
    setForm((prev) => ({
      ...prev,
      soilSourceLabel: '',
      nutrients: { N: '', P: '', K: '', ph: '' },
    }));
    if (fileRef.current) fileRef.current.value = '';
  }

  function updateNutrient(key, val) {
    setForm((prev) => ({
      ...prev,
      nutrients: { ...prev.nutrients, [key]: val },
      soilSourceLabel: prev.soilSourceLabel || 'Manual Soil Test Input',
    }));
  }

  return (
    <section
      id="section-soil"
      className="relative min-h-screen w-full flex items-center justify-end px-6 sm:px-12 lg:px-16 py-24"
    >
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="w-full max-w-md glass-card-strong rounded-[30px] p-6 sm:p-7 space-y-5"
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#98E68C]">
            02 · Soil &amp; Water
          </span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-gradient-sage">
            Describe your soil &amp; water
          </h2>
          <p className="mt-1 text-xs text-mist-300/80">
            Select a soil texture card or upload a Soil Health Card. Optional sliders let you fine-tune exact lab values.
          </p>
        </div>

        {/* 4 Visual Soil Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          {SOILS.map((s) => {
            const active = form.soilType === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, soilType: s.id, soilTouched: true }))}
                className={`group relative overflow-hidden rounded-xl border text-left transition ${
                  active
                    ? 'border-[#98E68C]/85 ring-1 ring-[#47CF92]/45'
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="relative h-16 w-full overflow-hidden">
                  <img
                    src={s.img}
                    alt={t.soilNames[s.id]}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  {active && (
                    <CheckCircle2 className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-[#98E68C]" />
                  )}
                  <span className="absolute bottom-1.5 left-2.5 text-xs font-semibold text-white">
                    {t.soilNames[s.id]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Upload Soil Test + Sliders toggle */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.csv,.txt,.json,.png,.jpg,.jpeg,.webp"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-mist-100 hover:border-[#98E68C]/45 transition"
            >
              <Upload className="h-3.5 w-3.5 text-[#98E68C]" />
              <span>{uploading ? 'Reading…' : 'Upload Soil Test'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSliders((v) => !v)}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-mist-200 hover:border-[#98E68C]/45 transition"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#98E68C]" />
              <span>Optional N, P, K, pH</span>
            </button>

            {uploadedName && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#47CF92]/20 border border-[#98E68C]/25 px-2.5 py-0.5 text-[10px] text-[#dff8e3]">
                <FileText className="h-2.5 w-2.5" />
                <span className="max-w-[110px] truncate">{uploadedName}</span>
                <button type="button" onClick={clearUpload}>
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}
          </div>

          {uploadNotice && (
            <p className="rounded-xl border border-[#98E68C]/20 bg-[#47CF92]/10 px-3 py-2 text-[11px] text-[#dff8e3]">
              {uploadNotice}
            </p>
          )}

          {showSliders && (
            <div className="rounded-xl border border-white/10 bg-black/55 p-3.5 grid grid-cols-2 gap-3.5">
              {[
                { key: 'N', label: 'N', unit: 'kg/ha', min: 0, max: 140, step: 1, fallback: 65 },
                { key: 'P', label: 'P', unit: 'kg/ha', min: 0, max: 140, step: 1, fallback: 48 },
                { key: 'K', label: 'K', unit: 'kg/ha', min: 0, max: 200, step: 1, fallback: 50 },
                { key: 'ph', label: 'pH', unit: '', min: 4.0, max: 9.0, step: 0.1, fallback: 6.6 },
              ].map((f) => {
                const val = form.nutrients[f.key];
                return (
                  <div key={f.key} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-mist-200">{f.label}</span>
                      <span className="text-[#98E68C] font-semibold">
                        {val !== '' ? `${val}${f.unit ? ` ${f.unit}` : ''}` : 'est'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={val !== '' ? val : f.fallback}
                      onChange={(e) => updateNutrient(f.key, e.target.value)}
                      className="w-full accent-[#47CF92] h-1.5 bg-white/15 rounded-lg cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Irrigation / Water Source */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-300">
            <Droplets className="h-3.5 w-3.5 text-[#67c8de]" />
            Water / Irrigation Source
          </label>
          <div className="flex flex-wrap gap-1.5">
            {IRRIGATION_OPTIONS.map((opt) => {
              const active = form.irrigationSource === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, irrigationSource: active ? '' : opt }))
                  }
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition border ${
                    active
                      ? 'bg-[#67c8de]/20 border-[#67c8de]/55 text-white'
                      : 'bg-black/45 border-white/10 text-mist-300 hover:border-white/25'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="mint-cta flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
        >
          <span>Continue to Drainage &amp; Texture</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    </section>
  );
}
