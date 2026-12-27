// @ts-nocheck
/** One local path across knowledge, study, mission and studio. Nothing is uploaded. */

import { addSource, cardsFromMistakes, emptyNotebook, gradeQuiz, makeQuiz, sendToStudio } from "../knowledge/notebook.mjs";
import { addProjectTask, createProject, emptyDesk, exportDesk, importDesk } from "../mission/flow.mjs";
import { emptyDocument, packOffice, rememberVersion, reopenCheck } from "../studio/pack.mjs";

export function physicsPath(now = Date.now()) {
  const added = addSource(emptyNotebook("Fysik"), {
    title: "Pendel",
    body: "En pendel med längden 1 m har perioden cirka 2 sekunder. Förändring av hastighet kallas acceleration.",
    path: "notes/pendel.txt",
    revision: 1,
    section: "Rörelse",
    tags: ["fysik"],
  }, now);
  const quiz = makeQuiz(added.book, [added.source.id]);
  const marked = gradeQuiz(quiz, { [quiz.questions[0].id]: "fel" });
  const cards = cardsFromMistakes(marked.mistakes);
  const created = createProject(emptyDesk(), "Fysikprov", now);
  const tasked = addProjectTask(created.desk, created.project.id, "Plugga pendeln", { now, note: `${cards.length} review cards` });
  const packet = sendToStudio(added.book, [added.source.id]);
  const packed = packOffice("md", { title: packet.title, body: packet.body });
  const doc = rememberVersion({ ...emptyDocument(packet.title), body: packet.body }, packed, now);
  const opened = reopenCheck(doc, packed);
  return {
    book: added.book,
    quiz: { questions: quiz.questions },
    mistakes: marked.mistakes,
    cards,
    desk: tasked.desk,
    packet,
    packed,
    opened,
    saved: exportDesk(tasked.desk),
  };
}

export function reloadMission(saved) {
  return importDesk(saved);
}
