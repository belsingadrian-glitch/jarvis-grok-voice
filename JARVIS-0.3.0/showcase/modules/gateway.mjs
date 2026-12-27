// @ts-nocheck
import { askStockfish } from "./chess/engine.mjs";
import { engineReply, loadPgnGame, newGame, resign, startOpening, startPuzzle, tick, userMove, voiceMove } from "./chess/session.mjs";
import { answerTactics, describeAnalysis, exploreOpenings, parseChessCommand, reviewGame, sansFromPgn, startTactics } from "./chess/explore.mjs";
import { grade, quiz, readDocument, reviewCard, solveLinear } from "./study/study.mjs";
import { answerAdaptive, answerExam, answerLesson, balanceEquation, clozeFromDocument, closeStudy, diagram, element, listLessons, logStudy, openStudySession, pendulum, progressReport, startAdaptive, startExam, startLesson, wave } from "./study/tutor.mjs";
import { breakEven, margin, placeOrder, scoreSuppliers, vat } from "./business/business.mjs";
import { analytics, projectCash, runAgent } from "./business/lab.mjs";
import { compileInstructions, parseLights, parseMedia, saveProfile } from "./vibe/vibe.mjs";
import { atmosphere, rgbAdapter, toneFor } from "./vibe/atmosphere.mjs";
import { slidesFromOutline, translate } from "./studio/studio.mjs";
import { evalSheet, exportText, fromTemplate, organizeTranscript, requestImage, setCell, emptySheet } from "./studio/make.mjs";
import { addTask, boardProgress, depend, emptyBoard, exportBoard, importBoard, moveTask } from "./mission/mission.mjs";
import { addDocument, conceptMap, emptyLab, relate, searchLab } from "./knowledge/knowledge.mjs";
import { cancelRun, dryRun, morningTemplate, studyTemplate } from "./automation/automation.mjs";
import { acceptEngine, analysisFrames, restoreFrame } from "./chess/safety.mjs";
import { showHint, startEquation, studentGuide, submitEquation } from "./study/guide.mjs";
import { editScenario, emptyScenario, explainScenario } from "./business/scenario.mjs";
import { applyProfile, particlePrefs, sendDevice } from "./vibe/devices.mjs";
import { packOffice, validatePack } from "./studio/pack.mjs";
import { addProjectNote, addProjectTask, createProject, emptyDesk } from "./mission/flow.mjs";
import { addSource, answerFromNotes, emptyNotebook, publicQuiz, makeQuiz } from "./knowledge/notebook.mjs";
import { dryRoutine, studySessionTemplate } from "./automation/routine.mjs";
import { uiEvent } from "./contracts/ui.mjs";

/**
 * One message in, one result out. Codex can route `type: "module"` here.
 * This file does not import the speaker, the secret store, or the updater.
 * Grok, Gemini and Ollama are not called unless the host passes deps.askBrain or deps.generateImage.
 */
export async function handleModule(state, message, deps = {}) {
  const ask = deps.askStockfish ?? askStockfish;
  const module = message?.module;
  if (module === "chess") return chess(state?.chess, message, ask);
  if (module === "study") return { study: study(state?.study, message) };
  if (module === "business") return { business: business(state?.business, message) };
  if (module === "vibe") return { vibe: vibe(state?.vibe, message) };
  if (module === "studio") return { studio: await studio(state?.studio, message, deps) };
  if (module === "mission") return { mission: mission(state?.mission, message) };
  if (module === "knowledge") return { knowledge: knowledge(state?.knowledge, message) };
  if (module === "automation") return { automation: await automation(state?.automation, message) };
  return { error: "Unknown module." };
}

