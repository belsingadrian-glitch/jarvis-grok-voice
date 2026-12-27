// @ts-nocheck
/** Original motion timings. Inspired by broadcast chess, not a copy of any product's sequence. */

export function motionPlan({ intensity = 0.7, reduced = false } = {}) {
  if (reduced || intensity <= 0) {
    return { moveMs: 0, captureMs: 0, spring: "linear", particles: 0, zoom: 1, barMs: 0 };
  }
  const t = Math.max(0, Math.min(1, intensity));
  return {
    moveMs: Math.round(90 + t * 220),
    captureMs: Math.round(140 + t * 180),
    spring: "cubic-bezier(0.22, 0.8, 0.24, 1)",
    particles: Math.round(t * 24),
    zoom: 1 + t * 0.06,
    barMs: Math.round(280 + t * 320),
  };
}

export function squarePoint(square, orientation = "w") {
  const file = "abcdefgh".indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  if (file < 0 || rank < 0 || rank > 7) return null;
  const x = orientation === "w" ? file : 7 - file;
  const y = orientation === "w" ? 7 - rank : rank;
  return { x, y, left: x * 12.5, top: y * 12.5 };
}
