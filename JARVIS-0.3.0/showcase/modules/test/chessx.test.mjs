// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { BOTS, botById, chooseBotMove, goFor } from "../chess/bots.mjs";
import { classifyMove, explainMove, mateShape, sacrificeOf } from "../chess/classify.mjs";
import { cancelEffect, celebrationFor, effectActive, startEffect } from "../chess/celebrate.mjs";
import { achievements, emptyTracker, exportHighlights, recordMoment, recordResult, trackerStats } from "../chess/tracker.mjs";
import { BOARDS, PIECE_SETS, applyLook, emptyLook, rememberLook } from "../chess/workshop.mjs";
import { addTrack, duck, emptyPlayer, musicGain, nextTrack, prevTrack, setVolume } from "../chess/playlist.mjs";
import { cleanUsername, completedGames, endpoints, openingCounts, parseProfile, parseStats } from "../chess/chesscom.mjs";
import { analysisIntent, arrowsFrom, hintText, threats } from "../chess/train.mjs";
import { motionPlan } from "../chess/motion.mjs";
import { optionCommands } from "../chess/content.mjs";
import { playMove, createGame } from "../chess/rules.mjs";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const LINES = [
  { move: "e4d5", cp: 40 },
  { move: "g1f3", cp: 28 },
  { move: "e4e5", cp: 5 },
];
const MID = "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";

test("thirty-two bots differ, stay legal, and label ratings as estimates", () => {
  assert.ok(BOTS.length >= 30);
  assert.equal(new Set(BOTS.map((bot) => bot.id)).size, BOTS.length);
  assert.ok(BOTS.some((bot) => bot.flagship && bot.id === "jarvis"));
  assert.ok(new Set(BOTS.map((bot) => bot.style)).size >= 8);
  const moves = new Set(BOTS.map((bot) => chooseBotMove(bot, MID, LINES).move));
  assert.ok(moves.size >= 3);
  for (const move of moves) {
    const chess = new Chess(MID);
    const played = chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
    assert.ok(played, move);
  }
  assert.equal(chooseBotMove(botById("lumen"), START, [{ move: "d2d4", cp: 80 }]).move, "e2e4");
  assert.equal(chooseBotMove(botById("jarvis"), MID, LINES).move, "e4d5");
  assert.equal(chooseBotMove(botById("moss"), MID, LINES).reason, "positional");
  assert.equal(botById("nib").estimate > 0, true);
  assert.equal(botById("jarvis").estimate, null);
  assert.match(goFor(botById("pip"), "blitz"), /^go movetime /);
  assert.equal(goFor(botById("jarvis"), "unlimited"), "go depth 14");
  const illegal = chooseBotMove(botById("ivo"), START, [{ move: "e2e5", cp: 900 }]);
  assert.notEqual(illegal.move, "e2e5");
  assert.ok(optionCommands("pip").some((line) => line.includes("MultiPV")));
  assert.ok(optionCommands("holt").some((line) => line.includes("UCI_Elo")));
});

test("sacrifices are not brilliant without a sound searched gap", () => {
  const rook = sacrificeOf("r3k3/p7/8/8/8/8/8/R3K3 w - - 0 1", "a1a7");
  assert.equal(rook.kind, "rook");
  assert.equal(rook.unequalTrade, true);
  const quiet = classifyMove({ fen: START, uci: "e2e4", lines: [{ move: "e2e4", cp: 30 }] });
  assert.equal(quiet.brilliant, false);
  const unsound = classifyMove({
    fen: "r3k3/p7/8/8/8/8/8/R3K3 w - - 0 1",
    uci: "a1a7",
    lines: [{ move: "e1e2", cp: 200 }, { move: "a1a7", cp: -200 }],
  });
  assert.equal(unsound.brilliant, false);
  assert.equal(unsound.label, "blunder");
  const brilliant = classifyMove({
    fen: "r3k3/p7/8/8/8/8/8/R3K3 w - - 0 1",
    uci: "a1a7",
    lines: [{ move: "a1a7", cp: 180 }, { move: "e1e2", cp: 20 }],
  });
  assert.equal(brilliant.brilliant, true);
  assert.equal(brilliant.sacrifice, "rook");
  const missing = classifyMove({ fen: "r3k3/p7/8/8/8/8/8/R3K3 w - - 0 1", uci: "a1a7", lines: [] });
  assert.equal(missing.brilliant, false);
  assert.equal(missing.label, "offer");
  assert.match(explainMove(brilliant, "sv"), /offer|sunt/i);
});