async function chess(game, message, ask) {
  if (message.op === "new") return { chess: newGame(message) };
  if (message.op === "pgn") return { chess: loadPgnGame(message.pgn, message) };
  if (message.op === "puzzle") return { chess: startPuzzle(message.id, message) };
  if (message.op === "opening") return { chess: startOpening(message.id, message) };
  if (message.op === "voice" || message.op === "command") {
    const command = parseChessCommand(message.text);
    if (command?.type === "new") return { chess: newGame(message), command };
    if (command?.type === "resign") return { chess: resign(game), command };
    if (command?.type === "puzzle") return { chess: startPuzzle(command.id, message), command };
    if (command?.type === "opening") return { chess: startOpening(command.id, message), command };
    if (command?.type === "analyze") {
      const thought = await ask({ fen: game.fen, personality: game.personality, control: game.control });
      return { chess: game, command, analysis: describeAnalysis(game.fen, thought), event: uiEvent("chess", "chess.review", { analysis: true }) };
    }
    const played = voiceMove(game, message.text, message.now);
    return { ...played, chess: played.state, command: command ?? { type: "move" } };
  }
  if (message.op === "move") {
    const played = userMove(game, message.move, message.now);
    return { ...played, chess: played.state };
  }
  if (message.op === "resign") return { chess: resign(game) };
  if (message.op === "tick") return { chess: tick(game, message.now) };
  if (message.op === "engine") {
    const thought = await ask({ fen: game.fen, personality: game.personality, control: game.control });
    const applied = engineReply(game, thought.move, thought, message.now);
    return { ...applied, chess: applied.state, engine: thought };
  }
  if (message.op === "explore") return { chess: game, book: exploreOpenings(message.sans ?? sansFromPgn(game?.pgn), message.lang) };
  if (message.op === "review") return { chess: game, review: reviewGame(message.points ?? [], message.lang) };
  if (message.op === "train") return { chess: game, training: startTactics(message.puzzles) };
  if (message.op === "train-move") return { chess: game, training: answerTactics(message.session, message.san) };
  if (message.op === "analyze") {
    const thought = await ask({ fen: game.fen, personality: game.personality, control: game.control });
    const fresh = acceptEngine(game.fen, message.replyFen ?? game.fen, thought.move);
    return { chess: game, analysis: describeAnalysis(game.fen, thought), engine: fresh, event: uiEvent("chess", "chess.eval", { cp: thought.cp ?? null }) };
  }
  if (message.op === "frame") {
    const frames = analysisFrames(message.fen ?? game.fen, message.sans ?? []);
    return { chess: game, frame: restoreFrame(game, frames, message.ply ?? 0), event: uiEvent("chess", "chess.review", { analysis: true }) };
  }
  return { error: "Unknown chess op.", chess: game };
}

function study(prev = {}, message) {
  if (message.op === "quiz") return { ...prev, quiz: quiz(message.lang) };
  if (message.op === "grade") return { ...prev, grade: grade(message.id, message.choice) };
  if (message.op === "solve") return { ...prev, solution: solveLinear(message.equation) };
  if (message.op === "read") return { ...prev, document: readDocument(message.text) };
  if (message.op === "review") return { ...prev, cards: reviewCard(prev.cards ?? [], message.id, message.grade, message.now) };
  if (message.op === "lessons") return { ...prev, lessons: listLessons(message.lang) };
  if (message.op === "lesson") return { ...prev, lesson: startLesson(message.id) };
  if (message.op === "lesson-answer") return { ...prev, lesson: answerLesson(message.lesson ?? prev.lesson, message.text) };
  if (message.op === "pendulum") return { ...prev, pendulum: pendulum(message) };
  if (message.op === "wave") return { ...prev, wave: wave(message) };
  if (message.op === "element") return { ...prev, element: element(message.symbol, message.lang) };
  if (message.op === "balance") return { ...prev, balance: balanceEquation(message.equation) };
  if (message.op === "adapt") return { ...prev, adaptive: startAdaptive(message.lang) };
  if (message.op === "exam") return { ...prev, exam: startExam(message.lang, message.count) };
  if (message.op === "diagram") return { ...prev, diagram: diagram(message.kind), event: uiEvent("study", "study.diagram", {}) };
  if (message.op === "cloze") return { ...prev, cloze: clozeFromDocument(message.text) };
  if (message.op === "session") return { ...prev, session: openStudySession(message.topic, message.now) };
  if (message.op === "session-log") return { ...prev, session: logStudy(prev.session ?? openStudySession("general"), message.event ?? {}) };
  if (message.op === "session-close") return { ...prev, session: closeStudy(prev.session, message.score, message.now), progress: progressReport([...(prev.finished ?? []), closeStudy(prev.session, message.score, message.now)]) };
  if (message.op === "exam-answer") return { ...prev, examResult: answerExam(prev.exam, message.choice) };
  if (message.op === "adapt-answer") return { ...prev, adaptiveResult: answerAdaptive(prev.adaptive, message.choice) };
  if (message.op === "guide") {
    const guide = startEquation(message.equation);
    return { ...prev, guide, student: studentGuide(guide), event: uiEvent("study", "study.step", {}) };
  }
  if (message.op === "guide-hint") {
    const guide = showHint(message.guide ?? prev.guide);
    return { ...prev, guide, student: studentGuide(guide) };
  }
  if (message.op === "guide-answer") {
    const marked = submitEquation(message.guide ?? prev.guide, message.text);
    return { ...prev, guide: marked.state, student: studentGuide(marked.state), grade: { ok: marked.ok } };
  }
  return { error: "Unknown study op." };
}

