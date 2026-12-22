import { useCallback, useEffect, useState } from 'react';
import { getSpeechLocale } from '../i18n/languages';

/**
 * Cleans markdown, bullets, emojis, and technical slashes so spoken TTS sounds
 * warm, natural, and conversational instead of reading out punctuation.
 */
export function sanitizeForSpeech(rawText) {
  if (!rawText) return '';
  let text = rawText
    .replace(/[*_`#>\[\]]+/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s*\/\s*/g, ' or ')
    .replace(/°C/g, ' degrees Celsius')
    .replace(/\bkg\/ha\b/gi, 'kilograms per hectare')
    .replace(/\bt\/ac\b/gi, 'tonnes per acre')
    .replace(/\bt\/ha\b/gi, 'tonnes per hectare')
    .replace(/\s+/g, ' ')
    .trim();

  // Keep spoken reply concise (at most 3 sentences)
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length > 3) {
    text = sentences.slice(0, 3).join(' ').trim();
  }
  return text;
}

function pickBestVoice(voices, langCode, locale) {
  if (!voices || voices.length === 0) return null;
  const lc = langCode.toLowerCase();
  const loc = locale.toLowerCase();

  const scoreVoice = (v) => {
    const vl = (v.lang || '').toLowerCase();
    const vn = (v.name || '').toLowerCase();
    let s = 0;
    if (vl === loc) s += 100;
    else if (vl.startsWith(lc)) s += 70;
    else if (vl === 'en-in') s += 25;
    else if (vl.startsWith('en')) s += 10;

    if (vn.includes('natural') || vn.includes('neural')) s += 30;
    if (vn.includes('google')) s += 24;
    if (vn.includes('microsoft') && (vn.includes('online') || vn.includes('aria') || vn.includes('neerja') || vn.includes('swara'))) s += 22;
    if (vn.includes('heera') || vn.includes('ravi') || vn.includes('priya')) s += 14;
    return s;
  };

  return [...voices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
}

export function useSpeechReadout() {
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (rawText, langCode = 'en', opts = {}) => {
      if (!supported || !rawText) {
        opts.onDone?.();
        return;
      }
      const clean = sanitizeForSpeech(rawText);
      if (!clean) {
        opts.onDone?.();
        return;
      }
      window.speechSynthesis.cancel();

      const locale = getSpeechLocale(langCode);
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = locale;
      utterance.rate = 0.97;
      utterance.pitch = 1.0;

      const best = pickBestVoice(window.speechSynthesis.getVoices(), langCode, locale);
      if (best) utterance.voice = best;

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
    [supported]
  );

  useEffect(() => {
    // Warm up voice list on mount (Chrome loads voices asynchronously)
    if (supported) window.speechSynthesis.getVoices();
    return () => {
      if (supported) window.speechSynthesis.cancel();
    };
  }, [supported]);

  return { speak, stop, speaking, supported };
}
