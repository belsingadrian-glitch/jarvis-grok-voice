// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import { tickClock, freshClock } from "../chess/clock.mjs";
import { acceptEngine, analysisFrames, applyMove, clarifyMove, disposeEngine, outcome, promotionChoices, restoreFrame, takeback } from "../chess/safety.mjs";
import { addDependency, addProjectNote, addProjectTask, attachRef, bindWorkshop, completeTask, createProject, emptyDesk, exportDesk, filterTasks, importDesk, orderedTasks, readRef, reorderTask, retitle, retryTask, transitionTask } from "../mission/flow.mjs";
import { addSource, answerFromNotes, cardsFromMistakes, conflicts, createStudyDeck, deleteSource, emptyNotebook, gradeQuiz, labelProcessing, linkConcepts, makeQuiz, markFreshness, publicQuiz, replaceSource, searchNotebook, sendToStudio } from "../knowledge/notebook.mjs";
import { dryRoutine, executeRoutine, gamingWorkspaceTemplate, importWatchedLesson, restartGuard, schedulePreview, studySessionTemplate, summarizeNotesTemplate } from "../automation/routine.mjs";
import { showHint, startEquation, studentGuide, submitEquation, samples } from "../study/guide.mjs";
import { packOffice, reopenCheck, rememberVersion, timestampTranscript, translateSentence, validatePack, emptyDocument } from "../studio/pack.mjs";
import { applyProfile, particlePrefs, previewProfile, sendDevice } from "../vibe/devices.mjs";
import { compareSuppliers, draftStorefront, editScenario, emptyScenario, explainScenario, scenarioCsv } from "../business/scenario.mjs";
import { physicsPath, reloadMission } from "../cross/path.mjs";
import { handle as missionHandle } from "../../tauri/sidecar/apps/mission.mjs";
import { handle as knowledgeHandle } from "../../tauri/sidecar/apps/knowledge.mjs";
import { handle as automationHandle } from "../../tauri/sidecar/apps/automation.mjs";
import { handleModule } from "../gateway.mjs";

test("mission project survives a restart and refuses a cycle", () => {
  let desk = emptyDesk();
  const created = createProject(desk, "Fysikprov", 1);
  desk = created.desk;
  const projectId = created.project.id;
  desk = addProjectNote(desk, projectId, "Pendeln", 2).desk;
  const read = addProjectTask(desk, projectId, "Läs kapitlet", { now: 3 });
  const count = addProjectTask(read.desk, projectId, "Räkna uppgifter", { now: 4, dependsOn: [read.project.tasks[0].id] });
  const write = addProjectTask(count.desk, projectId, "Skriv sammanfattning", { now: 5, dependsOn: [count.project.tasks[1].id] });
  desk = write.desk;
  const ids = orderedTasks(write.project).map((task) => task.id);
  const cycle = addDependency(desk, projectId, ids[0], ids[2], 6);
  assert.equal(cycle.ok, false);
  assert.equal(cycle.reason, "cycle");
  const finished = completeTask(desk, projectId, ids[0], 7);
  assert.equal(finished.ok, true);
  const early = completeTask(finished.desk, projectId, ids[2], 8);
  assert.equal(early.ok, false);
  assert.equal(early.reason, "prerequisite");
  const filed = attachRef(finished.desk, projectId, "notes/missing.txt", ids[0], 9);
  const missing = readRef(filed.project, filed.project.files[0].id, () => null);
  assert.equal(missing.reason, "missing");
  const reopened = importDesk(exportDesk(filed.desk));
  const project = reopened.projects[0];
  assert.equal(project.name, "Fysikprov");
  assert.equal(project.notes[0].text, "Pendeln");
  assert.deepEqual(project.order, ids);
  assert.equal(project.tasks[0].state, "complete");
  assert.ok(project.activity.length >= 4);
  const labeled = retitle(reopened, projectId, ids[1], "Agenten är klar", 10);
  assert.equal(labeled.project.tasks.find((task) => task.id === ids[1]).agentRan, false);
  const job = bindWorkshop(labeled.desk, projectId, ids[1], { id: "job-42" }, 11);
  assert.equal(job.project.tasks.find((task) => task.id === ids[1]).jobId, "job-42");
  const unbound = bindWorkshop(labeled.desk, projectId, ids[1], {}, 12);
  assert.equal(unbound.reason, "job");
  let failed = transitionTask(job.desk, projectId, ids[1], "failed", 13);
  failed = retryTask(failed.desk, projectId, ids[1], 14);
  assert.equal(failed.ok, true);
  const unsafe = addProjectTask(failed.desk, projectId, "Pay", { now: 15, kind: "pay" });
  let blown = transitionTask(unsafe.desk, projectId, unsafe.project.tasks.at(-1).id, "queued", 16);
  blown = transitionTask(blown.desk, projectId, unsafe.project.tasks.at(-1).id, "running", 17);
  blown = transitionTask(blown.desk, projectId, unsafe.project.tasks.at(-1).id, "failed", 18);
  const refused = retryTask(blown.desk, projectId, unsafe.project.tasks.at(-1).id, 19);
  assert.equal(refused.reason, "unsafe");
  const moved = reorderTask(blown.desk, projectId, ids[2], "up", 20);
  assert.equal(moved.ok, true);
  assert.equal(filterTasks(moved.project, { state: "complete" }).length, 1);
});

