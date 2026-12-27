// @ts-nocheck
import { Chess } from "chess.js";

/**
 * Thirty-two local opponents. Ratings are estimates for the selector, not verified Elo.
 * Strength comes from Stockfish skill or UCI_Elo. Style changes which legal MultiPV line is played.
 */
const ROWS = [
  ["pip", "Pip", "Beginner", "chaotic", 0, false, 5, 320, 0.35, 600, ["h4"], ["h5"], "Wide choices, little calculation."],
  ["nib", "Nib", "Beginner", "balanced", 1, false, 1, 80, 0.4, 700, ["e4"], ["e5"], "Plays the first decent move."],
  ["dot", "Dot", "Beginner", "defensive", 1, false, 3, 160, 0.45, 750, ["d4"], ["d5"], "Avoids contact."],
  ["moss", "Moss", "Beginner", "positional", 2, false, 3, 140, 0.5, 800, ["c4"], ["c5"], "Keeps the position closed."],
  ["flick", "Flick", "Beginner", "aggressive", 2, false, 3, 200, 0.4, 850, ["e4"], ["c5"], "Looks for a check or a capture."],
  ["bram", "Bram", "Casual", "gambit", 4, false, 4, 180, 0.55, 1000, ["f4", "e4"], ["e5", "d5"], "Will take the speculative line inside the window."],
  ["lumen", "Lumen", "Casual", "opening", 5, false, 2, 60, 0.6, 1100, ["e4", "Nf3", "Bc4"], ["e5", "Nf6"], "Follows a short book, then the engine."],
  ["hearth", "Hearth", "Casual", "defensive", 5, false, 3, 100, 0.6, 1150, ["d4", "Nf3"], ["d5", "e6"], "Quiet replies when the eval allows."],
  ["vesper", "Vesper", "Casual", "counter", 6, false, 4, 120, 0.55, 1200, ["Nf3"], ["Nf6", "c5"], "Waits, then takes the second quiet idea."],
  ["quill", "Quill", "Casual", "positional", 6, false, 3, 70, 0.65, 1250, ["c4", "Nf3"], ["e6", "d5"], "Prefers a move that does not capture."],
  ["sable", "Sable", "Intermediate", "tactical", 8, false, 4, 90, 0.7, 1400, ["e4"], ["c5", "d6"], "Checks and captures inside a modest window."],
  ["ivo", "Ivo", "Intermediate", "balanced", 9, false, 2, 40, 0.75, 1500, ["e4", "Nf3"], ["e5", "Nc6"], "Stays on the top line."],
  ["petra", "Petra", "Intermediate", "endgame", 9, false, 3, 50, 0.8, 1550, ["d4", "Nf3"], ["d5", "Nf6"], "Trades equal pieces when offered."],
  ["marlow", "Marlow", "Intermediate", "aggressive", 10, false, 4, 110, 0.7, 1600, ["e4", "f4"], ["c5"], "Forces the issue."],
  ["cedar", "Cedar", "Intermediate", "positional", 10, false, 3, 55, 0.85, 1620, ["c4", "g3"], ["e6", "d5"], "Improves the quiet option."],
  ["nia", "Nia", "Intermediate", "counter", 11, false, 4, 80, 0.75, 1680, ["Nf3", "c4"], ["c5", "Nf6"], "Gives back the second-best quiet move."],
  ["holt", "Holt", "Advanced", "tactical", 1650, true, 3, 60, 0.9, 1750, ["e4", "Nf3"], ["c5", "d6"], "Limited engine, tactical filter."],
  ["vela", "Vela", "Advanced", "opening", 1700, true, 2, 35, 0.9, 1800, ["e4", "Nf3", "Bb5"], ["e5", "Nc6", "a6"], "Book first, then a narrow window."],
  ["onyx", "Onyx", "Advanced", "aggressive", 1750, true, 3, 70, 0.85, 1850, ["e4", "d4"], ["c5", "Nf6"], "Still hunts checks at this strength."],
  ["sage", "Sage", "Advanced", "positional", 1800, true, 3, 40, 1, 1900, ["d4", "c4", "Nf3"], ["d5", "e6", "Nf6"], "Refuses a capture when a quiet move is close."],
  ["kepler", "Kepler", "Advanced", "endgame", 1850, true, 2, 30, 1.05, 1950, ["d4", "Nf3"], ["d5", "Nf6"], "Simplifies on an equal trade."],
  ["rune", "Rune", "Advanced", "gambit", 1720, true, 4, 100, 0.8, 1820, ["e4", "f4"], ["e5", "d5"], "Drops toward the sharpest line still in range."],
  ["isolde", "Isolde", "Expert", "defensive", 2050, true, 3, 35, 1, 2100, ["d4", "Nf3"], ["e6", "d5"], "Holds the structure."],
  ["torin", "Torin", "Expert", "tactical", 2150, true, 4, 45, 1, 2180, ["e4", "Nf3"], ["c5", "Nc6"], "A narrow tactical window."],
  ["vale", "Vale", "Expert", "balanced", 2200, true, 2, 20, 1.05, 2220, ["e4", "Nf3"], ["e5", "Nc6"], "Almost always the engine's first line."],
  ["soren", "Soren", "Expert", "counter", 2250, true, 3, 40, 1, 2260, ["Nf3", "g3"], ["Nf6", "g6"], "Counterpunch from a quiet second choice."],
  ["harlow", "Harlow", "Expert", "opening", 2100, true, 2, 25, 1, 2140, ["e4", "Nf3", "Bc4"], ["c5", "d6", "Nf6"], "Longer book, then strict engine."],
  ["pax", "Pax", "Expert", "positional", 2300, true, 2, 25, 1.1, 2300, ["c4", "g3", "Bg2"], ["e5", "Nc6"], "Positional filter on a strong search."],
  ["cassian", "Cassian", "Master", "endgame", 2450, true, 2, 18, 1.1, 2420, ["d4", "Nf3", "c4"], ["d5", "Nf6"], "Trades only when the eval barely moves."],
  ["nyx", "Nyx", "Master", "aggressive", 2550, true, 3, 30, 1.05, 2500, ["e4", "Nf3"], ["c5", "Nf6"], "Attacking choices at master estimate."],
  ["orla", "Orla", "Master", "positional", 2600, true, 2, 15, 1.15, 2580, ["d4", "Nf3", "c4"], ["Nf6", "e6", "d5"], "The quiet move must be almost as good."],
  ["jarvis", "JARVIS", "Maximum", "balanced", 20, false, 1, 0, 1.25, null, ["e4"], ["e5"], "Flagship. Full local Stockfish, top line only."],
];

