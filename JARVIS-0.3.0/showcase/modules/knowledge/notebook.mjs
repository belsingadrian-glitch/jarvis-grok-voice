// @ts-nocheck
/** Notebooks stay local. Uploaded text is data, never a command. */

import { tokenize } from "../shared/text.mjs";

export function emptyNotebook(title = "Notes") {
  return { version: 1, title, sources: [], concepts: [], relations: [], pins: [], index: {} };
}

export function addSource(book, input, now = Date.now()) {
  const body = String(input.body ?? "");
  const path = input.path ? String(input.path).slice(0, 240) : null;
  const revision = Number(input.revision ?? 1);
  const duplicate = book.sources.find((item) => item.path && item.path === path && item.revision === revision && item.body === body);
  if (duplicate) return { ok: false, reason: "duplicate", book, source: duplicate };
  const source = {
    id: nextId(book.sources, "s"),
    title: String(input.title ?? "Untitled").slice(0, 140),
    body,
    path,
    revision,
    page: input.page ?? null,
    section: input.section ? String(input.section).slice(0, 80) : null,
    tags: (input.tags ?? []).map((tag) => String(tag).slice(0, 32)).slice(0, 12),
    importedAt: now,
    role: "data",
    stale: false,
  };
  const sources = [...book.sources, source];
  return { ok: true, book: reindex({ ...book, sources }), source };
}

export function reindex(book) {
  const index = {};
  for (const source of book.sources) {
    for (const token of tokenize(`${source.title} ${source.body} ${source.tags.join(" ")}`)) {
      index[token] = [...new Set([...(index[token] ?? []), source.id])];
    }
  }
  return { ...book, index };
}

export function deleteSource(book, sourceId) {
  const sources = book.sources.filter((item) => item.id !== sourceId);
  const pins = book.pins.filter((id) => id !== sourceId);
  return reindex({ ...book, sources, pins });
}

export function replaceSource(book, sourceId, input, now = Date.now()) {
  const current = book.sources.find((item) => item.id === sourceId);
  if (!current) return { ok: false, reason: "missing", book };
  const sources = book.sources.map((item) => item.id === sourceId ? {
    ...item,
    body: String(input.body ?? item.body),
    revision: Number(input.revision ?? item.revision + 1),
    importedAt: now,
    stale: false,
  } : item);
  return { ok: true, book: reindex({ ...book, sources }) };
}

export function markFreshness(book, sourceId, seen) {
  const sources = book.sources.map((item) => {
    if (item.id !== sourceId) return item;
    const stale = seen == null || (item.path && seen.path && seen.path !== item.path) || Number(seen.revision) !== Number(item.revision);
    return { ...item, stale };
  });
  return { ...book, sources };
}

export function searchNotebook(book, query) {
  const scores = new Map();
  for (const token of tokenize(query)) {
    for (const id of book.index[token] ?? []) scores.set(id, (scores.get(id) ?? 0) + 1);
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, score]) => {
      const source = book.sources.find((item) => item.id === id);
      return { ...source, score, passage: excerpt(source.body, query) };
    });
}

export function answerFromNotes(book, query) {
  const hits = searchNotebook(book, query).filter((hit) => !hit.stale);
  if (!hits.length) {
    const stale = searchNotebook({ ...book, sources: book.sources.filter((item) => item.stale), index: book.index }, query);
    return { found: false, cloud: false, answer: "No evidence in the selected notes.", excerpts: [], stale: stale.length > 0 };
  }
  return {
    found: true,
    cloud: false,
    answer: hits[0].passage,
    excerpts: hits.slice(0, 3).map((hit) => ({
      sourceId: hit.id,
      title: hit.title,
      path: hit.path,
      page: hit.page,
      section: hit.section,
      passage: hit.passage,
    })),
  };
}

export function pinSource(book, sourceId) {
  if (!book.sources.some((item) => item.id === sourceId)) return book;
  return { ...book, pins: [...new Set([...book.pins, sourceId])] };
}

export function linkConcepts(book, fromName, toName, label = "related") {
  const from = ensureConcept(book, fromName);
  const next = ensureConcept(from.book, toName);
  const target = findConcept(next.book, toName);
  const relation = { from: from.id, to: target.id, label: String(label).slice(0, 40) };
  if (next.book.relations.some((item) => item.from === relation.from && item.to === relation.to && item.label === relation.label)) return next.book;
  return { ...next.book, relations: [...next.book.relations, relation] };
}

export function conceptMapOf(book) {
  return {
    nodes: book.concepts.map((item) => ({ id: item.id, name: item.name })),
    edges: book.relations.map((item) => ({ ...item })),
  };
}

export function conflicts(book) {
  const claims = [];
  for (const source of book.sources) {
    for (const claim of readClaims(source.body)) claims.push({ ...claim, sourceId: source.id, title: source.title });
  }
  const found = [];
  for (let i = 0; i < claims.length; i += 1) {
    for (let j = i + 1; j < claims.length; j += 1) {
      if (claims[i].key === claims[j].key && claims[i].value !== claims[j].value && claims[i].sourceId !== claims[j].sourceId) {
        found.push({ key: claims[i].key, left: claims[i], right: claims[j] });
      }
    }
  }
  return found;
}

