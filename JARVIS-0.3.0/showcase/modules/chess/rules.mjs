// @ts-nocheck
import { Chess } from "chess.js";

export function createGame(fen) {
  return fen ? new Chess(fen) : new Chess();
}

export function gameStatus(chess) {
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isStalemate()) return "stalemate";
  if (chess.isThreefoldRepetition()) return "repetition";
  if (chess.isInsufficientMaterial()) return "insufficient";
  if (chess.isDraw()) return "draw";
  if (chess.inCheck()) return "check";
  return "play";
}

export function legalMoves(chess) {
  return chess.moves({ verbose: true }).map((move) => ({
    from: move.from,
    to: move.to,
    san: move.san,
    uci: move.from + move.to + (move.promotion ?? ""),
    promotion: move.promotion ?? null,
    piece: move.piece,
    captured: move.captured ?? null,
    color: move.color,
  }));
}

/** Play SAN or `{ from, to, promotion }`. Returns null when the move is illegal. */
export function playMove(chess, move) {
  try {
    const played = chess.move(move);
    if (!played) return null;
    return {
      san: played.san,
      from: played.from,
      to: played.to,
      uci: played.from + played.to + (played.promotion ?? ""),
      promotion: played.promotion ?? null,
      captured: played.captured ?? null,
      color: played.color,
      fen: chess.fen(),
      status: gameStatus(chess),
      turn: chess.turn(),
    };
  } catch {
    return null;
  }
}

export function exportPgn(chess) {
  return chess.pgn();
}

export function importPgn(pgn) {
  const chess = new Chess();
  chess.loadPgn(String(pgn ?? ""));
  if (!chess.history().length && !/^\s*$/.test(String(pgn ?? ""))) {
    const empty = new Chess();
    if (chess.fen() === empty.fen()) throw new Error("PGN has no moves.");
  }
  return chess;
}

export function fenOf(chess) {
  return chess.fen();
}

export function turnOf(chess) {
  return chess.turn();
}

export function findLegal(chess, uci) {
  const id = String(uci ?? "").toLowerCase().replace(/[^a-h1-8qrbn]/g, "");
  return legalMoves(chess).find((move) => move.uci === id) ?? null;
}
