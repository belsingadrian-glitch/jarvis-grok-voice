// @ts-nocheck
import { Chess } from "chess.js";

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/**
 * Classification is local and documented in CHESS_CLASSIFICATION.md.
 * It is not the Chess.com algorithm. A sacrifice is brilliant only when the
 * searched lines say it is sound and the quiet alternatives are much worse.
 */
export function asCp(line) {
  if (!line) return null;
  if (line.mate != null) return (line.mate > 0 ? 1 : -1) * (10000 - Math.min(20, Math.abs(line.mate)) * 10);
  if (line.cp == null) return null;
  return line.cp;
}

export function sacrificeOf(fen, uci) {
  const chess = new Chess(fen);
  const from = String(uci ?? "").slice(0, 2);
  const to = String(uci ?? "").slice(2, 4);
  const promotion = String(uci ?? "")[4] || undefined;
  const moving = chess.get(from);
  if (!moving) return null;
  const target = chess.get(to);
  let played;
  try {
    played = chess.move({ from, to, promotion });
  } catch {
    return null;
  }
  if (!played) return null;
  const movedValue = promotion ? VALUE[promotion] ?? VALUE[moving.type] : VALUE[moving.type];
  const capturedValue = target ? VALUE[target.type] ?? 0 : 0;
  const replies = chess.moves({ verbose: true }).filter((move) => move.to === to && move.captured);
  const cheapest = replies.reduce((min, move) => Math.min(min, VALUE[move.piece] ?? 9), 99);
  const hanging = replies.length > 0 && cheapest < movedValue;
  const unequalTrade = capturedValue > 0 && movedValue > capturedValue;
  let kind = null;
  if (unequalTrade || hanging) {
    if (moving.type === "r") kind = "rook";
    else if (moving.type === "q") kind = "queen";
    else if (moving.type === "n" || moving.type === "b") kind = "minor";
  }
  return {
    kind,
    hanging,
    unequalTrade,
    moved: moving.type,
    captured: target?.type ?? null,
    underpromotion: promotion && promotion !== "q" ? promotion : null,
    san: played.san,
  };
}

function onBoard(file, rank) {
  return file >= 0 && file <= 7 && rank >= 0 && rank <= 7;
}

function kingSquare(chess, color) {
  const board = chess.board();
  for (let rankIndex = 0; rankIndex < 8; rankIndex += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rankIndex][file];
      if (piece?.type === "k" && piece.color === color) return { square: "abcdefgh"[file] + (8 - rankIndex), file, rank: 7 - rankIndex };
    }
  }
  return null;
}

export function mateShape(fen) {
  let chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null;
  }
  if (!chess.isCheckmate()) return null;
  const color = chess.turn();
  const king = kingSquare(chess, color);
  if (!king) return "checkmate";
  const enemy = color === "w" ? "b" : "w";
  const attackers = chess.attackers(king.square, enemy).map((square) => chess.get(square)).filter(Boolean);
  if (attackers.length === 1 && attackers[0].type === "n") {
    let smothered = true;
    for (let df = -1; df <= 1; df += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (!df && !dr) continue;
        const file = king.file + df;
        const rank = king.rank + dr;
        if (!onBoard(file, rank)) continue;
        const occupant = chess.get("abcdefgh"[file] + (rank + 1));
        if (!occupant || occupant.color !== color) smothered = false;
      }
    }
    if (smothered) return "smothered";
  }
  if (king.rank === 0 || king.rank === 7) {
    const forward = king.rank === 7 ? "7" : "2";
    const files = [king.file - 1, king.file, king.file + 1].filter((file) => file >= 0 && file <= 7);
    const blocked = files.every((file) => {
      const occupant = chess.get("abcdefgh"[file] + forward);
      return occupant && occupant.color === color;
    });
    const heavy = attackers.some((piece) => piece.type === "r" || piece.type === "q");
    if (blocked && heavy) return "back-rank";
  }
  return "checkmate";
}

