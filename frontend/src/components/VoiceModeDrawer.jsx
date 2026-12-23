import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  X,
  Square,
  Sparkles,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, getSpeechLocale } from '../i18n/languages';
import { VOICE_UI, detectScriptLanguage } from '../i18n/voiceCopy';
import { getVoiceStatus, searchLocations, voiceChat } from '../services/api';
import { useSpeechReadout } from '../hooks/useSpeechReadout';
import { isLikelyFarmQuestion, processVoiceInput } from '../utils/voiceAssistant';

const STARTER_CHIPS = [
  'Best crop for my soil?',
  '7-day weather & rain?',
  'Fertilizer schedule?',
  'How to protect from pests?',
];

/**
 * Real-time audio-reactive mint-emerald fluid soundwave orb canvas.
 * Connects directly to Web Audio API AnalyserNode when listening so
 * the wave amplitude mirrors the user's actual microphone volume.
 */
function ReactiveVoiceOrb({ state, volumeRef, onClick }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    const size = 148;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let smoothVol = 0;

    function tick(now) {
      const t = now * 0.001;
      const targetVol = state === 'listening' ? (volumeRef.current || 0) : state === 'speaking' ? 0.42 + Math.sin(t * 7.5) * 0.18 + Math.sin(t * 3.1) * 0.12 : 0.06;
      smoothVol += (targetVol - smoothVol) * 0.18;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;

      // Soft ambient pastel mint halo
      const haloR = 46 + smoothVol * 24;
      const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, haloR);
      if (state === 'thinking') {
        halo.addColorStop(0, 'rgba(152, 230, 140, 0.36)');
        halo.addColorStop(0.6, 'rgba(103, 200, 222, 0.16)');
        halo.addColorStop(1, 'rgba(71, 207, 146, 0)');
      } else {
        halo.addColorStop(0, `rgba(71, 207, 146, ${0.28 + smoothVol * 0.25})`);
        halo.addColorStop(0.65, `rgba(152, 230, 140, ${0.14 + smoothVol * 0.14})`);
        halo.addColorStop(1, 'rgba(152, 230, 140, 0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Organic fluid reactive wave ring
      const baseR = 36 + smoothVol * 9;
      ctx.save();
      ctx.beginPath();
      const segs = 64;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const w1 = Math.sin(ang * 3 + t * (state === 'thinking' ? 4.5 : 2.6)) * (2.5 + smoothVol * 10);
        const w2 = Math.cos(ang * 5 - t * 3.4) * (1.5 + smoothVol * 6);
        const r = baseR + w1 + w2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(cx - 38, cy - 38, cx + 38, cy + 38);
      if (state === 'listening') {
        grad.addColorStop(0, '#98E68C');
        grad.addColorStop(1, '#47CF92');
      } else if (state === 'speaking') {
        grad.addColorStop(0, '#72e3a8');
        grad.addColorStop(1, '#31b88a');
      } else if (state === 'thinking') {
        grad.addColorStop(0, '#b5f0ab');
        grad.addColorStop(1, '#67c8de');
      } else {
        grad.addColorStop(0, '#1f2b24');
        grad.addColorStop(1, '#111412');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      // Subtle inner frequency wave bars when listening or speaking
      if (state === 'listening' || state === 'speaking') {
        const bars = 5;
        ctx.fillStyle = 'rgba(12, 27, 18, 0.72)';
        for (let b = 0; b < bars; b++) {
          const offset = (b - 2) * 8;
          const h = 6 + Math.abs(Math.sin(t * 7 + b * 0.9)) * (10 + smoothVol * 22);
          ctx.beginPath();
          ctx.roundRect(cx + offset - 2, cy - h / 2, 4, h, 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, volumeRef]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={state === 'speaking' ? 'Tap to interrupt' : state === 'listening' ? 'Stop and send' : 'Start speaking'}
      className="relative mx-auto flex h-[148px] w-[148px] items-center justify-center rounded-full focus:outline-none group"
    >
      <canvas ref={canvasRef} className="block h-[148px] w-[148px]" />
      {state === 'idle' && (
        <Mic className="absolute h-7 w-7 text-[#98E68C] transition-transform group-hover:scale-110" />
      )}
      {state === 'thinking' && (
        <Sparkles className="absolute h-6 w-6 text-[#0e1d14] animate-pulse" />
      )}
    </button>
  );
}

/**
 * Compact modern bottom-right frosted-glass Voice Mode sheet (Gemini Live / ChatGPT Voice style).
 * Matches #F4F7F5 / #111412 / mint-lime (#98E68C -> #47CF92) palette.
 */
export default function VoiceModeDrawer({
  t,
  open,
  onClose,
  langCode,
  onLangChange,
  result,
  form,
  setForm,
  onLocationResolved,
  onAnalyzeForVoice,
  onVoiceAction,
}) {
  const v = t.voice;
  const vui = VOICE_UI[langCode] || VOICE_UI.en;
  const [phase, setPhase] = useState('idle'); // idle | listening | thinking | speaking
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastUserText, setLastUserText] = useState('');
  const [reply, setReply] = useState('');
  const [replyLang, setReplyLang] = useState(langCode || 'en');
  const [muted, setMuted] = useState(false);
  const [continuous, setContinuous] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [micError, setMicError] = useState('');
  const [aiReady, setAiReady] = useState(false);
  const historyRef = useRef([]);

  useEffect(() => {
    setReplyLang(langCode || 'en');
  }, [langCode]);

  useEffect(() => {
    if (!open) return;
    getVoiceStatus()
      .then((s) => setAiReady(Boolean(s?.gemini_configured)))
      .catch(() => setAiReady(false));
  }, [open]);

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRafRef = useRef(null);
  const volumeRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const transcriptBufRef = useRef('');
  const continuousRef = useRef(false);
  continuousRef.current = continuous;

  const { speak, stop: stopTts, unlock: unlockAudio, supported: ttsSupported } = useSpeechReadout();

  const srSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  const stopMicMeter = useCallback(() => {
    if (analyserRafRef.current) cancelAnimationFrame(analyserRafRef.current);
    analyserRafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    volumeRef.current = 0;
  }, []);

  const startMicMeter = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const sample = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        volumeRef.current = Math.min(1, sum / (data.length * 105));
        analyserRafRef.current = requestAnimationFrame(sample);
      };
      sample();
    } catch {
      setMicError(vui.micBlocked);
    }
  }, [vui.micBlocked]);

  const cleanupListening = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore already stopped
      }
    }
    stopMicMeter();
  }, [stopMicMeter]);

  const startListeningRef = useRef(null);

  const submitUtterance = useCallback(
    async (text) => {
      const clean = (text || '').trim();
      cleanupListening();
      if (!clean) {
        setPhase('idle');
        return;
      }

      setLastUserText(clean);
      setLiveTranscript('');
      transcriptBufRef.current = '';
      setPhase('thinking');

      const speakAndFinish = (ans, speakLang) => {
        setReply(ans);
        setReplyLang(speakLang);
        historyRef.current = [
          ...historyRef.current.slice(-4),
          { role: 'user', text: clean },
          { role: 'assistant', text: ans },
        ];
        if (!muted && ttsSupported) {
          setPhase('speaking');
          speak(ans, speakLang, {
            onDone: () => {
              setPhase('idle');
              if (continuousRef.current && srSupported) {
                setTimeout(() => startListeningRef.current?.(), 350);
              }
            },
          });
        } else {
          setPhase('idle');
        }
      };

      const askGeminiOrFallback = async (questionText, targetLang, curForm, curResult, localFallback) => {
        try {
          const ai = await voiceChat({
            message: questionText,
            lang: targetLang,
            history: historyRef.current.slice(-6),
            form: curForm,
            result: curResult,
          });
          if (ai?.provider === 'gemini' && ai?.reply) {
            setAiReady(true);
            return ai.reply;
          }
        } catch {
          // graceful fallback to local responder below
        }
        return localFallback;
      };

      const inputLang = detectScriptLanguage(clean, langCode || 'en');
      let parsed = processVoiceInput(clean, { form, result, langCode: inputLang });
      let speakLang = parsed.replyLang || inputLang;
      let activeResult = result;
      let activeForm = form;

      // Helper: resolve a spoken place name, save it to form, and auto-run live analysis
      const resolveAndAnalyzePlace = async (placeQuery, questionText) => {
        try {
          const hits = await searchLocations(placeQuery);
          const loc = hits?.[0];
          const isRealMatch =
            loc &&
            (loc.source === 'open-meteo' ||
              loc.source === 'nominatim' ||
              loc.display_name.includes(','));
          if (!isRealMatch) return null;

          const nextForm = {
            ...form,
            locationQuery: loc.display_name,
            state: loc.state,
            latitude: loc.latitude,
            longitude: loc.longitude,
            soilType: form?.soilTouched ? form.soilType : loc.suggested_soil || form?.soilType || 'alluvial',
            selectedFromList: true,
          };
          setForm?.(nextForm);

          // If the user didn't speak a specific Indic script, switch to the state's language automatically
          const hasExplicitScript = detectScriptLanguage(clean, '__none__') !== '__none__';
          if (!hasExplicitScript) {
            onLocationResolved?.(loc, true);
            speakLang = loc.detected_language || speakLang;
          } else {
            onLocationResolved?.(loc, false);
          }

          if (onAnalyzeForVoice) {
            const fresh = await onAnalyzeForVoice(nextForm, { scrollToResults: false });
            if (fresh) {
              activeForm = nextForm;
              activeResult = fresh;
              return processVoiceInput(questionText || 'best crop', {
                form: nextForm,
                result: fresh,
                langCode: speakLang,
              });
            }
          }
          return null;
        } catch {
          return null;
        }
      };

      // Case 1: User gave an explicit "set location to X" command
      if (parsed.action?.type === 'set_location' && parsed.action.value) {
        const autoRes = await resolveAndAnalyzePlace(parsed.action.value, 'best crop');
        if (autoRes) {
          const finalReply = await askGeminiOrFallback(clean, speakLang, activeForm, activeResult, autoRes.reply);
          speakAndFinish(finalReply, speakLang);
          return;
        }
      }

      // Case 2: No result yet, and user spoke a bare district/city name (e.g. "Warangal", "వరంగల్", "Hyderabad")
      const wordCount = clean.split(/\s+/).length;
      if (
        !activeResult &&
        !parsed.action &&
        clean.length >= 2 &&
        clean.length <= 42 &&
        wordCount <= 4 &&
        !isLikelyFarmQuestion(clean)
      ) {
        const autoRes = await resolveAndAnalyzePlace(clean, 'best crop');
        if (autoRes) {
          const finalReply = await askGeminiOrFallback(clean, speakLang, activeForm, activeResult, autoRes.reply);
          speakAndFinish(finalReply, speakLang);
          return;
        }
      }

      // Case 3: User ALREADY has a location entered, no result yet, and asked a farm/weather question
      if (!activeResult && !parsed.action && activeForm?.locationQuery?.trim() && onAnalyzeForVoice) {
        const fresh = await onAnalyzeForVoice(activeForm, { scrollToResults: false });
        if (fresh) {
          activeResult = fresh;
          parsed = processVoiceInput(clean, {
            form: activeForm,
            result: fresh,
            langCode: speakLang,
          });
        }
      }

      if (parsed.action && onVoiceAction) onVoiceAction(parsed.action);
      const targetLang = parsed.replyLang || speakLang;
      const shouldUseGemini = !parsed.action || parsed.action.type === 'analyze';
      const finalReply = shouldUseGemini
        ? await askGeminiOrFallback(clean, targetLang, activeForm, activeResult, parsed.reply)
        : parsed.reply;
      speakAndFinish(finalReply, targetLang);
    },
    [
      cleanupListening,
      form,
      setForm,
      result,
      langCode,
      onLocationResolved,
      onAnalyzeForVoice,
      onVoiceAction,
      muted,
      ttsSupported,
      speak,
      srSupported,
    ]
  );

  const startListening = useCallback(() => {
    setMicError('');
    unlockAudio();
    stopTts();
    cleanupListening();

    if (!srSupported) {
      setMicError(vui.srUnavailable);
      return;
    }

    transcriptBufRef.current = '';
    setLiveTranscript('');
    setPhase('listening');

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = getSpeechLocale(langCode);
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let full = '';
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i][0].transcript;
      }
      transcriptBufRef.current = full.trim();
      setLiveTranscript(transcriptBufRef.current);

      // Smooth auto-send after ~1.8s of silence once user has spoken words
      clearTimeout(silenceTimerRef.current);
      if (transcriptBufRef.current.length > 0) {
        silenceTimerRef.current = setTimeout(() => {
          submitUtterance(transcriptBufRef.current);
        }, 1800);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setMicError(vui.permDenied);
      } else if (ev.error === 'audio-capture') {
        setMicError(vui.micBlocked);
      } else if (ev.error === 'network') {
        setMicError('Speech service network error — please type or tap a chip below.');
      } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
        setMicError(`Voice error (${ev.error}) — try typing or tapping a chip below.`);
      }
      cleanupListening();
      setPhase('idle');
    };

    rec.onend = () => {
      stopMicMeter();
      recognitionRef.current = null;
      if (transcriptBufRef.current.trim()) {
        const pending = transcriptBufRef.current;
        transcriptBufRef.current = '';
        submitUtterance(pending);
      } else {
        setPhase((cur) => (cur === 'listening' ? 'idle' : cur));
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setMicError(vui.micBlocked);
      setPhase('idle');
      return;
    }

    // Start volume visualizer slightly AFTER SpeechRecognition claims the mic
    // so getUserMedia never blocks or aborts SpeechRecognition on Windows mics.
    setTimeout(() => {
      if (recognitionRef.current === rec) {
        startMicMeter().catch(() => {});
      }
    }, 180);
  }, [cleanupListening, langCode, srSupported, startMicMeter, stopMicMeter, stopTts, submitUtterance, unlockAudio, vui.micBlocked, vui.permDenied, vui.srUnavailable]);

  startListeningRef.current = startListening;

  // Tap-to-interrupt (barge-in): cancels TTS & starts listening immediately
  function handleOrbClick() {
    if (phase === 'speaking') {
      stopTts();
      startListening();
    } else if (phase === 'listening') {
      if (transcriptBufRef.current.trim()) {
        submitUtterance(transcriptBufRef.current);
      } else {
        cleanupListening();
        setPhase('idle');
      }
    } else if (phase === 'idle') {
      startListening();
    }
  }

  function handleClose() {
    cleanupListening();
    stopTts();
    setPhase('idle');
    onClose();
  }

  useEffect(() => {
    if (!open) {
      cleanupListening();
      stopTts();
      setPhase('idle');
    }
    return () => cleanupListening();
  }, [open, cleanupListening, stopTts]);

  const statusLabel =
    phase === 'listening'
      ? v.listening
      : phase === 'thinking'
      ? v.thinking
      : phase === 'speaking'
      ? v.speaking
      : v.idle;

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-5 sm:right-5 sm:w-[378px] z-50 rounded-[28px] border border-[rgba(17,20,18,0.1)] bg-[rgba(244,247,245,0.92)] text-[#111412] shadow-[0_24px_64px_rgba(17,20,18,0.28)] overflow-hidden"
          style={{ backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}
        >
          {/* Compact header with direct voice language picker */}
          <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`h-2 w-2 shrink-0 rounded-full ${phase === 'listening' ? 'bg-[#47CF92] animate-pulse' : phase === 'speaking' ? 'bg-[#288f61]' : 'bg-[#111412]/30'}`} />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#288f61] truncate">
                {v.header}
              </span>
              {aiReady && (
                <span className="rounded-full bg-[#47CF92]/20 border border-[#288f61]/30 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-[#14583b]">
                  AI
                </span>
              )}
              <select
                value={langCode}
                onChange={(e) => {
                  const next = e.target.value;
                  setReplyLang(next);
                  onLangChange?.(next);
                }}
                aria-label="Voice language"
                className="rounded-full border border-black/10 bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-[#111412] focus:outline-none focus:border-[#47CF92]"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className="rounded-full p-1.5 text-[#444A46] hover:bg-black/5 hover:text-[#111412] transition"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close voice assistant"
                className="rounded-full p-1.5 text-[#444A46] hover:bg-black/5 hover:text-[#111412] transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Reactive audio orb */}
          <div className="flex flex-col items-center px-4 pt-1 pb-2">
            <ReactiveVoiceOrb state={phase} volumeRef={volumeRef} onClick={handleOrbClick} />
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#444A46]">
              {statusLabel}
            </p>
          </div>

          {/* Controls row: Stop/Send · Replay · Hands-Free */}
          <div className="flex items-center justify-center gap-2 px-4 pb-3">
            {phase === 'listening' && (
              <button
                type="button"
                onClick={() => submitUtterance(transcriptBufRef.current)}
                className="inline-flex items-center gap-1 rounded-full bg-[#111412] px-3 py-1 text-[10px] font-semibold text-white hover:bg-[#232b26]"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                {v.stopSend}
              </button>
            )}
            {reply && phase !== 'listening' && (
              <button
                type="button"
                onClick={() => {
                  if (muted || !ttsSupported) return;
                  setPhase('speaking');
                  speak(reply, replyLang, { onDone: () => setPhase('idle') });
                }}
                className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#111412] hover:border-[#288f61]/45"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                {v.replay}
              </button>
            )}
            <button
              type="button"
              onClick={() => setContinuous((c) => !c)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold border transition ${
                continuous
                  ? 'bg-[#47CF92]/25 border-[#288f61]/50 text-[#144730]'
                  : 'bg-white/70 border-black/10 text-[#444A46]'
              }`}
            >
              {continuous ? <Mic className="h-2.5 w-2.5" /> : <MicOff className="h-2.5 w-2.5" />}
              {continuous ? v.handsFreeOn : v.handsFreeOff}
            </button>
          </div>

          {/* Live streaming caption / answer */}
          {(liveTranscript || lastUserText || reply || micError) && (
            <div className="mx-4 mb-3 rounded-2xl border border-black/8 bg-white/80 p-3 space-y-1.5 max-h-36 overflow-y-auto">
              {micError && <p className="text-[11px] text-amber-700">{micError}</p>}
              {(liveTranscript || lastUserText) && (
                <p className="text-[11px] text-[#444A46]">
                  <strong className="text-[#111412]">{v.you}:</strong>{' '}
                  {liveTranscript || lastUserText}
                </p>
              )}
              {reply && (
                <p className="text-xs text-[#111412] leading-relaxed">
                  <strong className="text-[#288f61]">{v.bot}:</strong> {reply}
                </p>
              )}
            </div>
          )}

          {/* Compact quick-ask starter chips */}
          <div className="px-4 pb-3 flex flex-wrap gap-1.5">
            {(v.chips || STARTER_CHIPS).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  unlockAudio();
                  submitUtterance(chip);
                }}
                className="rounded-full border border-black/10 bg-white/75 px-2.5 py-1 text-[10.5px] font-medium text-[#24332a] hover:border-[#288f61]/55 hover:bg-[#e6f7ec] transition"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Fallback text input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              unlockAudio();
              submitUtterance(textInput);
              setTextInput('');
            }}
            className="flex gap-2 border-t border-black/8 bg-white/60 px-4 py-3"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={v.placeholder}
              className="flex-1 rounded-full border border-black/12 bg-white/90 px-3.5 py-2 text-xs text-[#111412] placeholder:text-[#667069] focus:outline-none focus:border-[#47CF92]"
            />
            <button
              type="submit"
              className="mint-cta flex h-8 w-8 items-center justify-center rounded-full shrink-0 self-center"
              aria-label="Send"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
