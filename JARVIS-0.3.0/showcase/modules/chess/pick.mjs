// @ts-nocheck
import { Chess } from "chess.js";

function captures(fen, uci) {
  const chess = new Chess(fen);
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci[4] || undefined;
  const move = chess.moves({ verbose: true }).find((item) => item.from === from && item.to === to && (item.promotion ?? undefined) === promotion);
  return Boolean(move?.captured);
}

/**
 * Choose among MultiPV lines. Hunter takes a capture within 80 centipawns of the best.
 * Stone prefers a quiet move in that same window. Everyone else plays the first line.
 */
export function chooseLine(personalityId, fen, lines) {
  const ranked = [...lines].filter((line) => line?.move);
  if (!ranked.length) return null;
  const best = ranked[0];
  if (personalityId !== "hunter" && personalityId !== "stone") return best;
  const windowed = ranked.filter((line) => {
    if (best.mate != null || line.mate != null) return line === best;
    return Math.abs((line.cp ?? 0) - (best.cp ?? 0)) <= 80;
  });
  if (personalityId === "hunter") {
    return windowed.find((line) => captures(fen, line.move)) ?? best;
  }
  return windowed.find((line) => !captures(fen, line.move)) ?? best;
}

export function parseInfo(line) {
  const text = String(line ?? "");
  if (!text.startsWith("info ") || !text.includes(" pv ")) return null;
  const multipv = Number(text.match(/\bmultipv (\d+)/)?.[1] ?? 1);
  const mate = text.match(/\bscore mate (-?\d+)/);
  const cp = text.match(/\bscore cp (-?\d+)/);
  const pv = text.split(" pv ")[1]?.trim().split(/\s+/) ?? [];
  if (!pv[0]) return null;
  return { multipv, move: pv[0], mate: mate ? Number(mate[1]) : null, cp: cp ? Number(cp[1]) : null };
}

export function parseBestMove(line) {
  const match = String(line ?? "").match(/^bestmove (\S+)/);
  return match ? match[1] : null;
}