function business(prev = {}, message) {
  if (message.op === "margin") return { ...prev, margin: margin(message) };
  if (message.op === "breakEven") return { ...prev, breakEven: breakEven(message) };
  if (message.op === "vat") return { ...prev, vat: vat(message) };
  if (message.op === "suppliers") return { ...prev, suppliers: scoreSuppliers(message.list) };
  if (message.op === "order") {
    const placed = placeOrder(prev.sandbox, message.order, message.auth);
    return { ...prev, sandbox: placed.sandbox, order: placed };
  }
  if (message.op === "forecast") return { ...prev, forecast: projectCash(message), event: uiEvent("business", "business.series", {}) };
  if (message.op === "analytics") return { ...prev, analytics: analytics(message.orders ?? prev.sandbox?.orders ?? []) };
  if (message.op === "agent") return { ...prev, agent: runAgent(message.role, message) };
  if (message.op === "scenario") {
    const scenario = editScenario(message.scenario ?? prev.scenario ?? emptyScenario(), message.patch ?? {});
    return { ...prev, scenario, report: explainScenario(scenario), event: uiEvent("business", "business.series", {}) };
  }
  return { error: "Unknown business op." };
}

function vibe(prev = { profiles: [], context: [] }, message) {
  if (message.op === "save") {
    const profiles = saveProfile(prev.profiles ?? [], message.profile);
    const active = profiles.find((item) => item.id === message.profile.id);
    return { ...prev, profiles, active, instructions: compileInstructions(active) };
  }
  if (message.op === "media") return { ...prev, media: parseMedia(message.text) };
  if (message.op === "lights") return { ...prev, lights: parseLights(message.text) };
  if (message.op === "atmosphere") {
    const scene = atmosphere(message.id);
    return { ...prev, atmosphere: scene, event: uiEvent("vibe", "vibe.atmosphere", { particles: scene.particles, atmosphere: scene.id }) };
  }
  if (message.op === "rgb") return { ...prev, rgb: rgbAdapter(message.adapter, message.spec) };
  if (message.op === "tone") return { ...prev, tone: toneFor(message.text) };
  if (message.op === "profile") return { ...prev, profile: applyProfile(message.profile ?? {}, message.host ?? {}) };
  if (message.op === "device") return { ...prev, device: sendDevice(message.adapter, message.spec ?? {}, message.host ?? {}) };
  if (message.op === "particles") return { ...prev, particles: particlePrefs(message.id ?? "focus", message.prefs ?? {}) };
  return { error: "Unknown vibe op." };
}

