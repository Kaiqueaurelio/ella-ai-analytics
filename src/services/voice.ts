import { api } from './api';

export const ELLA_VOICES = ['Isabela', 'Louise', 'Diego'] as const;
export type EllaVoice = (typeof ELLA_VOICES)[number];

export const getVoice = (): EllaVoice => {
  const v = localStorage.getItem('ella_voice') as EllaVoice | null;
  return v && ELLA_VOICES.includes(v) ? v : 'Isabela';
};
export const setVoice = (v: EllaVoice) => localStorage.setItem('ella_voice', v);

/** Divide respostas longas em frases para a fala começar rápido. */
export function splitForSpeech(text: string, max = 280): string[] {
  const clean = text.replace(/```[\s\S]*?```/g, ' ').replace(/[#*_`>\[\]()|~-]+/g, ' ');
  const parts = clean.replace(/\s+/g, ' ').match(/[^.!?\n]+[.!?]*/g) ?? [];
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > max && cur) {
      out.push(cur.trim());
      cur = '';
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}

export async function synthesize(text: string, voice = getVoice()): Promise<Blob> {
  return api.synthesizeSpeech(text, voice);
}

/** Fala frase a frase com a voz real (NVIDIA Magpie via backend). */
export function speak(
  text: string,
  hooks: { onStart?: (a: HTMLAudioElement) => void; onEnd?: () => void; onError?: (e: Error) => void } = {},
): () => void {
  let stopped = false;
  let audio: HTMLAudioElement | null = null;
  const chunks = splitForSpeech(text);
  (async () => {
    try {
      let next = chunks.length ? synthesize(chunks[0]) : null;
      for (let i = 0; i < chunks.length && !stopped; i++) {
        const blob = await next!;
        next = i + 1 < chunks.length ? synthesize(chunks[i + 1]) : null;
        if (stopped) break;
        const src = URL.createObjectURL(blob);
        audio = new Audio(src);
        hooks.onStart?.(audio);
        await new Promise<void>((res) => {
          audio!.onended = () => res();
          audio!.onerror = () => res();
          audio!.play().catch(() => res());
        });
        URL.revokeObjectURL(src);
      }
      if (!stopped) hooks.onEnd?.();
    } catch (e) {
      if (!stopped) hooks.onError?.(e as Error);
    }
  })();
  return () => {
    stopped = true;
    audio?.pause();
    hooks.onEnd?.();
  };
}
