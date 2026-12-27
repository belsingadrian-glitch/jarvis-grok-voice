import { useServerFn } from "@tanstack/react-start";
import { AudioLines, Brain, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { speakLine } from "@/lib/jarvis/speak";

const BRAINS = [
  { id: "grok", name: "Grok", note: "Online chat. Unchanged." },
  { id: "gemini", name: "Gemini", note: "Online chat. Unchanged." },
  { id: "ollama", name: "Ollama", note: "Offline brain. Text only." },
] as const;

const LANGUAGES = [
  { id: "en", label: "English" },
  { id: "sv", label: "Swedish" },
] as const;

type VoiceDesk = {
  voices: { id: string; tone: string }[];
  online: boolean;
};

export function VoicePanel({ desk }: { desk: VoiceDesk }) {
  const speak = useServerFn(speakLine);
  const [brain, setBrain] = useState<(typeof BRAINS)[number]["id"]>("grok");
  const [voiceId, setVoiceId] = useState("leo");
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]["id"]>("en");
  const [text, setText] = useState("[warm] At your service. The line is ready.");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [spoken, setSpoken] = useState("");
  const [status, setStatus] = useState(desk.online ? "Grok voice is ready." : "No online voice in this preview. Lines stay text.");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [tone, setTone] = useState<"ok" | "warn">("ok");

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  async function onSpeak() {
    if (busy) return;
    setBusy(true);
    setTone("ok");
    window.dispatchEvent(new CustomEvent("jarvis-speech", { detail: { active: true } }));
    try {
      if (offline || brain === "ollama") {
        setSpoken(text.trim());
        setStatus(brain === "ollama"
          ? "Ollama is the offline brain. This reply stays text. The online voice is not used."
          : "Offline. The previous online voice is not called. The line stays text.");
        setTone("warn");
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
        return;
      }
      const result = await speak({ data: { text, voiceId, language } });
      setSpoken(result.spoken);
      if (!result.ok) {
        setStatus(result.error);
        setTone("warn");
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
        return;
      }
      const bytes = Uint8Array.from(atob(result.audio), (char) => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: result.contentType }));
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(url);
      setStatus(`Spoken with ${voiceId}. The ${brainLabel(brain)} brain did not speak.`);
      const player = new Audio(url);
      player.play().catch(() => setStatus("Audio is ready. Press play if the browser blocked it."));
    } catch (error) {
      setTone("warn");
      setStatus(error instanceof Error ? error.message : "The voice could not speak.");
    } finally {
      window.dispatchEvent(new CustomEvent("jarvis-speech", { detail: { active: false } }));
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium tracking-wide text-muted uppercase">
          <Brain className="size-4" aria-hidden />
          Brain
        </h2>
        {BRAINS.map((item) => {
          const on = brain === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => setBrain(item.id)}
              className={`min-h-11 rounded-card border px-4 py-3 text-left ${on ? "border-accent bg-raised text-fg" : "border-line bg-surface text-fg"}`}
            >
              <span className="block font-display text-2xl leading-none">{item.name}</span>
              <span className="mt-2 block text-sm leading-snug text-muted">{item.note}</span>
            </button>
          );
        })}
      </div>
      <form
        className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5"
        onSubmit={(event) => {
          event.preventDefault();
          void onSpeak();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-muted">
            Voice
            <select value={voiceId} onChange={(event) => setVoiceId(event.target.value)} className="h-12 rounded-xl border border-line bg-bg px-3 text-base text-fg">
              {desk.voices.map((voice) => (
                <option key={voice.id} value={voice.id}>{voice.id} · {voice.tone}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Language
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as (typeof LANGUAGES)[number]["id"])}
              className="h-12 rounded-xl border border-line bg-bg px-3 text-base text-fg"
            >
              {LANGUAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
        </div>
        {language === "sv" ? (
          <p className="text-sm leading-relaxed text-muted">Swedish uses automatic detection. The line stays as written.</p>
        ) : null}
        <label className="flex flex-col gap-2 text-sm text-muted">
          Line from the brain
          <textarea value={text} maxLength={400} onChange={(event) => setText(event.target.value)} className="min-h-32 resize-y rounded-xl border border-line bg-bg px-3 py-3 text-base leading-relaxed text-fg" />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" aria-pressed={offline} onClick={() => setOffline((value) => !value)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm text-fg">
            <WifiOff className="size-4" aria-hidden />
            {offline ? "Offline — text only" : "Online voice"}
          </button>
          <button type="submit" disabled={busy || !text.trim()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-base font-medium text-accent-ink disabled:opacity-50">
            <AudioLines className="size-4" aria-hidden />
            {busy ? "Speaking…" : "Speak this line"}
          </button>
        </div>
        <p className={tone === "warn" ? "text-sm leading-relaxed text-accent" : "text-sm leading-relaxed text-muted"} role="status">{status}</p>
        {spoken ? <p className="rounded-xl border border-line bg-bg px-4 py-3 text-base leading-relaxed text-fg">{spoken}</p> : null}
        {audioUrl ? <audio className="w-full" controls src={audioUrl} /> : null}
      </form>
    </section>
  );
}

function brainLabel(id: (typeof BRAINS)[number]["id"]) {
  return BRAINS.find((item) => item.id === id)?.name ?? id;
}
