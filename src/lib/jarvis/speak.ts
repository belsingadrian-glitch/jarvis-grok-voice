import { createServerFn } from "@tanstack/react-start";
import { GROK_TTS, GROK_VOICES, grokLanguage, mapCues, speechRequest } from "./groktts.mjs";

const LIMIT = 400;

export const voiceDesk = createServerFn({ method: "GET" }).handler(async () => ({
  voices: GROK_VOICES,
  online: Boolean(process.env.XAI_API_KEY),
}));

export const speakLine = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const data = (input ?? {}) as { text?: string; voiceId?: string; language?: string };
    const text = String(data.text ?? "").trim().slice(0, LIMIT);
    if (!text) throw new Error("Write a line first.");
    const voiceId = GROK_VOICES.some((voice) => voice.id === data.voiceId) ? String(data.voiceId) : "leo";
    return { text, voiceId, language: grokLanguage(data.language) };
  })
  .handler(async ({ data }) => {
    const spoken = mapCues(data.text);
    if (!spoken) return { ok: false as const, spoken: "", error: "Nothing left to speak after the cues were read." };
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return { ok: false as const, spoken, offline: true as const, error: "Online voice is unavailable. The line stays text." };
    }
    const res = await fetch(GROK_TTS, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(speechRequest(spoken, { voice: data.voiceId, language: data.language, codec: "mp3" })),
    });
    if (!res.ok) {
      return { ok: false as const, spoken, error: "Grok could not speak that line. It stays text." };
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > 1_500_000) {
      return { ok: false as const, spoken, error: "That line was too long to play here." };
    }
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return { ok: true as const, spoken, audio: btoa(binary), contentType: res.headers.get("content-type") || "audio/mpeg" };
  });
