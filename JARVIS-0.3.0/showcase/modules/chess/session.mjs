// @ts-nocheck
import { OPENINGS, PUZZLES, controlById } from "./content.mjs";
import { afterMove, freshClock, startClock, stopClock, tickClock } from "./clock.mjs";
import { parseVoiceMove } from "./voice.mjs";
import { createGame, exportPgn, fenOf, findLegal, gameStatus, importPgn, legalMoves, playMove, turnOf } from "./rules.mjs";
import { recordDrill, recordGame } from "./stats.mjs";

function snapshot(chess, extra) {
  return {
    ...extra,
    fen: fenOf(chess),
    turn: turnOf(chess),
    status: gameStatus(chess),
    legal: legalMoves(chess),
    pgn: exportPgn(chess),
  };
}

/**
 * @param {{ control?: string, personality?: string, theme?: string, human?: string, now?: number, stats?: object | null }} [options]
 */
export function newGame({ control = "blitz", personality = "classic", theme = "night", human = "w", now = Date.now(), stats = null } = {}) {
  const chess = createGame();
  return snapshot(chess, {
    mode: "game",
    control: controlById(control).id,
    personality,
    theme,
    human,
    clock: startClock(freshClock(control), now),
    last: null,
    eval: null,
    stats: stats ?? null,
    note: "",
    over: false,
  });
}

export function loadPgnGame(pgn, opts = {}) {
  const chess = importPgn(pgn);
  const state = newGame(opts);
  return { ...snapshot(chess, state), clock: stopClock(state.clock), note: "Loaded from PGN." };
}

function finish(state, chess, result, reason) {
  const stats = state.stats ? recordGame(state.stats, { result, control: state.control, personality: state.personality }) : state.stats;
  return snapshot(chess, { ...state, clock: stopClock(state.clock), over: true, result, note: reason, stats });
}

function outcome(state, chess, played) {
  if (played.status === "checkmate") {
    const winnerIsHuman = state.human === played.color;
    return finish(state, chess, winnerIsHuman ? 1 : -1, winnerIsHuman ? "Checkmate." : "Checkmate against you.");
  }
  if (["stalemate", "repetition", "insufficient", "draw"].includes(played.status)) {
    return finish(state, chess, 0, played.status === "stalemate" ? "Stalemate." : "Draw.");
  }
  return null;
}

export function userMove(state, spec, now = Date.now()) {
  if (state.over) return { ok: false, error: "The game is over.", state };
  const chess = createGame(state.fen);
  if (state.mode === "game" && state.human !== turnOf(chess)) return { ok: false, error: "Wait for the other side.", state };
  const ticked = tickClock(state.clock, turnOf(chess), now);
  if (ticked.flag) {
    const lost = ticked.flag === state.human;
    return { ok: false, error: "Flag.", state: finish({ ...state, clock: ticked.clock }, chess, lost ? -1 : 1, "Time.") };
  }
  const played = typeof spec === "string" && spec.length > 2 && !spec.includes(" ")
    ? playMove(chess, spec)
    : playMove(chess, spec);
  if (!played) return { ok: false, error: "Illegal move.", state: { ...state, clock: ticked.clock } };
  let next = { ...state, clock: afterMove(ticked.clock, state.turn, now), last: played, note: "" };
  if (state.mode === "puzzle") return puzzleProgress(next, chess, played);
  if (state.mode === "opening") return openingProgress(next, chess, played);
  const done = outcome(next, chess, played);
  if (done) return { ok: true, state: done };
  return { ok: true, state: snapshot(chess, next) };
}

export function voiceMove(state, text, now) {
  const chess = createGame(state.fen);
  const move = parseVoiceMove(chess, text);
  if (!move) return { ok: false, error: "I could not match that to a legal move.", state };
  return userMove(state, move.san, now);
}

