import { supabase } from '../integrations/supabase/client';

export const ELLA_VOICES = ['Isabela', 'Louise', 'Diego'] as const;
export type EllaVoice = (typeof ELLA_VOICES)[number];

export const getVoice = (): EllaVoice => {
  const v = localStorage.getItem('ella_voice') as EllaVoice | null;
  return v && ELLA_VOICES.includes(v) ? v : 'Isabela';
};
export const setVoice = (v: EllaVoice) => localStorage.setItem('ella_voice', v);

/** Splits long replies into sentence chunks so playback starts quickly. */
export function splitForSpeech(text: string, max = 280): string[] {
  const parts = text.replace(/\s+/g, ' ').match(/[^.!?\n]+[.!?]*/g) ?? [];
  const out: string[] = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > max && cur) { out.push(cur.trim()); cur = ''; }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export async function synthesize(text: string, voice = getVoice()): Promise<Blob> {
  const { data: s } = await supabase.auth.getSession();
  const token = s.session?.access_token;
  if (!token) throw new Error('Faça login para ouvir a Ella.');
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ella-tts`;
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      apikey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''),
    },
    body: JSON.stringify({ text, voice }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.error || 'A voz da Ella está indisponível agora.');
  }
  return r.blob();
}

/** Plays text sentence by sentence, prefetching the next chunk. Returns a stop fn. */
export function speak(
  text: string,
  hooks: { onStart?: (a: HTMLAudioElement) => void; onEnd?: () => void; onError?: (e: Error) => void } = {}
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
  return () => { stopped = true; audio?.pause(); hooks.onEnd?.(); };
}
