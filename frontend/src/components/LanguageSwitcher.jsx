import React, { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../i18n/languages';

export default function LanguageSwitcher({ value, onChange, autoDetected = false, tone = 'dark' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const active = getLanguageMeta(value);
  const isLight = tone === 'light';

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative z-40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium transition border backdrop-blur-md ${
          isLight
            ? 'bg-white/75 border-black/10 text-[#1d2e14] hover:border-[#3d7312]/40 shadow-sm'
            : 'glass-pill text-mist-100 hover:border-forest-300/45'
        }`}
      >
        <Globe className={`h-3.5 w-3.5 ${isLight ? 'text-[#3d7312]' : 'text-forest-300'}`} />
        <span>{active.native}</span>
        {autoDetected && (
          <span
            className={`hidden sm:inline rounded-full px-1.5 py-0.5 text-[10px] ${
              isLight ? 'bg-[#4A8313]/15 text-[#2F630A]' : 'bg-forest-500/25 text-forest-200'
            }`}
          >
            auto
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${
            isLight ? 'text-[#3c4d35]' : 'text-mist-300'
          } ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className={`absolute right-0 mt-2 w-48 max-h-72 overflow-y-auto rounded-2xl p-1.5 border backdrop-blur-xl ${
            isLight
              ? 'bg-[#F8F9F5]/95 border-black/10 shadow-xl'
              : 'glass-card-strong shadow-glass-lg'
          }`}
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const selected = lang.code === value;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onChange(lang.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                  isLight
                    ? selected
                      ? 'bg-[#4A8313]/15 text-[#1f3d07] font-semibold'
                      : 'text-[#24331d] hover:bg-black/5'
                    : selected
                    ? 'bg-forest-500/30 text-white font-medium'
                    : 'text-mist-200 hover:bg-forest-200/10'
                }`}
              >
                <span>
                  <span className="block">{lang.native}</span>
                  <span className={`text-[10px] ${isLight ? 'text-[#5b6b53]' : 'text-mist-400'}`}>
                    {lang.label}
                  </span>
                </span>
                {selected && (
                  <Check className={`h-3.5 w-3.5 ${isLight ? 'text-[#2F630A]' : 'text-forest-300'}`} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