test("knowledge answers cite a passage and keep Swedish letters", () => {
  let book = emptyNotebook("Lab");
  const first = addSource(book, { title: "Pendel", body: "Förändring av hastighet kallas acceleration.\ng = 9.81", path: "a.txt", revision: 1, page: 2, section: "Rörelse", tags: ["fysik"] }, 1);
  book = first.book;
  const second = addSource(book, { title: "Annan", body: "g = 10", path: "b.txt", revision: 1 }, 2);
  book = second.book;
  const again = addSource(book, { title: "Pendel", body: "Förändring av hastighet kallas acceleration.\ng = 9.81", path: "a.txt", revision: 1 }, 3);
  assert.equal(again.reason, "duplicate");
  assert.equal(searchNotebook(book, "förändring")[0].title, "Pendel");
  const answer = answerFromNotes(book, "förändring");
  assert.equal(answer.found, true);
  assert.match(answer.excerpts[0].passage, /acceleration/);
  assert.equal(answer.excerpts[0].page, 2);
  assert.equal(answerFromNotes(emptyNotebook(), "saknas").found, false);
  assert.equal(conflicts(book)[0].key, "g");
  const stale = markFreshness(book, first.source.id, { path: "a.txt", revision: 2 });
  assert.equal(stale.sources[0].stale, true);
  const changed = replaceSource(book, first.source.id, { body: "Ny text om pendeln idag.", revision: 2 }, 4);
  assert.equal(searchNotebook(deleteSource(changed.book, second.source.id), "annan").length, 0);
  const deck = createStudyDeck(changed.book, [first.source.id]);
  assert.ok(deck.cards.length >= 1);
  assert.equal(deck.sources.some((item) => item.id === second.source.id), false);
  const quiz = makeQuiz(changed.book, [first.source.id]);
  assert.equal("answers" in publicQuiz(quiz), false);
  const marked = gradeQuiz(quiz, { [quiz.questions[0].id]: "fel" });
  assert.equal(cardsFromMistakes(marked.mistakes)[0].back, quiz.answers[quiz.questions[0].id]);
  const studio = sendToStudio(changed.book, [first.source.id]);
  assert.equal(studio.processing, "local");
  assert.equal(labelProcessing(studio, { mode: "cloud" }).processing, "cloud");
  assert.equal(linkConcepts(book, "Pendel", "Hastighet", "har").relations.length, 1);
});

test("automation dry-run sends nothing and ignores a page approval flag", async () => {
  const study = await dryRoutine(studySessionTemplate(), { topic: "fysik", approve: true });
  assert.equal(study.ok, true);
  assert.equal(study.externalActions, 0);
  assert.equal(study.context.text, "fysik");
  const gaming = await dryRoutine(gamingWorkspaceTemplate(), {});
  assert.equal(gaming.context.text, "gaming");
  const notes = await dryRoutine(summarizeNotesTemplate(), { notes: "Pendeln." });
  assert.match(notes.context.text, /Pendeln/);
  const watched = importWatchedLesson({ name: "Lamp", steps: [{ action: "shell", params: { text: "nope" } }] });
  assert.equal(watched.enabled, false);
  assert.equal(watched.draft, true);
  const blocked = await executeRoutine(watched, { approve: true }, { execute() { throw new Error("sent"); }, consent: () => true });
  assert.equal(blocked.reason, "draft");
  let calls = 0;
  const live = studySessionTemplate();
  const missing = await executeRoutine(live, { approve: true }, {});
  assert.equal(missing.reason, "executor-unavailable");
  const run = await executeRoutine(live, { topic: "fysik", runKey: "sat-08" }, {
    execute() { calls += 1; return { ok: true }; },
    consent() { return false; },
  });
  assert.equal(run.ok, true);
  assert.equal(calls, 0);
  assert.equal(restartGuard(run.routine.history, "sat-08").reason, "duplicate");
  const cancelled = await executeRoutine(live, { topic: "fysik" }, { signal: { aborted: true }, execute() { calls += 1; }, consent() { return false; } });
  assert.equal(cancelled.reason, "cancelled");
  assert.equal(calls, 0);
  const preview = schedulePreview({ hour: 2, minute: 30, from: Date.parse("2026-03-28T00:00:00Z"), days: 2, now: Date.parse("2026-03-28T00:00:00Z") });
  assert.ok(preview.missingCivil.some((item) => item.startsWith("2026-03-29")));
  const back = schedulePreview({ hour: 2, minute: 30, from: Date.parse("2026-10-24T00:00:00Z"), days: 2, now: Date.parse("2026-10-24T00:00:00Z") });
  assert.ok(back.runs.some((item) => item.status.includes("ambiguous")));
});

