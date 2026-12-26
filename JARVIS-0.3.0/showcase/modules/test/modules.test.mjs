// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import { createGame, gameStatus, importPgn, legalMoves, playMove } from "../chess/rules.mjs";
import { parseVoiceMove } from "../chess/voice.mjs";
import { freshClock, tickClock } from "../chess/clock.mjs";
import { chooseLine } from "../chess/pick.mjs";
import { emptyStats, recordGame } from "../chess/stats.mjs";
import { engineReply, newGame, startOpening, startPuzzle, userMove, voiceMove } from "../chess/session.mjs";
import { dueCards, addCard, grade, ohms, projectile, quiz, reviewCard, solveLinear } from "../study/study.mjs";
import { breakEven, margin, placeOrder, scoreSuppliers, stock, emptySandbox, vat } from "../business/business.mjs";
import { compileInstructions, parseLights, parseMedia, saveProfile } from "../vibe/vibe.mjs";
import { exportProject, importProject, scaffold, slidesFromOutline, svgPoster, translate } from "../studio/studio.mjs";
import { handleModule } from "../gateway.mjs";

test("legal chess, castling, en passant, promotion and PGN", () => {
  const chess = createGame();
  assert.equal(playMove(chess, "e4")?.san, "e4");
  assert.equal(playMove(chess, "Ke2"), null);
  const mate = createGame("6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1");
  assert.equal(playMove(mate, "Ra8")?.status, "checkmate");
  const ep = createGame("rnbqkbnr/ppp2ppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3");
  assert.ok(legalMoves(ep).some((move) => move.san === "exd6"));
  const promo = createGame("8/P7/8/8/8/8/8/4K2k w - - 0 1");
  const queen = playMove(promo, { from: "a7", to: "a8", promotion: "q" });
  assert.equal(queen.promotion, "q");
  const saved = importPgn("1. e4 e5 2. Nf3 Nc6 *");
  assert.deepEqual(saved.history(), ["e4", "e5", "Nf3", "Nc6"]);
  assert.throws(() => importPgn("not a game"));
  assert.equal(gameStatus(createGame()), "play");
});

