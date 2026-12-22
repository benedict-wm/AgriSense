import React from 'react';
import { Thermometer, Droplets, CloudRain, Sun, Cloud, CloudFog } from 'lucide-react';

function WeatherGlyph({ icon }) {
  if (icon === 'sun') return <Sun className="h-4 w-4 text-forest-200" />;
  if (icon === 'rain' || icon === 'storm') return <CloudRain className="h-4 w-4 text-mist-200" />;
  if (icon === 'fog') return <CloudFog className="h-4 w-4 text-mist-300" />;
  return <Cloud className="h-4 w-4 text-mist-200" />;
}

export default function WeatherPill({ t, weather }) {
  if (!weather) return null;
  return (
    <div className="glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-mist-500/20 border border-mist-200/20">
          <WeatherGlyph icon={weather.icon} />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-mist-300">{t.liveWeather}</p>
          <p className="text-xs font-semibold text-white">
            {weather.condition}{' '}
            <span className="font-normal text-mist-300/80">
              · {weather.is_live ? 'Open-Meteo' : 'Regional Est.'}
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-5 text-xs">
        <div className="flex items-center gap-1.5">
          <Thermometer className="h-3.5 w-3.5 text-forest-300" />
          <span className="font-semibold text-white">{weather.temperature_c}°C</span>
          <span className="hidden md:inline text-mist-400">{t.temp}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Droplets className="h-3.5 w-3.5 text-mist-300" />
          <span className="font-semibold text-white">{weather.humidity_pct}%</span>
          <span className="hidden md:inline text-mist-400">{t.humidity}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <CloudRain className="h-3.5 w-3.5 text-forest-200" />
          <span className="font-semibold text-white">{weather.rainfall_mm_7d} mm</span>
          <span className="hidden md:inline text-mist-400">{t.rain7d}</span>
        </div>
      </div>
    </div>
  );
}