test("equation hint stays hidden until the answer is submitted", () => {
  const guide = startEquation("7 − 3x = 19");
  assert.equal(guide.answer, -4);
  assert.equal(studentGuide(guide).hint, null);
  assert.equal("answer" in studentGuide(guide), false);
  const wrong = submitEquation(guide, "5");
  assert.equal(wrong.ok, false);
  assert.equal(studentGuide(wrong.state).correct, false);
  const hinted = showHint(wrong.state);
  assert.match(studentGuide(hinted).hint, /-3x = 12/);
  assert.doesNotMatch(studentGuide(hinted).hint, /= -4/);
  const right = submitEquation(hinted, "-4");
  assert.equal(right.ok, true);
  assert.equal(samples("pendulum", {}).find((row) => row.length === 1).unit, "s");
});

test("office files are containers, not renamed text", () => {
  for (const format of ["docx", "pptx", "xlsx", "pdf", "md", "html", "svg"]) {
    const packed = packOffice(format, { title: "Fysik", body: "Pendeln.", rows: [["A", "1"]] });
    assert.equal(validatePack(packed).ok, true, format);
  }
  const docx = packOffice("docx", { title: "Fysik", body: "Pendeln." });
  const doc = rememberVersion(emptyDocument("Fysik"), docx, 1);
  assert.equal(reopenCheck(doc, docx).known, true);
  assert.equal(validatePack({ format: "docx", bytes: new TextEncoder().encode("not a zip") }).ok, false);
  const cues = timestampTranscript("Ada: Pendeln.\nPerioden är två sekunder.");
  assert.equal(cues.audio, false);
  assert.equal(cues.cues[1].startMs, 2000);
  assert.equal(translateSentence("En hel mening om pendeln.", "en").reason, "offline");
  assert.equal(translateSentence("En hel mening.", "en", { translate: () => "A full sentence." }).cloud, true);
});

test("devices and business stay honest", () => {
  assert.equal(sendDevice("wled", { deviceId: "lamp" }, {}).changed, false);
  assert.equal(sendDevice("hue", { deviceId: "lamp" }, { device: { id: "lamp" }, consent: true }).reason, "disconnected");
  let sent = false;
  const ok = sendDevice("openrgb", { color: "#c6a15b" }, { device: { connected: true }, send() { sent = true; return true; } });
  assert.equal(ok.changed, true);
  assert.equal(sent, true);
  assert.equal(applyProfile({ tone: "calm" }, {}).applied, false);
  assert.equal(particlePrefs("relax", { count: 40, reducedMotion: true }).motion, "still");
  assert.equal(particlePrefs("relax", { count: 40, reducedMotion: true }).suggestedCount, 40);
  assert.equal(previewProfile({}).applied, false);
  const none = explainScenario(editScenario(emptyScenario(), { units: 0, fixed: 25, advertising: 10 }));
  assert.equal(none.zeroSales, true);
  assert.equal(none.negative, true);
  assert.equal(none.checkout, "disabled");
  const refund = explainScenario(editScenario(emptyScenario(), { units: 10, returnsRate: 1, price: 50, unitCost: 10 }));
  assert.equal(refund.months[0].units, 0);
  assert.ok(explainScenario(emptyScenario()).markup !== explainScenario(emptyScenario()).margin);
  assert.match(scenarioCsv(emptyScenario()), /month,units/);
  assert.equal(draftStorefront(emptyScenario()).checkout, "disabled");
  assert.match(compareSuppliers([{ name: "A", unitCost: 5, leadDays: 2, evidence: "invoice 12" }, { name: "B", unitCost: 9, leadDays: 1, evidence: "quote" }])[0].evidence, /invoice/);
});

