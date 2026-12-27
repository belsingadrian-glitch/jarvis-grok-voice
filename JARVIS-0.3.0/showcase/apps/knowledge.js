import { button, el, scope } from "./kit.js";
import { addSource, answerFromNotes, createStudyDeck, emptyNotebook, makeQuiz, parseKnowledgeCommand, publicQuiz, sendToStudio } from "../modules/knowledge/notebook.mjs";

export const id = "knowledge";
export const title = { en: "Knowledge", sv: "Kunskap" };
let book = emptyNotebook();

export function mount(root, ctx = {}) {
  book = ctx.book ?? emptyNotebook();
  root.replaceChildren();
  scope(root, `.jarvis-knowledge button{min-height:44px}`);
  const box = document.createElement("textarea");
  box.setAttribute("aria-label", ctx.lang === "sv" ? "Anteckning" : "Note");
  const out = el("p", ctx.lang === "sv" ? "Inget bevis ännu." : "No evidence yet.");
  root.append(el("h2", title[ctx.lang] ?? title.en), box, button(ctx.lang === "sv" ? "Spara" : "Save", () => {
    const added = addSource(book, { title: box.value.slice(0, 48) || "Note", body: box.value, path: "pasted" });
    if (added.ok) book = added.book;
    out.textContent = added.ok ? added.source.id : added.reason;
    ctx.onbook?.(book);
  }), button(ctx.lang === "sv" ? "Sök" : "Search", () => {
    const answer = answerFromNotes(book, box.value);
    out.textContent = answer.found ? answer.excerpts[0].passage : answer.answer;
  }), button("Deck", () => { out.textContent = `${createStudyDeck(book, book.sources.map((item) => item.id)).cards.length}`; }), button("Quiz", () => {
    const quiz = publicQuiz(makeQuiz(book, book.sources.map((item) => item.id)));
    out.textContent = quiz.questions[0]?.prompt ?? "No quiz.";
  }), button("Studio", () => { out.textContent = sendToStudio(book, book.sources.map((item) => item.id)).processing; }), out);
  root.classList.add("jarvis-knowledge");
}

export function leave() {}

export function command(text) {
  return parseKnowledgeCommand(text);
}
