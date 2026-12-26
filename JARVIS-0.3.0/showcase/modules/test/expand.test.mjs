// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { PUZZLES } from "../chess/content.mjs";
import { answerTactics, describeAnalysis, exploreOpenings, explainMove, parseChessCommand, reviewGame, startTactics } from "../chess/explore.mjs";
import { answerAdaptive, answerLesson, balanceEquation, clozeFromDocument, closeStudy, diagram, element, openStudySession, pendulum, progressReport, startAdaptive, startExam, startLesson, wave } from "../study/tutor.mjs";
import { emptySheet, evalSheet, exportText, fromTemplate, organizeFiles, organizeTranscript, requestImage, setCell, sheetToCsv } from "../studio/make.mjs";
import { atmosphere, rgbAdapter, soundCue, toneFor } from "../vibe/atmosphere.mjs";
import { analytics, projectCash, runAgent } from "../business/lab.mjs";
import { addTask, boardProgress, depend, emptyBoard, exportBoard, importBoard, moveTask } from "../mission/mission.mjs";
import { addDocument, conceptMap, emptyLab, relate, searchLab, unlink } from "../knowledge/knowledge.mjs";
import { cancelRun, dryRun, linkNodes, addNode, emptyWorkflow, morningTemplate, studyTemplate } from "../automation/automation.mjs";
import { uiEvent } from "../contracts/ui.mjs";
import { handleModule } from "../gateway.mjs";
import { newGame } from "../chess/session.mjs";

test("opening explorer, review and tactics", () => {
  const book = exploreOpenings(["e4", "e5", "Nf3", "Nc6"]);
  assert.ok(book.matches.some((line) => line.id === "italian"));
  assert.ok(book.continuations.some((line) => line.san === "Bc4"));
  const note = explainMove({ san: "Qh5", prevWhite: 30, nextWhite: -400, color: "w" });
  assert.equal(note.kind, "blunder");
  const review = reviewGame([
    { ply: 0, cp: 20, san: "", color: "w" },
    { ply: 1, cp: -320, san: "Qh5", color: "w" },
  ]);
  assert.equal(review.notes[0].kind, "blunder");
  assert.equal(review.graph.length, 2);
  for (const puzzle of PUZZLES) {
    const chess = new Chess(puzzle.fen);
    const played = chess.move(puzzle.moves[0]);
    assert.ok(played, puzzle.id);
    if (["back-rank", "queen-side", "quiet-queen"].includes(puzzle.id)) assert.equal(chess.isCheckmate(), true, puzzle.id);
  }
  let session = startTactics(PUZZLES.slice(0, 2));
  const wrong = answerTactics(session, "h3");
  assert.equal(wrong.ok, false);
  const next = answerTactics(session, "Ra8");
  assert.equal(next.ok, true);
  assert.equal(next.session.fen, PUZZLES[1].fen);
  const analysis = describeAnalysis(newGame().fen, { lines: [{ move: "e2e4", cp: 16, mate: null }], name: "Stockfish 19 Lite" });
  assert.equal(analysis.best.san, "e4");
  assert.equal(parseChessCommand("analysera")?.type, "analyze");
  assert.equal(parseChessCommand("nytt parti")?.type, "new");
  assert.equal(parseChessCommand("e4"), null);
});

test("study lessons, science and exams", () => {
  let lesson = startLesson("linear-sv");
  lesson = answerLesson(lesson, "2x = 8").state;
  const done = answerLesson(lesson, "4");
  assert.equal(done.ok, true);
  assert.equal(done.state.done, true);
  assert.ok(pendulum({ length: 1 }).period > 1.9 && pendulum({ length: 1 }).period < 2.1);
  assert.equal(wave({ frequency: 4, wavelength: 2 }).speed, 8);
  assert.equal(element("na", "sv").name, "Natrium");
  const water = balanceEquation("H2 + O2 = H2O");
  assert.deepEqual(water.left, [2, 1]);
  assert.deepEqual(water.right, [2]);
  assert.deepEqual(balanceEquation("C+O2=CO2").left, [1, 1]);
  let adaptive = startAdaptive("en");
  const first = answerAdaptive(adaptive, adaptive.current.answer);
  assert.equal(first.ok, true);
  const exam = startExam("sv", 2);
  assert.equal(exam.questions.length, 2);
  const cell = diagram("cell");
  assert.equal(cell.parts.length, 3);
  const cloze = clozeFromDocument("A ball leaves the hand at an angle. How far does it travel today?");
  assert.ok(cloze[0].answer);
  let study = openStudySession("physics", 0);
  study = closeStudy(study, 80, 120000);
  assert.equal(progressReport([study]).average, 80);
});

test("studio sheet, files and gated image", async () => {
  let sheet = emptySheet();
  sheet = setCell(sheet, "A1", "2");
  sheet = setCell(sheet, "A2", "3");
  sheet = setCell(sheet, "A3", "=SUM(A1:A2)");
  sheet = setCell(sheet, "B1", "=A1*A2");
  const values = evalSheet(sheet);
  assert.equal(values.A3, 5);
  assert.equal(values.B1, 6);
  assert.match(sheetToCsv(sheet), /A3,5/);
  assert.throws(() => evalSheet(setCell(setCell(emptySheet(), "A1", "=B1"), "B1", "=A1")));
  assert.match(exportText("# Title\n\nBody", "html").contents, /<|Body|Title/);
  assert.match(fromTemplate("code", { title: "Lamp" }).text, /Lamp/);
  assert.deepEqual(Object.keys(organizeFiles([{ path: "a.md" }, { path: "b.md" }, { path: "c.csv" }])).sort(), ["csv", "md"]);
  const transcript = organizeTranscript("Ada: Check the lamp.\nIt is on.");
  assert.equal(transcript.turns[0].speaker, "Ada");
  assert.match(transcript.note, /microphone/);
  const missing = await requestImage("a brass lamp");
  assert.equal(missing.reason, "unsupported");
  const hosted = await requestImage("a brass lamp", { generateImage: async ({ prompt }) => ({ prompt }) });
  assert.equal(hosted.ok, true);
  assert.equal(hosted.image.prompt, "a brass lamp");
});