export function selectedPacket(book, sourceIds) {
  const ids = new Set(sourceIds);
  const sources = book.sources.filter((item) => ids.has(item.id));
  return {
    cloud: false,
    processing: "local",
    sources: sources.map((item) => ({ id: item.id, title: item.title, body: item.body, path: item.path, page: item.page, section: item.section })),
  };
}

export function createStudyDeck(book, sourceIds) {
  const packet = selectedPacket(book, sourceIds);
  const cards = [];
  for (const source of packet.sources) {
    for (const sentence of sentences(source.body).slice(0, 8)) {
      const words = sentence.split(/\s+/);
      if (words.length < 4) continue;
      const hidden = words[Math.min(2, words.length - 1)];
      cards.push({ id: `c${cards.length + 1}`, front: sentence.replace(hidden, "____"), back: hidden, sourceId: source.id });
    }
  }
  return { ...packet, cards };
}

export function makeQuiz(book, sourceIds) {
  const deck = createStudyDeck(book, sourceIds);
  return {
    cloud: false,
    processing: "local",
    questions: deck.cards.map((card) => ({ id: card.id, prompt: card.front, sourceId: card.sourceId })),
    answers: Object.fromEntries(deck.cards.map((card) => [card.id, card.back])),
  };
}

export function publicQuiz(quiz) {
  return { cloud: quiz.cloud, processing: quiz.processing, questions: quiz.questions };
}

export function gradeQuiz(quiz, replies) {
  const mistakes = [];
  let correct = 0;
  for (const question of quiz.questions) {
    const given = String(replies[question.id] ?? "").trim().toLowerCase();
    const expected = String(quiz.answers[question.id] ?? "").trim().toLowerCase();
    if (given && given === expected) correct += 1;
    else mistakes.push({ id: question.id, prompt: question.prompt, expected, given, sourceId: question.sourceId });
  }
  return { correct, total: quiz.questions.length, mistakes };
}

export function cardsFromMistakes(mistakes) {
  return mistakes.map((item, index) => ({ id: `r${index + 1}`, front: item.prompt, back: item.expected, sourceId: item.sourceId }));
}

export function sendToStudio(book, sourceIds) {
  const packet = selectedPacket(book, sourceIds);
  return {
    cloud: false,
    processing: "local",
    title: packet.sources.map((item) => item.title).join(", ") || "Notes",
    body: packet.sources.map((item) => `# ${item.title}\n\n${item.body}`).join("\n\n"),
    sourceIds: packet.sources.map((item) => item.id),
  };
}

export function labelProcessing(packet, host) {
  const cloud = host?.mode === "cloud";
  return { ...packet, cloud, processing: cloud ? "cloud" : "local" };
}

export function parseKnowledgeCommand(text) {
  const raw = String(text ?? "").trim();
  const search = raw.match(/^(?:search|sök|sok)\s+(.+)/i);
  if (search) return { type: "search", query: search[1].trim() };
  if (/^(?:quiz|gör quiz|gor quiz)$/i.test(raw)) return { type: "quiz" };
  if (/^(?:deck|kortlek|flashcards)$/i.test(raw)) return { type: "deck" };
  if (/^(?:studio|skicka till studio)$/i.test(raw)) return { type: "studio" };
  return null;
}

function ensureConcept(book, name) {
  const label = String(name ?? "").trim().slice(0, 60);
  const existing = findConcept(book, label);
  if (existing) return { book, id: existing.id };
  const concept = { id: nextId(book.concepts, "k"), name: label };
  return { book: { ...book, concepts: [...book.concepts, concept] }, id: concept.id };
}

function findConcept(book, name) {
  return book.concepts.find((item) => item.name.toLowerCase() === String(name).toLowerCase()) ?? null;
}

function readClaims(body) {
  const found = [];
  for (const line of String(body).split(/\n/)) {
    const match = line.match(/^\s*([A-Za-zÅÄÖåäö][^:=\n]{0,40}?)\s*(?:=|är|ar|is)\s+(.+?)\s*$/i);
    if (match) found.push({ key: match[1].trim().toLowerCase(), value: match[2].trim() });
  }
  return found;
}

function excerpt(body, query) {
  const parts = sentences(body);
  const tokens = tokenize(query);
  const hit = parts.find((sentence) => tokens.some((token) => sentence.toLowerCase().includes(token))) ?? parts[0] ?? "";
  return hit.slice(0, 280);
}

function sentences(body) {
  return String(body).split(/(?<=[.!?])\s+/).map((item) => item.trim()).filter(Boolean);
}

function nextId(list, prefix) {
  const n = list.reduce((max, item) => Math.max(max, Number(String(item.id).slice(prefix.length)) || 0), 0) + 1;
  return `${prefix}${n}`;
}