export function engineReply(state, uci, info = {}, now = Date.now()) {
  if (state.over) return { ok: false, error: "The game is over.", state };
  const chess = createGame(state.fen);
  const legal = findLegal(chess, uci);
  if (!legal) return { ok: false, error: "Engine move is illegal.", state };
  const ticked = tickClock(state.clock, turnOf(chess), now);
  const played = playMove(chess, legal.san);
  const next = {
    ...state,
    clock: afterMove(ticked.clock, state.turn, now),
    last: played,
    eval: { cp: info.cp ?? null, mate: info.mate ?? null },
  };
  const done = outcome(next, chess, played);
  if (ticked.flag) {
    const lost = ticked.flag === state.human;
    return { ok: true, state: finish({ ...next, clock: ticked.clock }, chess, lost ? -1 : 1, "Time.") };
  }
  return { ok: true, state: done ?? snapshot(chess, next) };
}

export function resign(state) {
  const chess = createGame(state.fen);
  return finish(state, chess, -1, "You resigned.");
}

export function tick(state, now = Date.now()) {
  if (state.over || state.mode !== "game") return state;
  const chess = createGame(state.fen);
  const ticked = tickClock(state.clock, turnOf(chess), now);
  if (!ticked.flag) return { ...state, clock: ticked.clock };
  const lost = ticked.flag === state.human;
  return finish({ ...state, clock: ticked.clock }, chess, lost ? -1 : 1, "Time.");
}

export function startPuzzle(id, opts = {}) {
  const puzzle = PUZZLES.find((item) => item.id === id) ?? PUZZLES[0];
  const chess = createGame(puzzle.fen);
  const base = newGame({ ...opts, control: "unlimited" });
  return snapshot(chess, {
    ...base,
    mode: "puzzle",
    puzzle: { ...puzzle, at: 0 },
    clock: stopClock(base.clock),
    human: turnOf(chess),
    note: `Puzzle · ${puzzle.name}. Find the move.`,
  });
}

function puzzleProgress(state, chess, played) {
  const puzzle = state.puzzle;
  const expected = puzzle.moves[puzzle.at];
  if (played.san.replace(/[+#]/g, "") !== expected.replace(/[+#]/g, "")) {
    const reset = createGame(puzzle.fen);
    return {
      ok: false,
      error: `Not ${played.san}. The line restarts.`,
      state: snapshot(reset, { ...state, puzzle: { ...puzzle, at: 0 }, note: "Try the puzzle again." }),
    };
  }
  const at = puzzle.at + 1;
  if (at >= puzzle.moves.length) {
    const stats = state.stats ? recordDrill(state.stats, "puzzle") : state.stats;
    return { ok: true, state: snapshot(chess, { ...state, puzzle: { ...puzzle, at }, over: true, note: "Solved.", stats }) };
  }
  const reply = puzzle.moves[at];
  const answered = playMove(chess, reply);
  return {
    ok: true,
    state: snapshot(chess, { ...state, puzzle: { ...puzzle, at: at + 1 }, last: answered, note: `Book replied ${reply}.` }),
  };
}

export function startOpening(id, opts = {}) {
  const line = OPENINGS.find((item) => item.id === id) ?? OPENINGS[0];
  const base = newGame({ ...opts, control: "unlimited", human: "w" });
  return { ...base, mode: "opening", opening: { ...line, ply: 0 }, note: `${line.name}. Play ${line.moves[0]}.` };
}

function openingProgress(state, chess, played) {
  const line = state.opening;
  const expected = line.moves[line.ply];
  if (played.san.replace(/[+#]/g, "") !== expected.replace(/[+#]/g, "")) {
    const reset = createGame();
    return { ok: false, error: `The book move is ${expected}.`, state: snapshot(reset, { ...state, opening: { ...line, ply: 0 }, note: "Line restarted." }) };
  }
  const ply = line.ply + 1;
  if (ply >= line.moves.length) {
    const stats = state.stats ? recordDrill(state.stats, "opening") : state.stats;
    return { ok: true, state: snapshot(chess, { ...state, opening: { ...line, ply }, over: true, note: "Line complete.", stats }) };
  }
  if (ply % 2 === 1) {
    const reply = line.moves[ply];
    playMove(chess, reply);
    return { ok: true, state: snapshot(chess, { ...state, opening: { ...line, ply: ply + 1 }, note: `Book played ${reply}. You play ${line.moves[ply + 1] ?? "the next move"}.` }) };
  }
  return { ok: true, state: snapshot(chess, { ...state, opening: { ...line, ply }, note: `Play ${line.moves[ply]}.` }) };
}

export { exportPgn };
