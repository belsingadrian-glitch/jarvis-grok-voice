// @ts-nocheck
/** Original celebration scripts. No licensed footage, voice, or badge artwork. */

const COPY = {
  en: {
    brilliant: "That is the move the quiet line missed.",
    rook: "One rook, offered. The count moves.",
    queen: "The queen is given up. Only the tactics remain.",
    smothered: "The king has no air.",
    underpromotion: "Not a queen. A smaller piece decides it.",
    "back-rank": "The last rank closes.",
    comeback: "The position turned.",
    checkmate: "Checkmate.",
    streak: "Another win on the streak.",
  },
  sv: {
    brilliant: "Det var draget den lugna varianten missade.",
    rook: "Ett torn offras. Räknaren går upp.",
    queen: "Damen ges bort. Bara taktiken är kvar.",
    smothered: "Kungen får ingen luft.",
    underpromotion: "Inte en dam. En mindre pjäs avgör.",
    "back-rank": "Sista raden stängs.",
    comeback: "Ställningen vände.",
    checkmate: "Schackmatt.",
    streak: "En vinst till i sviten.",
  },
};

const TONES = {
  brilliant: [{ freq: 523, dur: 0.12 }, { freq: 659, dur: 0.12 }, { freq: 784, dur: 0.18 }, { freq: 1046, dur: 0.22 }],
  rook: [{ freq: 196, dur: 0.16 }, { freq: 294, dur: 0.12 }, { freq: 392, dur: 0.2 }],
  queen: [{ freq: 349, dur: 0.14 }, { freq: 440, dur: 0.14 }, { freq: 523, dur: 0.22 }],
  mate: [{ freq: 440, dur: 0.1 }, { freq: 554, dur: 0.1 }, { freq: 659, dur: 0.24 }],
};

export function celebrationFor(kind, options = {}) {
  const allow = options.allow ?? {};
  if (options.enabled === false || allow[kind] === false) return null;
  if (!kind) return null;
  const lang = options.lang === "sv" ? "sv" : "en";
  const intensity = options.reduced ? 0 : Math.max(0, Math.min(1, options.intensity ?? 0.7));
  if (intensity === 0 && options.reduced) {
    return {
      id: `${kind}-still`,
      kind,
      title: COPY[lang][kind] ?? kind,
      line: COPY[lang][kind] ?? "",
      durationMs: 0,
      skippable: true,
      blocksInput: false,
      blocksClock: false,
      particles: 0,
      zoom: 1,
      slow: false,
      sound: null,
      commentator: false,
    };
  }
  const soundKind = kind === "rook" || kind === "queen" ? kind : kind === "brilliant" ? "brilliant" : "mate";
  return {
    id: `${kind}-${options.nonce ?? "now"}`,
    kind,
    title: kind === "rook" ? "+1 ROOK SACRIFICE" : kind === "brilliant" ? "!!" : COPY[lang][kind] ?? kind,
    line: COPY[lang][kind] ?? "",
    durationMs: Math.round(900 + intensity * 1400),
    skippable: true,
    blocksInput: false,
    blocksClock: false,
    particles: Math.round(intensity * (kind === "brilliant" ? 28 : 16)),
    zoom: 1 + intensity * (kind === "checkmate" || kind === "brilliant" || kind === "rook" ? 0.08 : 0.04),
    slow: Boolean(options.slow && kind === "brilliant"),
    sound: options.sounds === false ? null : TONES[soundKind],
    commentator: kind === "rook" && intensity > 0,
    badge: kind === "brilliant" ? { color: "#1fc8c0", marks: "!!" } : null,
  };
}

export function startEffect(effect, now) {
  if (!effect) return null;
  return { ...effect, started: now, cancelled: false };
}

export function cancelEffect(effect, now) {
  if (!effect || effect.cancelled) return effect ?? null;
  return { ...effect, cancelled: true, cancelledAt: now, blocksInput: false };
}

export function effectActive(effect, now) {
  if (!effect || effect.cancelled || !effect.durationMs) return false;
  return now - effect.started < effect.durationMs;
}

export function particleHint(effect) {
  if (!effect || effect.cancelled) return { count: 0, color: "#1fc8c0" };
  const color = effect.kind === "brilliant" ? "#1fc8c0" : effect.kind === "rook" ? "#e07040" : "#f4efe4";
  return { count: effect.particles, color, source: "jarvis-chess" };
}