test("mate shapes, underpromotion, and ordinary legality", () => {
  const smothered = createGame("6rk/6pp/3N4/8/8/8/8/7K w - - 0 1");
  playMove(smothered, { from: "d6", to: "f7" });
  assert.equal(mateShape(smothered.fen()), "smothered");
  const back = createGame("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1");
  playMove(back, "Ra8");
  assert.equal(mateShape(back.fen()), "back-rank");
  const under = sacrificeOf("7k/P7/8/8/8/8/8/7K w - - 0 1", "a7a8n");
  assert.equal(under.underpromotion, "n");
  assert.equal(mateShape(START), null);
});

test("celebrations can be skipped and never block the clock", () => {
  const effect = startEffect(celebrationFor("brilliant", { intensity: 1, nonce: 1 }), 1000);
  assert.equal(effect.blocksClock, false);
  assert.equal(effect.blocksInput, false);
  assert.equal(effect.badge.marks, "!!");
  assert.equal(effectActive(effect, 1500), true);
  const stopped = cancelEffect(effect, 1200);
  assert.equal(effectActive(stopped, 1500), false);
  assert.equal(celebrationFor("rook", { allow: { rook: false } }), null);
  assert.equal(celebrationFor("rook", { intensity: 1 }).commentator, true);
  assert.equal(motionPlan({ reduced: true }).moveMs, 0);
});

test("brilliant tracker, themes, and playlist", () => {
  let tracker = recordMoment(emptyTracker(), { kind: "brilliant", fen: START, pgn: "1. e4 *", san: "e4", uci: "e2e4", opening: "e4", botId: "jarvis", explanation: "sound" }, 1_700_000_000_000);
  tracker = recordMoment(tracker, { kind: "rook", fen: START, san: "Rxa7", uci: "a1a7" }, 1_700_000_000_000);
  tracker = recordResult(tracker, 1);
  tracker = recordResult(tracker, 1);
  const stats = trackerStats(tracker, 1_700_000_100_000);
  assert.equal(stats.lifetimeBrilliant, 1);
  assert.equal(stats.rooks, 1);
  assert.equal(stats.streak, 2);
  assert.ok(achievements(tracker, 1_700_000_100_000).some((item) => item.id === "first-brilliant"));
  assert.match(exportHighlights(tracker), /sound/);
  assert.ok(BOARDS.length >= 10);
  assert.ok(PIECE_SETS.length >= 6);
  assert.equal(emptyLook().pieces, "diagram");
  assert.equal(emptyLook().board, "classic");
  const saved = rememberLook([], { name: "Night desk", board: "midnight", pieces: "contour" });
  assert.equal(applyLook(saved, saved[0].id).board, "midnight");
  let player = addTrack(addTrack(emptyPlayer(), { name: "Local one" }), { name: "Local two" });
  player = setVolume(player, "music", 0.8);
  player = duck(player, true);
  assert.equal(musicGain(player), 0.2);
  player = nextTrack({ ...player, playing: true, repeat: "all" }, () => 0);
  assert.equal(player.tracks[player.index].name, "Local two");
  assert.equal(prevTrack(player).index, 0);
});

test("chess.com public parsing and local training helpers", () => {
  assert.equal(cleanUsername("not a name"), null);
  assert.ok(endpoints("hikaru").profile.endsWith("/player/hikaru"));
  assert.equal(endpoints("hikaru").play, "https://www.chess.com/play");
  const profile = parseProfile({ username: "hikaru", name: "Hikaru", followers: 10, country: "https://api.chess.com/pub/country/US", url: "https://www.chess.com/member/hikaru" });
  assert.equal(profile.country, "US");
  const stats = parseStats({ chess_blitz: { last: { rating: 3200 }, record: { win: 4, loss: 1, draw: 1 } } });
  assert.equal(stats.blitz.games, 6);
  const done = completedGames([{ pgn: '[Event "a"]\n[Result "1-0"]\n\n1. e4 1-0' }, { pgn: '[Event "b"]\n[Result "*"]\n\n1. e4 *' }]);
  assert.equal(done.length, 1);
  assert.equal(openingCounts(done)[0].opening, "e4");
  assert.equal(analysisIntent("ledtråd"), "hint");
  assert.equal(analysisIntent("e4"), null);
  assert.equal(arrowsFrom([{ move: "e2e4", cp: 20 }])[0].to, "e4");
  assert.match(hintText([{ move: "g1f3" }], "sv"), /g1/);
  const hanging = threats("4k3/8/2n5/8/3Q4/8/8/4K3 w - - 0 1");
  assert.ok(hanging.some((move) => move.to === "d4"));
});