test("vibe payloads and business simulation", () => {
  const scene = atmosphere("relax");
  assert.equal(scene.particles.suggestedCount, 25000);
  assert.equal(scene.lights.transport, "payload-only");
  const wled = rgbAdapter("wled", { color: "#78ffe2", brightness: 0.5 });
  assert.equal(wled.transport, "payload-only");
  assert.equal(wled.body.bri, 128);
  assert.equal(rgbAdapter("openrgb", { color: "#c6a15b" }).body.mode, "direct");
  assert.equal(rgbAdapter("nope"), null);
  assert.ok(soundCue("confirm").steps.length > 1);
  assert.equal(toneFor("thanks for the help"), "warm");
  const forecast = projectCash({ start: 100, monthlyRevenue: 50, monthlyCost: 20, months: 2, growth: 0 });
  assert.equal(forecast.series.length, 2);
  assert.equal(forecast.end, 160);
  const stats = analytics([{ sku: "lamp", units: 2, total: 40 }, { sku: "cord", units: 1, total: 5 }]);
  assert.equal(stats.top.sku, "lamp");
  assert.equal(runAgent("marketer", { name: "North", offer: "lamps" }).simulated, true);
});

test("mission, knowledge and automation", () => {
  let board = addTask(emptyBoard(), "Board");
  board = addTask(board, "Engine");
  board = moveTask(board, 1, "done");
  assert.equal(boardProgress(board).done, 1);
  const linked = depend(board, 2, 1);
  assert.equal(linked.ok, true);
  const cycle = depend(linked.board, 1, 2);
  assert.equal(cycle.ok, false);
  assert.equal(cycle.reason, "cycle");
  const restored = importBoard(exportBoard(linked.board));
  assert.equal(restored.tasks.length, 2);
  let lab = addDocument(emptyLab(), { title: "Lamps", body: "Brass lamps need a short lead time.", source: "notes" });
  lab = addDocument(lab, { title: "Cords", body: "Cloth cords ship later.", source: "notes" });
  assert.equal(searchLab(lab, "brass lead")[0].title, "Lamps");
  lab = relate(lab, "Lamp", "Cord", "uses");
  assert.equal(conceptMap(lab).edges.length, 1);
  lab = unlink(lab, "Lamp", "Cord");
  assert.equal(lab.relations.length, 0);
  const morning = dryRun(morningTemplate(), { topic: "chess" });
  assert.equal(morning.ok, true);
  assert.match(morning.context.text, /chess/);
  const branch = dryRun(studyTemplate(), { score: 0 });
  assert.deepEqual(branch.context.log, ["again"]);
  let pay = emptyWorkflow("Pay");
  pay = addNode(pay, { id: "start", type: "trigger", action: "trigger" });
  pay = addNode(pay, { id: "bill", type: "action", action: "pay" });
  pay = linkNodes(pay, "start", "bill");
  const blocked = dryRun(pay, {}, {});
  assert.equal(blocked.reason, "approval");
  const flagged = dryRun(pay, {}, { approve: true });
  assert.equal(flagged.steps.at(-1).note.includes("Nothing was sent"), true);
  assert.equal(cancelRun(morning).cancelled, true);
  const event = uiEvent("vibe", "vibe.atmosphere", { particles: sceneParticles(), atmosphere: "focus" });
  assert.equal(event.version, "0.4.0");
  assert.equal(event.particles.suggestedCount, 25000);
});

function sceneParticles() {
  return atmosphere("focus").particles;
}

test("gateway keeps the old voice path and adds modules", async () => {
  const game = newGame({ control: "unlimited" });
  const voiced = await handleModule({ chess: game }, { module: "chess", op: "voice", text: "e4" }, { askStockfish: impossible });
  assert.equal(voiced.ok, true);
  const fresh = await handleModule({ chess: game }, { module: "chess", op: "command", text: "new game" }, { askStockfish: impossible });
  assert.equal(fresh.chess.fen.split(" ")[1], "w");
  const looked = await handleModule({ chess: game }, { module: "chess", op: "analyze" }, {
    askStockfish: async () => ({ move: "e2e4", cp: 12, mate: null, lines: [{ move: "e2e4", cp: 12, mate: null }], name: "fake" }),
  });
  assert.equal(looked.analysis.best.san, "e4");
  const mission = await handleModule({}, { module: "mission", op: "task", title: "Write the note" });
  assert.equal(mission.mission.board.tasks[0].title, "Write the note");
  const image = await handleModule({}, { module: "studio", op: "image", prompt: "poster" });
  assert.equal(image.studio.image.reason, "unsupported");
  const scene = await handleModule({}, { module: "vibe", op: "rgb", adapter: "hue", spec: { brightness: 0 } });
  assert.equal(scene.vibe.rgb.body.on, false);
});

function impossible() {
  throw new Error("Stockfish should not start for this op.");
}
