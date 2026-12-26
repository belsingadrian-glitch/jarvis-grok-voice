// @ts-nocheck
/** Atmosphere presets and device payloads. Nothing here opens a socket or plays a file. */

export const STYLES = {
  dry: { id: "dry", humor: "dry", length: "short", tone: "calm" },
  warm: { id: "warm", humor: "light", length: "medium", tone: "warm" },
  terse: { id: "terse", humor: "none", length: "short", tone: "direct" },
  tutor: { id: "tutor", humor: "none", length: "medium", tone: "patient" },
};

export const ATMOSPHERES = {
  focus: { id: "focus", tone: "terse", motion: "still", density: 0.35, palette: ["#101614", "#c6a15b", "#efe7d6"], lights: { color: "#c6a15b", brightness: 0.25 }, sound: "tick" },
  relax: { id: "relax", tone: "warm", motion: "drift", density: 0.55, palette: ["#0e2428", "#78ffe2", "#d7fff4"], lights: { color: "#78ffe2", brightness: 0.3 }, sound: "soft" },
  night: { id: "night", tone: "dry", motion: "pulse", density: 0.2, palette: ["#101614", "#24302a", "#efe7d6"], lights: { color: "#24302a", brightness: 0.15 }, sound: "none" },
  ember: { id: "ember", tone: "warm", motion: "pulse", density: 0.45, palette: ["#1a100e", "#e07040", "#f3e6d8"], lights: { color: "#e07040", brightness: 0.4 }, sound: "low" },
};

export const SOUND_CUES = {
  tick: { id: "tick", steps: [{ type: "square", hz: 880, ms: 40, gain: 0.04 }] },
  soft: { id: "soft", steps: [{ type: "sine", hz: 220, ms: 480, gain: 0.05 }] },
  low: { id: "low", steps: [{ type: "sine", hz: 110, ms: 700, gain: 0.04 }] },
  none: { id: "none", steps: [] },
  confirm: { id: "confirm", steps: [{ type: "sine", hz: 660, ms: 70, gain: 0.05 }, { type: "sine", hz: 880, ms: 90, gain: 0.05 }] },
};

export function conversationStyle(id) {
  return { ...STYLES[id] ?? STYLES.dry };
}

export function toneFor(text) {
  const raw = String(text ?? "");
  if (raw.includes("?")) return "tutor";
  if (raw.split(/\s+/).filter(Boolean).length > 40) return "terse";
  if (/\b(thanks|tack|please|snälla)\b/i.test(raw)) return "warm";
  return "dry";
}

export function atmosphere(id) {
  const preset = ATMOSPHERES[id] ?? ATMOSPHERES.focus;
  return {
    id: preset.id,
    style: conversationStyle(preset.tone),
    lights: { ...preset.lights, transport: "payload-only" },
    sound: SOUND_CUES[preset.sound] ?? SOUND_CUES.none,
    particles: {
      suggestedCount: 25000,
      palette: preset.palette,
      motion: preset.motion,
      density: preset.density,
    },
  };
}

export function soundCue(id) {
  return SOUND_CUES[id] ?? null;
}

/** Payload builders for adapters the host may own. This module never sends them. */
export function rgbAdapter(name, spec = {}) {
  const color = hex(spec.color ?? "#78ffe2");
  const brightness = clamp(spec.brightness ?? 0.4);
  const transport = "payload-only";
  if (name === "wled") {
    return { adapter: "wled", transport, body: { on: brightness > 0, bri: Math.round(brightness * 255), seg: [{ col: [color.r, color.g, color.b] }] } };
  }
  if (name === "hue") {
    return { adapter: "hue", transport, body: { on: brightness > 0, bri: Math.round(brightness * 254) } };
  }
  if (name === "openrgb") {
    return { adapter: "openrgb", transport, body: { mode: "direct", color: color.hex } };
  }
  return null;
}

function hex(value) {
  const match = String(value).match(/^#?([0-9a-f]{6})$/i);
  const raw = match ? match[1] : "78ffe2";
  return {
    hex: `#${raw.toLowerCase()}`,
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  };
}

function clamp(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}