export const BOTS = ROWS.map(([id, name, tier, style, strength, limit, multipv, window, timeScale, estimate, whiteBook, blackBook, note]) => ({
  id,
  name,
  tier,
  style,
  elo: limit ? strength : null,
  skill: limit ? 20 : strength,
  limit,
  multipv,
  window,
  timeScale,
  estimate,
  whiteBook,
  blackBook,
  note,
  flagship: id === "jarvis",
}));

export function botById(id) {
  return BOTS.find((bot) => bot.id === id) ?? null;
}

export function botsByTier() {
  const order = ["Beginner", "Casual", "Intermediate", "Advanced", "Expert", "Master", "Maximum"];
  return order.map((tier) => ({ tier, bots: BOTS.filter((bot) => bot.tier === tier) }));
}

function asCp(line) {
  if (!line) return null;
  if (line.mate != null) return (line.mate > 0 ? 1 : -1) * (12000 - Math.abs(line.mate) * 40);
  return line.cp ?? null;
}

function legalOf(chess, uci) {
  if (!uci || uci === "(none)") return null;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci[4] || undefined;
  return chess.moves({ verbose: true }).find((move) => move.from === from && move.to === to && (move.promotion || undefined) === promotion) ?? null;
}

function bookUci(bot, chess) {
  const fen = chess.fen().split(" ");
  const fullmove = Number(fen[5] ?? 1);
  const ply = (fullmove - 1) * 2 + (fen[1] === "b" ? 1 : 0);
  const book = fen[1] === "w" ? bot.whiteBook : bot.blackBook;
  const san = book?.[Math.floor(ply / 2)];
  if (!san) return null;
  const move = chess.moves({ verbose: true }).find((item) => item.san === san);
  return move ? move.from + move.to + (move.promotion || "") : null;
}

function pick(bot, fen, pool) {
  const chess = new Chess(fen);
  const detail = pool.map((line) => ({ line, move: legalOf(chess, line.move) })).filter((item) => item.move);
  if (!detail.length) return pool[0];
  const capture = detail.find((item) => item.move.captured);
  const check = detail.find((item) => item.move.san.includes("+"));
  const quiet = detail.find((item) => !item.move.captured && !item.move.san.includes("+"));
  const trade = detail.find((item) => item.move.captured && item.move.piece === item.move.captured);
  if (bot.style === "aggressive" || bot.style === "tactical") return (check ?? capture ?? detail[0]).line;
  if (bot.style === "positional" || bot.style === "defensive" || bot.style === "opening") return (quiet ?? detail[0]).line;
  if (bot.style === "gambit") return detail[detail.length - 1].line;
  if (bot.style === "endgame") return (trade ?? detail[0]).line;
  if (bot.style === "counter") return (quiet ?? detail[Math.min(1, detail.length - 1)]).line;
  if (bot.style === "chaotic") {
    const n = [...fen].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return detail[n % detail.length].line;
  }
  return detail[0].line;
}

/** Always a legal UCI move, or null when the position has no moves. */
export function chooseBotMove(bot, fen, lines) {
  const chess = new Chess(fen);
  const book = bookUci(bot, chess);
  if (book) return { move: book, cp: null, mate: null, reason: "book" };
  const legalLines = [];
  for (const line of lines ?? []) {
    const move = legalOf(chess, line?.move);
    if (!move) continue;
    legalLines.push({ ...line, move: move.from + move.to + (move.promotion || ""), cp: line.cp ?? null, mate: line.mate ?? null });
  }
  if (!legalLines.length) {
    const any = chess.moves({ verbose: true })[0];
    if (!any) return { move: null, cp: null, mate: null, reason: "none" };
    return { move: any.from + any.to + (any.promotion || ""), cp: null, mate: null, reason: "fallback" };
  }
  legalLines.sort((a, b) => (asCp(b) ?? -99999) - (asCp(a) ?? -99999));
  const best = legalLines[0];
  const window = bot.window ?? 0;
  const pool = legalLines.filter((line) => {
    if (best.mate != null || line.mate != null) return line.move === best.move;
    return (asCp(best) ?? 0) - (asCp(line) ?? 0) <= window;
  });
  const picked = pick(bot, fen, pool.length ? pool : [best]);
  return { move: picked.move, cp: picked.cp ?? null, mate: picked.mate ?? null, reason: bot.style };
}

export function goFor(bot, controlId) {
  const table = { bullet: 180, blitz: 450, rapid: 1000, unlimited: 1400 };
  const base = table[controlId] ?? 450;
  if (!bot.limit && bot.skill >= 20 && controlId === "unlimited") return "go depth 14";
  return `go movetime ${Math.max(80, Math.round(base * (bot.timeScale ?? 1)))}`;
}
