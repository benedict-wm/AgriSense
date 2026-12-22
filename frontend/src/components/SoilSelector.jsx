import React, { useRef, useState } from 'react';
import { Upload, CheckCircle2, SlidersHorizontal, FileText, X } from 'lucide-react';
import { uploadSoilDocument } from '../services/api';

const SOILS = [
  { id: 'red', img: '/soils/red.jpg' },
  { id: 'black', img: '/soils/black.jpg' },
  { id: 'sandy', img: '/soils/sandy.jpg' },
  { id: 'alluvial', img: '/soils/alluvial.jpg' },
];

export default function SoilSelector({
  t,
  soilType,
  onSoilTypeChange,
  nutrients,
  onNutrientsChange,
  soilSourceLabel,
  onSoilSourceChange,
}) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [showManual, setShowManual] = useState(false);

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
        onNutrientsChange({
          N: res.values.N ?? nutrients.N,
          P: res.values.P ?? nutrients.P,
          K: res.values.K ?? nutrients.K,
          ph: res.values.ph ?? nutrients.ph,
        });
        onSoilSourceChange(`Soil Health Card (${file.name})`);
        setShowManual(true);
      } else {
        onSoilSourceChange('');
        setShowManual(true);
      }
    } catch {
      setUploadNotice('Upload failed. You can still choose a soil photo or type N, P, K, pH manually.');
    } finally {
      setUploading(false);
    }
  }

  function clearUpload() {
    setUploadedName('');
    setUploadNotice('');
    onSoilSourceChange('');
    onNutrientsChange({ N: '', P: '', K: '', ph: '' });
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div className="space-y-3.5">
      <label className="block text-xs font-medium uppercase tracking-[0.14em] text-forest-200/85">
        {t.soilLabel}
      </label>

      {/* 4 visual soil photo cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {SOILS.map((s) => {
          const active = soilType === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSoilTypeChange(s.id)}
              className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-200 ${
                active
                  ? 'border-forest-300/90 ring-2 ring-forest-300/40 scale-[1.01]'
                  : 'border-forest-100/15 hover:border-forest-200/40'
              }`}
            >
              <div className="relative h-20 w-full overflow-hidden">
                <img
                  src={s.img}
                  alt={t.soilNames[s.id]}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className={`absolute inset-0 transition-opacity ${
                    active
                      ? 'bg-gradient-to-t from-forest-950/90 via-forest-950/35 to-transparent'
                      : 'bg-gradient-to-t from-forest-950/85 via-forest-950/45 to-forest-950/10'
                  }`}
                />
                {active && (
                  <CheckCircle2 className="absolute right-2 top-2 h-4 w-4 text-forest-200 drop-shadow" />
                )}
              </div>
              <div className="bg-forest-950/65 px-2.5 py-2 backdrop-blur-md">
                <p className="text-xs font-semibold text-mist-100 leading-tight">
                  {t.soilNames[s.id]}
                </p>
                <p className="mt-0.5 text-[10px] text-mist-300/80 line-clamp-1">
                  {t.soilDesc[s.id]}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Soil Test Upload + Manual N/P/K/pH toggle */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
          className="glass-pill flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-mist-100 hover:border-forest-300/45 transition disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5 text-forest-300" />
          <span>{uploading ? 'Reading report…' : t.uploadCard}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowManual((v) => !v)}
          className="glass-pill flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs text-mist-200 hover:border-forest-300/45 transition"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-mist-300" />
          <span>{t.manualToggle}</span>
        </button>

        {uploadedName && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-500/20 border border-forest-300/30 px-2.5 py-1 text-[11px] text-forest-100">
            <FileText className="h-3 w-3" />
            <span className="max-w-[140px] truncate">{uploadedName}</span>
            <button type="button" onClick={clearUpload} className="hover:text-white">
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </div>

      {uploadNotice && (
        <p className="rounded-xl border border-forest-300/25 bg-forest-500/10 px-3 py-2 text-[11px] text-forest-100/95">
          {uploadNotice}
        </p>
      )}

      {showManual && (
        <div className="rounded-2xl border border-forest-200/15 bg-forest-950/45 p-3.5 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { key: 'N', label: 'N (kg/ha)', placeholder: 'e.g. 80' },
              { key: 'P', label: 'P (kg/ha)', placeholder: 'e.g. 48' },
              { key: 'K', label: 'K (kg/ha)', placeholder: 'e.g. 42' },
              { key: 'ph', label: 'Soil pH', placeholder: 'e.g. 6.5', step: '0.1' },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-[10px] uppercase tracking-wider text-mist-300">
                  {field.label}
                </label>
                <input
                  type="number"
                  step={field.step || '1'}
                  min="0"
                  value={nutrients[field.key]}
                  onChange={(e) => {
                    onNutrientsChange({ ...nutrients, [field.key]: e.target.value });
                    if (!soilSourceLabel) onSoilSourceChange('Manual Soil Test Input');
                  }}
                  placeholder={field.placeholder}
                  className="glass-input w-full rounded-xl px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-mist-400">{t.estimatedNote}</p>
        </div>
      )}
    </div>
  );
}