test("voice moves in English and Swedish", () => {
  const chess = createGame();
  playMove(chess, "e4");
  assert.equal(parseVoiceMove(chess, "pawn to e5")?.san, "e5");
  assert.equal(parseVoiceMove(chess, "bonde e5")?.san, "e5");
  playMove(chess, "e5");
  assert.equal(parseVoiceMove(chess, "knight f3")?.san, "Nf3");
  assert.equal(parseVoiceMove(chess, "springare till f3")?.san, "Nf3");
  assert.equal(parseVoiceMove(chess, "e2e4"), null);
  const castle = createGame("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  assert.equal(parseVoiceMove(castle, "kort rockad")?.san, "O-O");
  assert.equal(parseVoiceMove(castle, "castle queenside")?.san, "O-O-O");
});

test("clock, rating, puzzle, opening and engine reply", () => {
  const clock = freshClock("bullet");
  const flagged = tickClock({ ...clock, running: true, updatedAt: 0, white: 10 }, "w", 50);
  assert.equal(flagged.flag, "w");
  const stats = recordGame(emptyStats(), { result: 1, opp: 1200 });
  assert.equal(stats.wins, 1);
  assert.ok(stats.rating > 1200);
  const puzzle = startPuzzle("back-rank");
  const wrong = userMove(puzzle, "h3");
  assert.equal(wrong.ok, false);
  const solved = userMove(puzzle, "Ra8");
  assert.equal(solved.ok, true);
  assert.match(solved.state.note, /Solved/);
  const opening = startOpening("italian");
  const step = userMove(opening, "e4");
  assert.equal(step.ok, true);
  assert.match(step.state.pgn, /e4/);
  const game = newGame({ human: "w", control: "unlimited" });
  const reply = engineReply(game, "e2e4", { cp: 20 });
  assert.equal(reply.ok, true);
  assert.equal(reply.state.fen.split(" ")[1], "b");
});

test("hunter takes and stone stays quiet", () => {
  const fen = "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1";
  const lines = [
    { move: "e1d2", cp: 10, mate: null },
    { move: "e4d5", cp: 8, mate: null },
  ];
  assert.equal(chooseLine("hunter", fen, lines).move, "e4d5");
  assert.equal(chooseLine("stone", fen, lines).move, "e1d2");
  assert.equal(chooseLine("classic", fen, lines).move, "e1d2");
});

test("study tools in both languages", () => {
  assert.equal(solveLinear("2x+3=11").x, 4);
  assert.equal(solveLinear("3x+1=x+9").x, 4);
  assert.equal(ohms({ voltage: 12, current: 2 }).resistance, 6);
  const flight = projectile({ speed: 10, angleDeg: 45 });
  assert.ok(flight.range > 9 && flight.range < 11);
  assert.equal(quiz("sv").length, 3);
  assert.equal(grade("ohm", 1).ok, true);
  assert.equal(grade("ohm", 0).ok, false);
  let cards = addCard([], "ATP", "mitochondrion");
  cards = reviewCard(cards, cards[0].id, 5, 0);
  assert.equal(dueCards(cards, 0).length, 0);
  assert.equal(dueCards(cards, 86_400_000).length, 1);
});

test("business sandbox refuses a live charge", () => {
  assert.equal(margin({ price: 80, cost: 50 }).percent, 37.5);
  assert.equal(breakEven({ fixed: 100, price: 15, cost: 5 }).units, 10);
  assert.equal(vat({ net: 100 }).gross, 125);
  const ranked = scoreSuppliers([
    { name: "A", price: 10, days: 9, quality: 3 },
    { name: "B", price: 12, days: 2, quality: 5 },
  ]);
  assert.equal(ranked[0].name, "B");
  let sandbox = stock(emptySandbox(), "mug", 2, 40);
  const blocked = placeOrder(sandbox, { sku: "mug", units: 1, settle: "live" }, { human: true });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "authorization");
  const held = placeOrder(sandbox, { sku: "mug", units: 1, settle: "live" }, { human: true, guardian: true });
  assert.equal(held.ok, true);
  assert.equal(held.sandbox.sku.mug.units, 1);
  sandbox = placeOrder(sandbox, { sku: "mug", units: 1, settle: "sandbox" }).sandbox;
  assert.equal(sandbox.orders[0].settle, "sandbox");
});

test("vibe and studio stay local", () => {
  const profiles = saveProfile([], { id: "night", name: "Night", humor: "dry", tone: "calm" });
  assert.match(compileInstructions(profiles[0]), /Night/);
  assert.equal(parseMedia("Jarvis, pausa inte").action, "pause");
  assert.equal(parseMedia("volume 12").volume, 12);
  assert.equal(parseLights("set lights to teal at 40%").color, "#78ffe2");
  assert.equal(parseLights("lampor av").brightness, 0);
  const slides = slidesFromOutline("Offer\n- Price\n- Proof");
  assert.equal(slides[0].bullets[1], "Proof");
  assert.match(svgPoster({ title: "JARVIS", subtitle: "Studio" }), /<svg/);
  assert.equal(translate("hello customer", "sv").text, "hej kund");
  const project = importProject(exportProject(scaffold({ name: "North Shop", kind: "code" })));
  assert.match(project.files[0].path, /north-shop/);
});

test("gateway routes a voice move without speaking", async () => {
  const opened = await handleModule({}, { module: "chess", op: "new", control: "unlimited", human: "w" });
  const played = await handleModule({ chess: opened.chess }, { module: "chess", op: "voice", text: "pawn e4" });
  assert.equal(played.ok, true);
  assert.match(played.chess.pgn, /e4/);
  const lesson = await handleModule({}, { module: "study", op: "solve", equation: "2x+3=11" });
  assert.equal(lesson.study.solution.x, 4);
});
