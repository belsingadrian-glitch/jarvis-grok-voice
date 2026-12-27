// @ts-nocheck
import { Chess } from "chess.js";

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/** Arrows for local training only. Never for an external live game. */
export function arrowsFrom(lines) {
  return (lines ?? []).filter((line) => line?.move && line.move !== "(none)" && line.move.length >= 4).slice(0, 3).map((line, index) => ({
    from: line.move.slice(0, 2),
    to: line.move.slice(2, 4),
    rank: index,
  }));
}

export function threats(fen) {
  const parts = String(fen ?? "").split(" ");
  if (parts.length < 2) return [];
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  let ghost;
  try {
    ghost = new Chess(parts.join(" "));
  } catch {
    return [];
  }
  return ghost.moves({ verbose: true }).filter((move) => move.captured && (VALUE[move.captured] ?? 0) > (VALUE[move.piece] ?? 0)).map((move) => ({
    san: move.san,
    from: move.from,
    to: move.to,
    captured: move.captured,
  }));
}

export function hintText(lines, lang = "en") {
  const move = lines?.find((line) => line?.move && line.move !== "(none)")?.move;
  if (!move) return lang === "sv" ? "Ingen ledtråd ännu. Motorn har inte sökt." : "No hint yet. The engine has not searched.";
  const from = move.slice(0, 2);
  return lang === "sv" ? `Titta på pjäsen på ${from}.` : `Look at the piece on ${from}.`;
}

export function analysisIntent(text) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (/^(hint|clue|ledtråd|tips)$/.test(raw)) return "hint";
  if (/^(eval|evaluation|utvärdering|bedömning)$/.test(raw)) return "eval";
  if (/^(best|bästa|basta|visa draget|visa bästa)$/.test(raw)) return "best";
  if (/^(threats|threat|hot|hoten)$/.test(raw)) return "threats";
  return null;
}

export function candidateText(lines, lang = "en") {
  const rows = (lines ?? []).filter((line) => line?.move).slice(0, 3);
  if (!rows.length) return lang === "sv" ? "Inga kandidater." : "No candidates.";
  return rows.map((line, index) => `${index + 1}. ${line.move} ${line.mate != null ? `mate ${line.mate}` : line.cp ?? ""}`).join(" · ");
}