test("a physics note becomes cards, a mission and a reopened export", () => {
  const path = physicsPath(5);
  assert.equal(path.quiz.questions.length > 0, true);
  assert.equal("answers" in path.quiz, false);
  assert.ok(path.cards.length >= 1);
  assert.equal(path.desk.projects[0].name, "Fysikprov");
  assert.match(path.packet.body, /pendel/i);
  assert.equal(path.opened.ok, true);
  assert.equal(path.opened.known, true);
  assert.equal(reloadMission(path.saved).projects[0].tasks[0].title, "Plugga pendeln");
});

test("chess analysis does not rewrite the saved game", () => {
  const start = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const saved = { fen: start, pgn: "" };
  const frames = analysisFrames(start, ["e4", "e5"]);
  const view = restoreFrame(saved, frames, 1);
  assert.equal(view.ok, true);
  assert.notEqual(view.viewFen, start);
  assert.equal(saved.fen, start);
  assert.equal(acceptEngine(start, frames[2].fen, "d2d4").reason, "stale");
  assert.equal(takeback(start, ["e4", "e5"]).fen, frames[1].fen);
  const ambiguous = clarifyMove("4k3/8/8/8/8/2N1N3/8/4K3 w - - 0 1", "d5");
  assert.equal(ambiguous.reason, "ambiguous");
  assert.ok(ambiguous.choices.length > 1);
  const promo = "8/P7/8/8/8/8/8/4K2k w - - 0 1";
  assert.ok(promotionChoices(promo, "a7", "a8").length >= 1);
  const queen = applyMove(promo, "a8=Q");
  assert.equal(queen.ok, true);
  assert.equal(outcome(queen.fen), "ongoing");
  assert.equal(outcome("k7/8/8/8/8/8/8/7K w - - 0 1"), "draw");
  let disposed = false;
  assert.equal(disposeEngine({ terminate() { disposed = true; } }).disposed, true);
  assert.equal(disposed, true);
  const clock = tickClock({ ...freshClock("bullet"), running: true, updatedAt: 0 }, "w", 1000);
  assert.equal(clock.clock.white < freshClock("bullet").white, true);
});

test("sidecar refuses a page approval flag", async () => {
  const memory = new Map();
  const storage = { async get(key) { return memory.get(key) ?? null; }, async set(key, value) { memory.set(key, value); } };
  const created = await missionHandle({ op: "project", name: "Fysikprov" }, { storage });
  assert.equal(created.desk.projects[0].name, "Fysikprov");
  const again = await missionHandle({ op: "task", title: "Läs" }, { storage });
  assert.equal(again.desk.projects[0].tasks[0].title, "Läs");
  const reloaded = await missionHandle({}, { storage });
  assert.equal(reloaded.desk.projects[0].tasks.length, 1);
  const asked = await knowledgeHandle({ op: "ask", query: "saknas", book: emptyNotebook() }, {});
  assert.equal(asked.answer.found, false);
  assert.equal(asked.answer.processing, "local");
  let sent = 0;
  const run = await automationHandle({ op: "run", template: "study", input: { approve: true, topic: "fysik" } }, {
    execute() { sent += 1; return { ok: true }; },
    permissions: { has: () => false },
  });
  assert.equal(sent, 0);
  assert.equal(run.externalActions, 0);
  const dry = await automationHandle({ op: "dry", template: "notes", input: { notes: "Pendeln", approve: true } }, { execute() { sent += 1; } });
  assert.equal(dry.externalActions, 0);
  assert.equal(sent, 0);
});

test("gateway exposes the new ops without a new brain", async () => {
  const guide = await handleModule({}, { module: "study", op: "guide", equation: "7 − 3x = 19" });
  assert.equal(guide.study.student.correct, null);
  const office = await handleModule({}, { module: "studio", op: "office", format: "docx", title: "Note", body: "Local" });
  assert.equal(office.studio.check.ok, true);
  const scene = await handleModule({}, { module: "business", op: "scenario", patch: { units: 0, fixed: 5 } });
  assert.equal(scene.business.report.negative, true);
  const device = await handleModule({}, { module: "vibe", op: "device", adapter: "wled", spec: { deviceId: "lamp" } });
  assert.equal(device.vibe.device.changed, false);
});
