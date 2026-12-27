// @ts-nocheck
export const BOARDS = [
  { id: "classic", name: "Classic Brown", light: "#f0d8b2", dark: "#b58963", highlight: "#f3e07a", last: "rgba(20,16,8,0.16)", frame: "#6d4c33", background: "#1a140e" },
  { id: "tournament", name: "Tournament Green", light: "#eeeed2", dark: "#769656", highlight: "#f6f669", last: "rgba(0,0,0,0.12)", frame: "#3d5228", background: "#121610" },
  { id: "obsidian", name: "Obsidian", light: "#6b6770", dark: "#2a272c", highlight: "#d7c4ff", last: "rgba(255,255,255,0.12)", frame: "#111111", background: "#0c0c0e" },
  { id: "marble", name: "Marble", light: "#f4f1ea", dark: "#c4b8a5", highlight: "#efe2b0", last: "rgba(80,60,30,0.12)", frame: "#8c7b66", background: "#2a241c" },
  { id: "crystal", name: "Crystal", light: "#d7f6ff", dark: "#7ec8e3", highlight: "#fff4b0", last: "rgba(0,40,60,0.12)", frame: "#3a7d96", background: "#102028" },
  { id: "midnight", name: "Midnight", light: "#3d4c6b", dark: "#1b2438", highlight: "#8ecaff", last: "rgba(255,255,255,0.1)", frame: "#0e1422", background: "#070b14" },
  { id: "neon", name: "Neon", light: "#243044", dark: "#121820", highlight: "#39ffb0", last: "rgba(57,255,176,0.18)", frame: "#39ffb0", background: "#070a0c" },
  { id: "walnut", name: "Walnut", light: "#e6c39a", dark: "#8a5a34", highlight: "#ffe08a", last: "rgba(40,20,8,0.16)", frame: "#5a3418", background: "#1c120c" },
  { id: "jarvis", name: "JARVIS Blue", light: "#d5e4f2", dark: "#3e6d93", highlight: "#9ad7ff", last: "rgba(0,20,40,0.14)", frame: "#16324a", background: "#0c1824" },
  { id: "minimal", name: "Minimal", light: "#ffffff", dark: "#d9d9d6", highlight: "#111111", last: "rgba(0,0,0,0.08)", frame: "#111111", background: "#f4f4f2" },
];

export const PIECE_SETS = [
  { id: "diagram", name: "Diagram", note: "Cburnett set, public domain. Matches the reference board." },
  { id: "atlas", name: "Atlas", note: "Original filled silhouettes." },
  { id: "contour", name: "Contour", note: "Original outline silhouettes." },
  { id: "inlay", name: "Inlay", note: "Original two-tone silhouettes." },
  { id: "letter", name: "Letter", note: "Original typographic pieces." },
  { id: "pixel", name: "Pixel", note: "Original pixel pieces." },
];

export const DEFAULT_ALLOW = {
  brilliant: true,
  rook: true,
  queen: true,
  mate: true,
  smothered: true,
  underpromotion: true,
  "back-rank": true,
  comeback: true,
  checkmate: true,
  streak: true,
};

export function emptyLook() {
  return {
    id: "default",
    name: "Classic desk",
    board: "classic",
    pieces: "diagram",
    intensity: 0.7,
    sounds: true,
    slow: false,
    allow: { ...DEFAULT_ALLOW },
  };
}

export function boardById(id) {
  return BOARDS.find((board) => board.id === id) ?? BOARDS[0];
}

export function rememberLook(list, look) {
  const id = look.id && look.id !== "default" ? look.id : `look-${(list?.length ?? 0) + 1}`;
  const next = { ...emptyLook(), ...look, id, allow: { ...DEFAULT_ALLOW, ...look.allow } };
  return [next, ...(list ?? []).filter((item) => item.id !== id)].slice(0, 12);
}

export function applyLook(list, id) {
  return (list ?? []).find((item) => item.id === id) ?? emptyLook();
}
