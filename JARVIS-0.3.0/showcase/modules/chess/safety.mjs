// @ts-nocheck
/** Analysis views, stale engine replies and voice clarification. The saved game is copied, not edited. */

import { Chess } from "chess.js";
import { legalMoves, playMove } from "./rules.mjs";
import { parseVoiceMove } from "./voice.mjs";

export function analysisFrames(startFen, sans) {
  const chess = new Chess(startFen);
  const frames = [{ ply: 0, fen: chess.fen(), san: "" }];
  for (const san of sans) {
    const played = chess.move(san);
    if (!played) break;
    frames.push({ ply: frames.length, fen: chess.fen(), san: played.san });
  }
  return frames;
}

export function restoreFrame(saved, frames, ply) {
  const frame = frames.find((item) => item.ply === ply);
  if (!frame) return { ok: false, reason: "ply", viewFen: null, saved };
  return { ok: true, viewFen: frame.fen, ply, saved };
}

export function acceptEngine(expectedFen, replyFen, move) {
  if (expectedFen !== replyFen) return { ok: false, reason: "stale", move: null };
  return { ok: true, move };
}

export function takeback(startFen, sans) {
  const played = Array.isArray(sans) ? sans : [];
  if (!played.length) return { ok: false, reason: "start", fen: startFen };
  const frames = analysisFrames(startFen, played.slice(0, -1));
  return { ok: true, fen: frames.at(-1).fen, san: played.at(-1) };
}

export function clarifyMove(fen, text) {
  const chess = new Chess(fen);
  const spoken = parseVoiceMove(chess, text);
  if (spoken) return { ok: true, move: spoken, choices: [spoken] };
  const moves = legalMoves(chess);
  const folded = String(text ?? "").toLowerCase();
  const squares = [...folded.matchAll(/\b([a-h])\s*([1-8])\b/g)].map((match) => match[1] + match[2]);
  const to = squares.at(-1);
  const choices = to ? moves.filter((move) => move.to === to) : [];
  if (choices.length > 1) return { ok: false, reason: "ambiguous", choices, move: null };
  return { ok: false, reason: "illegal", choices: [], move: null };
}

export function promotionChoices(fen, from, to) {
  const chess = new Chess(fen);
  return legalMoves(chess).filter((move) => move.from === from && move.to === to && move.promotion);
}

export function disposeEngine(worker) {
  if (worker && typeof worker.terminate === "function") worker.terminate();
  return { disposed: true };
}

export function outcome(fen) {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isDraw()) return "draw";
  return "ongoing";
}

export function applyMove(fen, move) {
  const chess = new Chess(fen);
  const played = playMove(chess, move);
  return played ? { ok: true, fen: played.fen, san: played.san } : { ok: false, reason: "illegal" };
}
