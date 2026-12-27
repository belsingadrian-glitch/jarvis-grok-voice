import { addSource, answerFromNotes, emptyNotebook, makeQuiz, publicQuiz, sendToStudio } from "../../../modules/knowledge/notebook.mjs";

export async function handle(args = {}, host = {}) {
  if (host.signal?.aborted) return { ok: false, reason: "cancelled" };
  let book = args.book ?? emptyNotebook();
  if (args.op === "add") {
    const added = addSource(book, { title: args.title, body: args.body, path: args.path, revision: args.revision, page: args.page, section: args.section, tags: args.tags });
    if (!added.ok) return { ok: false, reason: added.reason, book };
    book = added.book;
  }
  if (args.op === "ask") {
    const answer = answerFromNotes(book, args.query ?? "");
    return { ok: true, book, answer: { ...answer, cloud: host.mode === "cloud", processing: host.mode === "cloud" ? "cloud" : "local" } };
  }
  if (args.op === "quiz") return { ok: true, book, quiz: publicQuiz(makeQuiz(book, args.sourceIds ?? [])) };
  if (args.op === "studio") return { ok: true, book, studio: sendToStudio(book, args.sourceIds ?? []) };
  return { ok: true, book };
}
