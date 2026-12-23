import { useCallback, useEffect, useRef, useState } from 'react';
import { getSpeechLocale } from '../i18n/languages';

const CLOUD_TTS_SUPPORTED = new Set(['en', 'hi', 'ta', 'te', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa']);

/**
 * Cleans markdown, bullets, emojis, and technical punctuation without injecting
 * English words ("or", "degrees Celsius") into Telugu/Hindi/Tamil/etc. speech.
 */
export function sanitizeForSpeech(rawText, langCode = 'en') {
  if (!rawText) return '';
  let text = rawText
    .replace(/[*_`#>\[\]]+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^\s*[-•]\s+/gm, '');

  if (langCode === 'en') {
    text = text
      .replace(/\s*\/\s*/g, ' or ')
      .replace(/°C/g, ' degrees Celsius')
      .replace(/\bkg\/ha\b/gi, 'kilograms per hectare')
      .replace(/\bt\/ac\b/gi, 'tonnes per acre')
      .replace(/\bt\/ha\b/gi, 'tonnes per hectare');
  } else {
    // Use natural comma pause for slashes (e.g. "వరి / బియ్యం" -> "వరి, బియ్యం")
    text = text.replace(/\s*\/\s*/g, ', ');
  }

  text = text.replace(/\s+/g, ' ').trim();

  // Keep spoken reply concise (at most 3 sentences), including Indic danda ।
  const sentences = text.match(/[^.!?।॥]+[.!?।॥]+/g);
  if (sentences && sentences.length > 3) {
    text = sentences.slice(0, 3).join(' ').trim();
  }
  return text;
}

/**
 * Strictly returns a voice that genuinely matches `langCode`.
 * Returns null if the browser lacks a matching voice — NEVER falls back to English
 * to avoid garbled/silent Telugu, Hindi, Tamil, etc. playback.
 */
function pickStrictMatchingVoice(voices, langCode, locale) {
  if (!voices || voices.length === 0) return null;
  const lc = (langCode || 'en').toLowerCase();
  const loc = (locale || 'en-IN').toLowerCase();

  const matching = voices.filter((v) => {
    const vl = (v.lang || '').toLowerCase();
    return vl === loc || vl.startsWith(`${lc}-`) || vl === lc;
  });

  if (matching.length === 0) return null;

  const scoreVoice = (v) => {
    const vl = (v.lang || '').toLowerCase();
    const vn = (v.name || '').toLowerCase();
    let s = 0;
    if (vl === loc) s += 100;
    else s += 70;

    if (vn.includes('natural') || vn.includes('neural')) s += 35;
    if (vn.includes('google')) s += 30;
    if (vn.includes('microsoft') && vn.includes('online')) s += 26;
    if (vn.includes('shruti') || vn.includes('mohan') || vn.includes('swara') || vn.includes('pallavi') || vn.includes('neerja')) s += 20;
    return s;
  };

  return [...matching].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
}

function isHighQualityVoice(voice) {
  if (!voice) return false;
  const vn = (voice.name || '').toLowerCase();
  return (
    vn.includes('natural') ||
    vn.includes('neural') ||
    vn.includes('google') ||
    vn.includes('online')
  );
}

export function useSpeechReadout() {
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const audioRef = useRef(null);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supported = typeof window !== 'undefined' && (ttsSupported || typeof Audio !== 'undefined');

  useEffect(() => {
    if (!ttsSupported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices() || []);
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onplay = null;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
    }
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [ttsSupported]);

  // Unlock persistent HTML5 <audio> element during a direct user tap so Chrome/Edge
  // never blocks /api/tts playback after async location + weather fetches.
  const unlock = useCallback(() => {
    if (typeof Audio === 'undefined') return;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    const el = audioRef.current;
    // Play a tiny silent WAV data URI only if nothing is loaded yet
    if (!el.src || el.paused) {
      const prevMuted = el.muted;
      el.muted = true;
      el.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      el.play()
        .then(() => {
          el.pause();
          el.muted = prevMuted;
        })
        .catch(() => {
          el.muted = prevMuted;
        });
    }
  }, []);

  const speakBrowser = useCallback(
    (clean, langCode, locale, bestVoice, opts) => {
      if (!ttsSupported) {
        setSpeaking(false);
        opts.onDone?.();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = locale;
      utterance.rate = langCode === 'en' ? 0.97 : 0.94;
      utterance.pitch = 1.0;

      // ONLY assign a voice if it genuinely matches the target language
      if (bestVoice) utterance.voice = bestVoice;

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => {
        setSpeaking(false);
        opts.onDone?.();
      };
      utterance.onerror = () => {
        setSpeaking(false);
        opts.onDone?.();
      };

      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported]
  );

  const speak = useCallback(
    (rawText, langCode = 'en', opts = {}) => {
      stop();
      const code = (langCode || 'en').toLowerCase().split('-')[0];
      const clean = sanitizeForSpeech(rawText, code);
      if (!clean) {
        opts.onDone?.();
        return;
      }

      const locale = getSpeechLocale(code);
      const currentVoices = ttsSupported ? window.speechSynthesis.getVoices() : voices;
      const bestVoice = pickStrictMatchingVoice(currentVoices, code, locale);

      // Always use /api/tts MP3 first for supported Indian languages so Telugu, Hindi,
      // Tamil, etc. sound clear, natural, and strictly in that language on every browser.
      // Falls back gracefully to browser speechSynthesis if offline or unsupported (e.g. Odia).
      const useCloudFirst =
        CLOUD_TTS_SUPPORTED.has(code) && (code !== 'en' || !bestVoice);

      if (useCloudFirst && typeof Audio !== 'undefined') {
        const url = `/api/tts?lang=${encodeURIComponent(code)}&text=${encodeURIComponent(clean)}`;
        if (!audioRef.current) {
          audioRef.current = new Audio();
          audioRef.current.preload = 'auto';
        }
        const audio = audioRef.current;
        audio.pause();
        audio.muted = false;
        audio.src = url;
        audio.load();

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          setSpeaking(false);
          opts.onDone?.();
        };

        audio.onplay = () => setSpeaking(true);
        audio.onended = finish;
        audio.onerror = () => {
          if (settled) return;
          settled = true;
          speakBrowser(clean, code, locale, bestVoice, opts);
        };

        audio.play().catch(() => {
          if (settled) return;
          settled = true;
          speakBrowser(clean, code, locale, bestVoice, opts);
        });
        return;
      }

      speakBrowser(clean, code, locale, bestVoice, opts);
    },
    [stop, ttsSupported, voices, speakBrowser]
  );

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return { speak, stop, unlock, speaking, supported };
}
