// @ts-nocheck
import { Chess } from "chess.js";
import { PUZZLES } from "./content.mjs";

/** Public opening names and the moves that define them. Weights are local, not a copied book dump. */
export const LINES = [
  { id: "italian", name: "Italian Game", nameSv: "Italienskt parti", sans: ["e4", "e5", "Nf3", "Nc6", "Bc4"], weight: 8 },
  { id: "ruy", name: "Ruy Lopez", nameSv: "Spanskt parti", sans: ["e4", "e5", "Nf3", "Nc6", "Bb5"], weight: 9 },
  { id: "scotch", name: "Scotch Game", nameSv: "Skotskt parti", sans: ["e4", "e5", "Nf3", "Nc6", "d4"], weight: 5 },
  { id: "sicilian", name: "Sicilian Defense", nameSv: "Sicilianskt försvar", sans: ["e4", "c5", "Nf3", "d6"], weight: 10 },
  { id: "french", name: "French Defense", nameSv: "Franskt försvar", sans: ["e4", "e6", "d4"], weight: 6 },
  { id: "caro", name: "Caro-Kann", nameSv: "Caro-Kann", sans: ["e4", "c6", "d4"], weight: 5 },
  { id: "queens-gambit", name: "Queen's Gambit", nameSv: "Drottninggambit", sans: ["d4", "d5", "c4"], weight: 8 },
  { id: "london", name: "London System", nameSv: "London", sans: ["d4", "Nf6", "Bf4"], weight: 4 },
  { id: "english", name: "English Opening", nameSv: "Engelskt parti", sans: ["c4", "e5", "Nc3"], weight: 4 },
  { id: "kings-indian", name: "King's Indian setup", nameSv: "Kungsindiskt upplägg", sans: ["d4", "Nf6", "c4", "g6"], weight: 6 },
];

export function sansFromPgn(pgn) {
  return String(pgn ?? "")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .split(/\s+/)
    .filter((token) => token && !/^\d+\.+$/.test(token) && !["*", "1-0", "0-1", "1/2-1/2"].includes(token));
}

export function exploreOpenings(sans, lang = "en") {
  const played = sans ?? [];
  const matches = [];
  const next = new Map();
  for (const line of LINES) {
    const same = played.every((san, index) => line.sans[index] === san);
    if (!same) continue;
    const name = lang === "sv" ? line.nameSv : line.name;
    matches.push({ id: line.id, name, ply: played.length, complete: played.length >= line.sans.length, weight: line.weight });
    const upcoming = line.sans[played.length];
    if (upcoming) next.set(upcoming, (next.get(upcoming) ?? 0) + line.weight);
  }
  const continuations = [...next.entries()]
    .map(([san, weight]) => ({ san, weight }))
    .sort((a, b) => b.weight - a.weight);
  return { matches, continuations, title: matches[0]?.name ?? (lang === "sv" ? "Ingen bokträff" : "No book match") };
}

/** White-point-of-view centipawns. `color` is the side that just played. */
export function classifyMove(prevWhite, nextWhite, color = "w") {
  if (prevWhite == null || nextWhite == null) return { kind: "unknown", loss: 0 };
  const loss = color === "b" ? nextWhite - prevWhite : prevWhite - nextWhite;
  const kind = loss >= 300 ? "blunder" : loss >= 100 ? "mistake" : loss >= 50 ? "inaccuracy" : "ok";
  return { kind, loss: Math.round(loss) };
}

export function explainMove({ san, prevWhite, nextWhite, color = "w", lang = "en" }) {
  const rated = classifyMove(prevWhite, nextWhite, color);
  const word = {
    en: { blunder: "blunder", mistake: "mistake", inaccuracy: "inaccuracy", ok: "fine" },
    sv: { blunder: "blunder", mistake: "misstag", inaccuracy: "slarv", ok: "okej" },
  }[lang === "sv" ? "sv" : "en"];
  const label = word[rated.kind];
  const text = lang === "sv"
    ? `${san} är ${label}. Sidan som drog tappade ungefär ${Math.max(0, rated.loss)} centipawn.`
    : `${san} is ${label}. The side that moved lost about ${Math.max(0, rated.loss)} centipawns.`;
  return { ...rated, san, text };
}

export function reviewGame(points, lang = "en") {
  const notes = [];
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    const note = explainMove({
      san: point.san,
      prevWhite: points[index - 1].cp,
      nextWhite: point.cp,
      color: point.color,
      lang,
    });
    if (note.kind !== "ok" && note.kind !== "unknown") notes.push({ ply: point.ply ?? index, ...note });
  }
  return {
    notes,
    graph: points.map((point, index) => ({ ply: point.ply ?? index, cp: point.cp, san: point.san ?? "" })),
  };
}

export function describeAnalysis(fen, thought) {
  const lines = [];
  for (const line of thought?.lines ?? []) {
    if (!line?.move) continue;
    const chess = new Chess(fen);
    const from = line.move.slice(0, 2);
    const to = line.move.slice(2, 4);
    const promotion = line.move[4] || undefined;
    let san = line.move;
    try {
      san = chess.move({ from, to, promotion })?.san ?? line.move;
    } catch {
      san = line.move;
    }
    lines.push({ uci: line.move, san, cp: line.cp ?? null, mate: line.mate ?? null });
  }
  return {
    best: lines[0] ?? null,
    lines,
    engine: thought?.name ?? "Stockfish",
    text: lines[0]
      ? `${lines[0].san} is the top line${lines[0].mate != null ? `, mate in ${Math.abs(lines[0].mate)}` : lines[0].cp != null ? `, ${lines[0].cp} centipawns` : ""}.`
      : "No line.",
  };
}

export function parseChessCommand(text) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (/^(new game|nytt parti|starta parti)\b/.test(raw)) return { type: "new" };
  if (/^(resign|i resign|ge upp|ger upp)\b/.test(raw)) return { type: "resign" };
  if (/^(analy[sz]e|analys|analysera)\b/.test(raw)) return { type: "analyze" };
  if (/^(puzzle|pussel)\b/.test(raw)) return { type: "puzzle", id: "back-rank" };
  if (/\b(italian|italienskt)\b/.test(raw)) return { type: "opening", id: "italian" };
  if (/\b(sicilian|sicilianskt)\b/.test(raw)) return { type: "opening", id: "sicilian" };
  if (/^(opening|öppning|oppning)\b/.test(raw)) return { type: "opening", id: "italian" };
  return null;
}

export function startTactics(puzzles = PUZZLES) {
  const list = puzzles.length ? puzzles : PUZZLES;
  return { index: 0, correct: 0, tries: 0, done: false, puzzles: list, fen: list[0].fen, expect: list[0].moves[0], note: list[0].name };
}

export function answerTactics(session, san) {
  if (!session || session.done) return { ok: false, error: "The session is finished.", session };
  const expected = String(session.expect).replace(/[+#]/g, "");
  const played = String(san).replace(/[+#]/g, "");
  if (played !== expected) {
    return { ok: false, error: `The move is ${session.expect}.`, session: { ...session, tries: session.tries + 1 } };
  }
  const index = session.index + 1;
  const correct = session.correct + 1;
  if (index >= session.puzzles.length) {
    return { ok: true, session: { ...session, index, correct, done: true, note: "Session complete." } };
  }
  const next = session.puzzles[index];
  return {
    ok: true,
    session: { ...session, index, correct, tries: 0, fen: next.fen, expect: next.moves[0], note: next.name },
  };
}
