// @ts-nocheck
import { legalMoves } from "./rules.mjs";

const PIECE = {
  king: "k", kung: "k",
  queen: "q", dam: "q", drottning: "q",
  rook: "r", torn: "r",
  bishop: "b", lopare: "b", löpare: "b",
  knight: "n", springare: "n", häst: "n", hast: "n",
  pawn: "p", bonde: "p",
};

const FILES = "abcdefgh";

function fold(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[åä]/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9+#=\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function squares(text) {
  return [...text.matchAll(/\b([a-h])\s*([1-8])\b/g)].map((m) => m[1] + m[2]);
}

/**
 * Turn a spoken or typed line into one legal move.
 * English and Swedish piece names, SAN, and coordinates. Does not touch the microphone.
 */
export function parseVoiceMove(chess, text) {
  const raw = fold(text).replace(/\b(hey |ok )?jarvis\b/, "").replace(/\b(spela|move|drag|flytta)\b/g, " ").trim();
  if (!raw) return null;
  const moves = legalMoves(chess);

  const san = raw.replace(/\s+/g, "");
  const bySan = moves.find((move) => fold(move.san).replace(/\s+/g, "") === san);
  if (bySan) return bySan;

  if (/\b(castle|castling|rockad|rokad)\b/.test(raw) || raw === "o-o" || raw === "oo" || raw === "o-o-o" || raw === "ooo") {
    const long = /\b(queenside|queen|dam|long|lang|o-o-o|ooo)\b/.test(raw);
    const short = /\b(king|kung|short|kort|o-o|oo)\b/.test(raw) && !long;
    const want = long ? "O-O-O" : short ? "O-O" : null;
    if (want) return moves.find((move) => move.san === want) ?? null;
    return moves.find((move) => move.san === "O-O" || move.san === "O-O-O") ?? null;
  }

  const found = squares(raw);
  let piece = null;
  for (const word of raw.split(" ")) {
    if (PIECE[word]) piece = PIECE[word];
  }
  let promotion = null;
  if (/\b(queen|dam|drottning|promote|promovera|forvandla|förvandla)\b/.test(raw)) promotion = "q";
  if (/\bknight|springare\b/.test(raw) && /\b(promote|promovera|forvandla)\b/.test(raw)) promotion = "n";
  if (/\brook|torn\b/.test(raw) && /\b(promote|promovera)\b/.test(raw)) promotion = "r";
  if (/\bbishop|lopare\b/.test(raw) && /\b(promote|promovera)\b/.test(raw)) promotion = "b";

  if (found.length >= 2) {
    const from = found[0];
    const to = found[1];
    return moves.find((move) => move.from === from && move.to === to && (!promotion || move.promotion === promotion)) ?? null;
  }
  if (found.length === 1) {
    const to = found[0];
    const pool = moves.filter((move) => move.to === to && (!piece || move.piece === piece) && (!promotion || move.promotion === promotion));
    if (pool.length === 1) return pool[0];
    if (piece) {
      const same = pool.length ? pool : moves.filter((move) => move.to === to && move.piece === piece);
      if (same.length === 1) return same[0];
    }
  }
  if (piece && !found.length) {
    const pool = moves.filter((move) => move.piece === piece);
    if (pool.length === 1) return pool[0];
  }
  const uci = raw.replace(/[^a-h1-8qrbn]/g, "");
  if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
    return moves.find((move) => move.uci === uci) ?? null;
  }
  return null;
}
