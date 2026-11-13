import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X } from 'lucide-react';
import { Message } from '../types';
import { speak } from '../services/voice';

type Phase = 'listening' | 'thinking' | 'speaking' | 'idle';

interface Props {
  open: boolean;
  onClose: () => void;
  onSend: (text: string) => void;
  messages: Message[];
  isStreaming: boolean;
}

const LABEL: Record<Phase, string> = {
  listening: 'Ouvindo…',
  thinking: 'Pensando…',
  speaking: 'Toque para interromper',
  idle: 'Microfone desligado',
};

export const VoiceMode: React.FC<Props> = ({ open, onClose, onSend, messages, isStreaming }) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [muted, setMuted] = useState(false);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const [level, setLevel] = useState(0);

  const recRef = useRef<any>(null);
  const stopSpeakRef = useRef<(() => void) | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const waitingRef = useRef(false);
  const lastCountRef = useRef(0);
  const phaseRef = useRef<Phase>('idle');
  const mutedRef = useRef(false);
  phaseRef.current = phase;
  mutedRef.current = muted;

  const ensureCtx = () => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      analyserRef.current = ctxRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
    }
    ctxRef.current.resume();
    return ctxRef.current;
  };

  const loop = () => {
    const a = analyserRef.current;
    if (a) {
      const buf = new Uint8Array(a.frequencyBinCount);
      a.getByteFrequencyData(buf);
      const avg = buf.reduce((s, v) => s + v, 0) / buf.length / 255;
      setLevel((l) => l * 0.7 + avg * 0.3);
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const startListening = () => {
    if (mutedRef.current) { setPhase('idle'); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setError('Seu navegador não reconhece voz. Use Chrome, Edge ou Safari.'); return; }
    try { recRef.current?.abort(); } catch { /* noop */ }
    const rec = new SR();
    rec.lang = 'pt-BR';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      setCaption((finalText + interim).trim());
    };
    rec.onerror = (e: any) => {
      if (e.error === 'not-allowed') setError('Permita o uso do microfone para conversar com a Ella.');
    };
    rec.onend = () => {
      const text = finalText.trim();
      if (text && phaseRef.current === 'listening') {
        setPhase('thinking');
        waitingRef.current = true;
        lastCountRef.current = messages.length;
        onSend(text);
      } else if (phaseRef.current === 'listening') {
        setTimeout(startListening, 250);
      }
    };
    recRef.current = rec;
    setCaption('');
    setPhase('listening');
    rec.start();
  };

  // Open / close lifecycle
  useEffect(() => {
    if (!open) return;
    setError('');
    setMuted(false);
    (async () => {
      try {
        const ctx = ensureCtx();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;
        ctx.createMediaStreamSource(stream).connect(analyserRef.current!);
      } catch {
        setError('Permita o uso do microfone para conversar com a Ella.');
      }
      rafRef.current = requestAnimationFrame(loop);
      startListening();
    })();
    return () => {
      cancelAnimationFrame(rafRef.current);
      try { recRef.current?.abort(); } catch { /* noop */ }
      stopSpeakRef.current?.();
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close();
      ctxRef.current = null;
      analyserRef.current = null;
      waitingRef.current = false;
      setPhase('idle');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // When Ella's reply finishes streaming, speak it.
  useEffect(() => {
    if (!open || !waitingRef.current || isStreaming) return;
    const last = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!last || messages.length <= lastCountRef.current) return;
    waitingRef.current = false;
    setCaption(last.content.slice(0, 220));
    setPhase('speaking');
    stopSpeakRef.current = speak(last.content, {
      onStart: (audio) => {
        const ctx = ensureCtx();
        try {
          const src = ctx.createMediaElementSource(audio);
          src.connect(analyserRef.current!);
          src.connect(ctx.destination);
        } catch { /* already wired */ }
      },
      onEnd: () => {
        stopSpeakRef.current = null;
        if (phaseRef.current === 'speaking') startListening();
      },
      onError: (e) => { setError(e.message); startListening(); },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, isStreaming, open]);

  const interrupt = () => {
    if (phase === 'speaking') { setPhase('listening'); stopSpeakRef.current?.(); }
  };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    mutedRef.current = m;
    if (m) { try { recRef.current?.abort(); } catch { /* noop */ } setPhase('idle'); }
    else startListening();
  };

  if (!open) return null;
  const scale = 1 + Math.min(level * 2.2, 0.45);

  return (
    <div className="voice-mode" role="dialog" aria-modal="true" aria-label="Modo de voz da Ella">
      <div className="voice-mode__top">
        <span className="voice-mode__brand">Ella Ribeiro · Voz</span>
      </div>

      <button type="button" className="voice-mode__stage" onClick={interrupt} aria-label={LABEL[phase]}>
        <div className={`voice-orb voice-orb--${phase}`} style={{ transform: `scale(${scale})` }}>
          <span className="voice-orb__layer voice-orb__layer--a" />
          <span className="voice-orb__layer voice-orb__layer--b" />
          <span className="voice-orb__layer voice-orb__layer--c" />
        </div>
      </button>

      <div className="voice-mode__caption" aria-live="polite">
        {error ? <span className="voice-mode__error">{error}</span> : caption || LABEL[phase]}
      </div>
      <div className="voice-mode__status">{LABEL[phase]}</div>

      <div className="voice-mode__controls">
        <button type="button" onClick={toggleMute} className={`voice-btn ${muted ? 'voice-btn--muted' : ''}`}
          aria-label={muted ? 'Ativar microfone' : 'Desativar microfone'}>
          {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>
        <button type="button" onClick={onClose} className="voice-btn voice-btn--close" aria-label="Sair do modo de voz">
          <X className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
