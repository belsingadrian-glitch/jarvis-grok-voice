// @ts-nocheck
/** A personal index. Documents stay in the object you pass in. */

export function emptyLab(name = "Lab") {
  return { name, docs: [], index: {}, notes: [], concepts: [], relations: [], sessions: [] };
}

export function addDocument(lab, { title, body, source }) {
  const doc = {
    id: lab.docs.length + 1,
    title: String(title ?? "Untitled").slice(0, 140),
    body: String(body ?? ""),
    source: source ? String(source).slice(0, 180) : null,
  };
  const index = { ...lab.index };
  for (const token of tokenize(`${doc.title} ${doc.body}`)) index[token] = [...new Set([...(index[token] ?? []), doc.id])];
  return { ...lab, docs: [...lab.docs, doc], index };
}

export function searchLab(lab, query) {
  const scores = new Map();
  for (const token of tokenize(query)) {
    for (const id of lab.index[token] ?? []) scores.set(id, (scores.get(id) ?? 0) + 1);
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, score]) => ({ ...lab.docs.find((doc) => doc.id === id), score }));
}

export function addNotebook(lab, text) {
  const note = { id: lab.notes.length + 1, text: String(text).slice(0, 2000) };
  return { ...lab, notes: [...lab.notes, note] };
}

export function addConcept(lab, name) {
  const label = String(name ?? "").trim().slice(0, 60);
  if (!label) throw new Error("A concept needs a name.");
  if (lab.concepts.some((item) => item.name.toLowerCase() === label.toLowerCase())) return lab;
  return { ...lab, concepts: [...lab.concepts, { id: lab.concepts.length + 1, name: label }] };
}

export function relate(lab, fromName, toName, label = "related") {
  const from = ensure(lab, fromName);
  const next = ensure(from, toName);
  const source = findConcept(next, fromName);
  const target = findConcept(next, toName);
  const relation = { from: source.id, to: target.id, label: String(label).slice(0, 40) };
  if (next.relations.some((item) => item.from === relation.from && item.to === relation.to && item.label === relation.label)) return next;
  return { ...next, relations: [...next.relations, relation] };
}

export function unlink(lab, fromName, toName) {
  const source = findConcept(lab, fromName);
  const target = findConcept(lab, toName);
  if (!source || !target) return lab;
  return { ...lab, relations: lab.relations.filter((item) => !(item.from === source.id && item.to === target.id)) };
}

export function conceptMap(lab) {
  return {
    nodes: lab.concepts.map((concept) => ({ id: concept.id, name: concept.name })),
    edges: lab.relations.map((relation) => ({ ...relation })),
  };
}

export function saveResearch(lab, title) {
  const session = { id: lab.sessions.length + 1, title: String(title ?? "Session").slice(0, 80), docs: lab.docs.length, at: Date.now() };
  return { ...lab, sessions: [...lab.sessions, session] };
}

export function exportLab(lab) {
  return JSON.stringify(lab);
}

export function importLab(json) {
  const data = JSON.parse(json);
  if (!data || !Array.isArray(data.docs) || !data.index) throw new Error("A lab needs docs and an index.");
  return { notes: [], concepts: [], relations: [], sessions: [], name: "Lab", ...data };
}

function ensure(lab, name) {
  return lab.concepts.some((item) => item.name.toLowerCase() === String(name).toLowerCase()) ? lab : addConcept(lab, name);
}

function findConcept(lab, name) {
  return lab.concepts.find((item) => item.name.toLowerCase() === String(name).toLowerCase()) ?? null;
}

function tokenize(text) {
  return [...new Set(String(text ?? "").toLowerCase().split(/[^a-z0-9åäö]+/i).filter((token) => token.length > 2))];
}
