// @ts-nocheck
/** Time controls, personalities, themes, openings and original puzzles. */
import { botById } from "./bots.mjs";

export const CONTROLS = {
  bullet: { id: "bullet", label: "Bullet", initial: 60_000, increment: 0 },
  blitz: { id: "blitz", label: "Blitz", initial: 180_000, increment: 2_000 },
  rapid: { id: "rapid", label: "Rapid", initial: 600_000, increment: 0 },
  unlimited: { id: "unlimited", label: "Unlimited", initial: null, increment: 0 },
};

export const PERSONALITIES = {
  classic: { id: "classic", name: "Classic", elo: null, skill: 20, limit: false, multipv: 1, note: "Stockfish at full strength." },
  teacher: { id: "teacher", name: "Teacher", elo: 1100, skill: 6, limit: true, multipv: 1, note: "Leaves room to learn." },
  hunter: { id: "hunter", name: "Hunter", elo: 1700, skill: 14, limit: true, multipv: 3, note: "Takes material when the eval stays close." },
  stone: { id: "stone", name: "Stone", elo: 1500, skill: 12, limit: true, multipv: 3, note: "Prefers the quiet line among the best." },
  spark: { id: "spark", name: "Spark", elo: 800, skill: 2, limit: true, multipv: 1, note: "Fast and loose." },
};

export const THEMES = {
  diagram: { id: "diagram", name: "Diagram", light: "#f0d8b2", dark: "#b58963", ink: "#111111", accent: "#f4efe4" },
  night: { id: "night", name: "Night", light: "#24302a", dark: "#101614", ink: "#efe7d6", accent: "#c6a15b" },
  paper: { id: "paper", name: "Paper", light: "#efe7d6", dark: "#b3a894", ink: "#1a1408", accent: "#1a2420" },
  tide: { id: "tide", name: "Tide", light: "#1a3a40", dark: "#0e2428", ink: "#d7fff4", accent: "#78ffe2" },
  ember: { id: "ember", name: "Ember", light: "#3a241c", dark: "#1a100e", ink: "#f3e6d8", accent: "#e07040" },
  snow: { id: "snow", name: "Snow", light: "#f4f7f8", dark: "#c5d0d6", ink: "#1c2428", accent: "#3d6f8a" },
};

/** Book lines the trainee must play. Moves alternate, starting with White. */
export const OPENINGS = [
  { id: "italian", name: "Italian Game", nameSv: "Italienskt parti", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4"] },
  { id: "queens-gambit", name: "Queen's Gambit", nameSv: "Drottninggambit", moves: ["d4", "d5", "c4"] },
  { id: "sicilian", name: "Sicilian Defense", nameSv: "Sicilianskt försvar", moves: ["e4", "c5", "Nf3", "d6"] },
];

/**
 * Original drill positions, not copied from a puzzle book.
 * `moves` is the full solution in SAN, starting with the side to move.
 */
export const PUZZLES = [
  {
    id: "back-rank",
    name: "Back rank",
    fen: "6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1",
    moves: ["Ra8"],
  },
  {
    id: "queen-corner",
    name: "Queen and king",
    fen: "7k/6Q1/6K1/8/8/8/8/8 w - - 0 1",
    moves: ["Qg8"],
  },
  {
    id: "knight-fork",
    name: "Knight fork",
    fen: "4k3/8/8/8/8/n7/8/R3K3 b - - 0 1",
    moves: ["Nc2"],
  },
  {
    id: "queen-side",
    name: "Queen mate",
    fen: "k7/2Q5/1K6/8/8/8/8/8 w - - 0 1",
    moves: ["Qc8"],
  },
  {
    id: "quiet-queen",
    name: "Corner queen",
    fen: "6k1/4Q3/6K1/8/8/8/8/8 w - - 0 1",
    moves: ["Qe8"],
  },
];

export function controlById(id) {
  return CONTROLS[id] ?? CONTROLS.blitz;
}

export function personalityById(id) {
  return PERSONALITIES[id] ?? PERSONALITIES.classic;
}

export function goCommand(controlId) {
  if (controlId === "bullet") return "go movetime 200";
  if (controlId === "blitz") return "go movetime 500";
  if (controlId === "rapid") return "go movetime 1200";
  return "go depth 12";
}

export function optionCommands(personality) {
  const bot = typeof personality === "string" ? botById(personality) : null;
  const p = bot ?? personalityById(personality?.id ?? personality);
  const lines = [`setoption name MultiPV value ${p.multipv}`];
  if (p.limit && p.elo) {
    lines.push("setoption name UCI_LimitStrength value true", `setoption name UCI_Elo value ${p.elo}`);
  } else {
    lines.push("setoption name UCI_LimitStrength value false", `setoption name Skill Level value ${p.skill}`);
  }
  return lines;
}
