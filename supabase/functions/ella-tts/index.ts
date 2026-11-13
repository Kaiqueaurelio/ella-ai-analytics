import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const TTS_URL =
  "https://877104f7-e885-42b9-8de8-f6e4c6303969.invocation.api.nvcf.nvidia.com/v1/audio/synthesize";
const VOICES = ["Isabela", "Louise", "Diego"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (b: unknown, s: number) =>
    new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Faça login para ouvir a Ella." }, 401);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data, error } = await sb.auth.getUser();
    if (error || !data.user) return json({ error: "Sessão expirada." }, 401);

    const { text, voice } = await req.json();
    const clean = String(text ?? "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#*_`>\[\]()|~-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1500);
    if (!clean) return json({ error: "Texto vazio." }, 400);
    const v = VOICES.includes(voice) ? voice : "Isabela";

    const form = new FormData();
    form.set("text", clean);
    form.set("language", "pt-BR");
    form.set("voice", `Magpie-Multilingual.PT-BR.${v}`);
    form.set("encoding", "LINEAR_PCM");
    form.set("sample_rate_hz", "22050");
    const r = await fetch(TTS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${Deno.env.get("NVIDIA_TTS_API_KEY")}` },
      body: form,
    });
    if (!r.ok) {
      console.error("tts", r.status, await r.text());
      return json({ error: "A voz da Ella está indisponível agora." }, 502);
    }
    return new Response(r.body, { headers: { ...cors, "Content-Type": "audio/wav" } });
  } catch (e) {
    console.error(e);
    return json({ error: "Falha ao gerar a voz." }, 500);
  }
});
