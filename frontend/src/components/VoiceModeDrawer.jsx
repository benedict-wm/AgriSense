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
import { getSpeechLocale } from '../i18n/languages';
import { useSpeechReadout } from '../hooks/useSpeechReadout';
import { processVoiceInput } from '../utils/voiceAssistant';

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
  open,
  onClose,
  langCode,
  result,
  form,
  onVoiceAction,
}) {
  const [phase, setPhase] = useState('idle'); // idle | listening | thinking | speaking
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastUserText, setLastUserText] = useState('');
  const [reply, setReply] = useState('');
  const [muted, setMuted] = useState(false);
  const [continuous, setContinuous] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [micError, setMicError] = useState('');

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRafRef = useRef(null);
  const volumeRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const transcriptBufRef = useRef('');
  const continuousRef = useRef(false);
  continuousRef.current = continuous;

  const { speak, stop: stopTts, supported: ttsSupported } = useSpeechReadout();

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
      setMicError('Mic access blocked — you can type or tap a chip below.');
    }
  }, []);

  const cleanupListening = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore already stopped
    }
    recognitionRef.current = null;
    stopMicMeter();
  }, [stopMicMeter]);

  const startListeningRef = useRef(null);

  const submitUtterance = useCallback(
    (text) => {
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

      setTimeout(() => {
        const { reply: ans, action } = processVoiceInput(clean, { form, result, langCode });
        setReply(ans);
        if (action && onVoiceAction) onVoiceAction(action);

        if (!muted && ttsSupported) {
          setPhase('speaking');
          speak(ans, langCode, {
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
      }, 320);
    },
    [cleanupListening, form, result, langCode, onVoiceAction, muted, ttsSupported, speak, srSupported]
  );

  const startListening = useCallback(() => {
    setMicError('');
    stopTts();
    cleanupListening();

    if (!srSupported) {
      setMicError('Browser speech input unavailable — tap a chip or type below.');
      return;
    }

    transcriptBufRef.current = '';
    setLiveTranscript('');
    setPhase('listening');
    startMicMeter();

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
      if (ev.error === 'not-allowed') setMicError('Microphone permission denied.');
      cleanupListening();
      setPhase('idle');
    };

    rec.onend = () => {
      stopMicMeter();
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
      setPhase('idle');
    }
  }, [cleanupListening, langCode, srSupported, startMicMeter, stopMicMeter, stopTts, submitUtterance]);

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
      ? 'Listening…'
      : phase === 'thinking'
      ? 'Thinking…'
      : phase === 'speaking'
      ? 'Speaking · tap orb to interrupt'
      : 'Tap orb to speak';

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
          {/* Compact header */}
          <div className="flex items-center justify-between px-4 pt-4 pb-1">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${phase === 'listening' ? 'bg-[#47CF92] animate-pulse' : phase === 'speaking' ? 'bg-[#288f61]' : 'bg-[#111412]/30'}`} />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#288f61]">
                AGRISENSE Voice · {getSpeechLocale(langCode)}
              </span>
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
                Stop &amp; Send
              </button>
            )}
            {reply && phase !== 'listening' && (
              <button
                type="button"
                onClick={() => {
                  if (muted || !ttsSupported) return;
                  setPhase('speaking');
                  speak(reply, langCode, { onDone: () => setPhase('idle') });
                }}
                className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-[#111412] hover:border-[#288f61]/45"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Replay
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
              Hands-Free {continuous ? 'On' : 'Off'}
            </button>
          </div>

          {/* Live streaming caption / answer */}
          {(liveTranscript || lastUserText || reply || micError) && (
            <div className="mx-4 mb-3 rounded-2xl border border-black/8 bg-white/80 p-3 space-y-1.5 max-h-36 overflow-y-auto">
              {micError && <p className="text-[11px] text-amber-700">{micError}</p>}
              {(liveTranscript || lastUserText) && (
                <p className="text-[11px] text-[#444A46]">
                  <strong className="text-[#111412]">You:</strong>{' '}
                  {liveTranscript || lastUserText}
                </p>
              )}
              {reply && (
                <p className="text-xs text-[#111412] leading-relaxed">
                  <strong className="text-[#288f61]">AGRISENSE:</strong> {reply}
                </p>
              )}
            </div>
          )}

          {/* Compact quick-ask starter chips */}
          <div className="px-4 pb-3 flex flex-wrap gap-1.5">
            {STARTER_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => submitUtterance(chip)}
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
              submitUtterance(textInput);
              setTextInput('');
            }}
            className="flex gap-2 border-t border-black/8 bg-white/60 px-4 py-3"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Ask or say “Set location to Pune”…"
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