async function studio(prev = {}, message, deps) {
  if (message.op === "slides") return { ...prev, slides: slidesFromOutline(message.outline) };
  if (message.op === "translate") return { ...prev, translation: translate(message.text, message.to) };
  if (message.op === "template") return { ...prev, draft: fromTemplate(message.id, message.vars) };
  if (message.op === "export") return { ...prev, file: exportText(message.text, message.format), event: uiEvent("studio", "studio.export", {}) };
  if (message.op === "sheet") {
    const sheet = setCell(message.sheet ?? prev.sheet ?? emptySheet(), message.addr, message.raw);
    return { ...prev, sheet, values: evalSheet(sheet) };
  }
  if (message.op === "transcript") return { ...prev, transcript: organizeTranscript(message.text) };
  if (message.op === "image") return { ...prev, image: await requestImage(message.prompt, deps) };
  if (message.op === "office") {
    const file = packOffice(message.format ?? "docx", { title: message.title, body: message.body, rows: message.rows });
    return { ...prev, file, check: validatePack(file), event: uiEvent("studio", "studio.export", {}) };
  }
  return { error: "Unknown studio op." };
}

function mission(prev, message) {
  let board = prev ?? emptyBoard();
  if (message.op === "new") board = emptyBoard(message.name);
  else if (message.op === "task") board = addTask(board, message.title, message.column);
  else if (message.op === "move") board = moveTask(board, message.id, message.column);
  else if (message.op === "depend") {
    const linked = depend(board, message.task, message.on);
    return { board: linked.board, depend: linked, progress: boardProgress(linked.board), event: uiEvent("mission", "mission.board", {}) };
  } else if (message.op === "export") return { board, json: exportBoard(board) };
  else if (message.op === "import") board = importBoard(message.json);
  else if (message.op === "project") {
    const desk = createProject(prev?.desk ?? emptyDesk(), message.name);
    const noted = message.note ? addProjectNote(desk.desk, desk.project.id, message.note) : desk;
    const tasked = message.title ? addProjectTask(noted.desk ?? desk.desk, (noted.project ?? desk.project).id, message.title) : noted;
    return { board, desk: tasked.desk ?? desk.desk, event: uiEvent("mission", "mission.board", {}) };
  } else return { error: "Unknown mission op.", board };
  return { board, progress: boardProgress(board), event: uiEvent("mission", "mission.board", {}) };
}

function knowledge(prev, message) {
  let lab = prev ?? emptyLab();
  if (message.op === "new") lab = emptyLab(message.name);
  else if (message.op === "doc") lab = addDocument(lab, message);
  else if (message.op === "search") return { lab, hits: searchLab(lab, message.query) };
  else if (message.op === "relate") lab = relate(lab, message.from, message.to, message.label);
  else if (message.op === "map") return { lab, map: conceptMap(lab), event: uiEvent("knowledge", "knowledge.map", {}) };
  else if (message.op === "ask") {
    const book = message.book ?? prev?.book ?? addSource(emptyNotebook(), { title: message.title ?? "Note", body: message.body ?? "", source: "pasted" }).book;
    return { lab, book, answer: answerFromNotes(book, message.query ?? ""), event: uiEvent("knowledge", "knowledge.map", {}) };
  } else if (message.op === "quiz") {
    const book = message.book ?? prev?.book;
    const quiz = book ? makeQuiz(book, message.sourceIds ?? book.sources.map((item) => item.id)) : null;
    return { lab, book, quiz: quiz ? publicQuiz(quiz) : null };
  } else return { error: "Unknown knowledge op.", lab };
  return { lab, map: conceptMap(lab) };
}

async function automation(prev, message) {
  const workflow = prev ?? morningTemplate();
  if (message.op === "template") return { workflow: message.id === "study" ? studyTemplate() : morningTemplate() };
  if (message.op === "dry-run") {
    const result = dryRun(message.workflow ?? workflow, message.input ?? {}, message.auth ?? {});
    return { workflow: result.workflow ?? workflow, run: result, event: uiEvent("automation", "automation.step", {}) };
  }
  if (message.op === "cancel") return { workflow, run: cancelRun(message.run ?? { steps: [] }) };
  if (message.op === "routine") {
    const routine = studySessionTemplate();
    const run = await dryRoutine(routine, message.input ?? {});
    return { workflow, routine, run, event: uiEvent("automation", "automation.step", { simulated: true }) };
  }
  return { error: "Unknown automation op.", workflow };
}