export function classifyMove({ fen, uci, lines }) {
  const sacrifice = sacrificeOf(fen, uci);
  if (!sacrifice) return { label: "illegal", brilliant: false, sacrifice: null, drop: null, note: "That move is not legal." };
  const ranked = (lines ?? []).filter((line) => line?.move && asCp(line) != null).sort((a, b) => asCp(b) - asCp(a));
  const best = ranked[0] ? { ...ranked[0], value: asCp(ranked[0]) } : null;
  const played = ranked.find((line) => line.move === uci || line.move === sacrifice.san);
  const playedValue = played ? asCp(played) : null;
  const drop = best && playedValue != null ? best.value - playedValue : null;
  const quietWorse = ranked.some((line) => {
    if (!sacrifice.kind) return false;
    if (line.move === uci) return false;
    const other = sacrificeOf(fen, line.move);
    if (other?.kind === sacrifice.kind) return false;
    return best && asCp(line) != null && playedValue - asCp(line) >= 120;
  });
  const sound = drop != null && drop <= 40;
  const brilliant = Boolean(sacrifice.kind && sound && quietWorse);
  let label = "unrated";
  if (drop == null) label = sacrifice.kind ? "offer" : "unrated";
  else if (brilliant) label = "brilliant";
  else if (drop >= 300) label = "blunder";
  else if (drop >= 150) label = "mistake";
  else if (drop >= 80) label = "inaccuracy";
  else if (sacrifice.kind && drop <= 80) label = "sacrifice";
  else if (drop <= 15) label = "best";
  else label = "good";
  if (sacrifice.underpromotion && label !== "blunder" && label !== "mistake") label = drop != null && drop <= 40 ? "underpromotion" : label;
  return {
    label: brilliant ? "brilliant" : label,
    brilliant,
    sacrifice: sacrifice.kind,
    underpromotion: sacrifice.underpromotion,
    drop,
    san: sacrifice.san,
    note: noteFor({ label: brilliant ? "brilliant" : label, sacrifice: sacrifice.kind, drop }),
  };
}

function noteFor({ label, sacrifice, drop }) {
  if (label === "brilliant") return `Sound ${sacrifice} sacrifice. A quieter alternative is at least 1.20 worse, and this move stays within 0.40 of the best line.`;
  if (label === "offer") return `Material is offered, but the search did not return an evaluation for this move, so it is not called brilliant.`;
  if (label === "sacrifice") return `The material is given up and the eval drop is ${drop}. That is not enough, on these rules, to call it brilliant.`;
  if (label === "unrated") return "No engine lines were available, so the move is not classified.";
  if (drop == null) return "Unrated.";
  return `Eval drop ${drop} centipawns against the best searched line.`;
}

export function explainMove(result, lang = "en") {
  const sv = {
    brilliant: "Det här är ett sunt offer. De lugna alternativen är klart sämre.",
    sacrifice: "Materialet ges bort, men det räcker inte för att kallas briljant.",
    offer: "Ett offer, men motorn hann inte bedöma det. Inte briljant.",
    blunder: "Det här tappar en stor del av ställningen.",
    mistake: "Ett tydligt sämre drag än det bästa i sökningen.",
    inaccuracy: "Ett litet tapp mot den bästa linjen.",
    best: "I nivå med motorns bästa linje.",
    good: "Spelbart. Tappet är litet.",
    underpromotion: "En underpromovering som håller ställningen.",
    unrated: "Ingen bedömning ännu.",
    illegal: "Draget är inte lagligt.",
  };
  const en = {
    brilliant: "A sound sacrifice. The quieter tries are clearly worse.",
    sacrifice: "Material is given up, but the rules do not call this brilliant.",
    offer: "A sacrifice offer without a searched evaluation. Not marked brilliant.",
    blunder: "This gives away a large part of the position.",
    mistake: "Clearly worse than the best searched line.",
    inaccuracy: "A small drop against the best line.",
    best: "Level with the engine's best line.",
    good: "Playable. The drop is small.",
    underpromotion: "An underpromotion that keeps the position.",
    unrated: "No classification yet.",
    illegal: "That move is not legal.",
  };
  return (lang === "sv" ? sv : en)[result?.label] ?? result?.note ?? "";
}
