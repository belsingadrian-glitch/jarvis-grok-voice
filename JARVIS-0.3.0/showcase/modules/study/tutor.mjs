// @ts-nocheck
/** Lessons, simulations and exam prep that run without a model. */

export const LESSONS = [
  {
    id: "linear-en", lang: "en", subject: "math", title: "A linear equation",
    steps: [
      { prompt: "2x + 3 = 11. Subtract 3. What is left?", accept: ["2x=8", "2x = 8"] },
      { prompt: "Divide both sides by 2. What is x?", accept: ["4", "x=4", "x = 4"] },
    ],
  },
  {
    id: "linear-sv", lang: "sv", subject: "math", title: "En linjär ekvation",
    steps: [
      { prompt: "2x + 3 = 11. Dra bort 3. Vad återstår?", accept: ["2x=8", "2x = 8"] },
      { prompt: "Dela med 2. Vad är x?", accept: ["4", "x=4", "x = 4"] },
    ],
  },
  {
    id: "cell-en", lang: "en", subject: "biology", title: "Where ATP is made",
    steps: [
      { prompt: "Which organelle makes most of the cell's ATP?", accept: ["mitochondrion", "mitochondria"] },
    ],
  },
  {
    id: "cell-sv", lang: "sv", subject: "biology", title: "Där ATP tillverkas",
    steps: [
      { prompt: "Vilken organell tillverkar det mesta av cellens ATP?", accept: ["mitokondrie", "mitokondrier"] },
    ],
  },
];

const BANK = [
  { id: "ohm-1", lang: "en", subject: "physics", difficulty: 1, q: "12 V across 6 ohm. What is the current?", choices: ["2 A", "18 A", "72 A"], answer: 0 },
  { id: "ohm-2", lang: "en", subject: "physics", difficulty: 2, q: "A 3 ohm lamp draws 2 A. What is the voltage?", choices: ["1.5 V", "5 V", "6 V"], answer: 2 },
  { id: "wave-3", lang: "en", subject: "physics", difficulty: 3, q: "A wave at 4 Hz has wavelength 2 m. What is its speed?", choices: ["2 m/s", "6 m/s", "8 m/s"], answer: 2 },
  { id: "water", lang: "en", subject: "chemistry", difficulty: 1, q: "What is the formula of water?", choices: ["CO2", "H2O", "NaCl"], answer: 1 },
  { id: "salt", lang: "en", subject: "chemistry", difficulty: 2, q: "Which element has atomic number 11?", choices: ["Sodium", "Chlorine", "Iron"], answer: 0 },
  { id: "atp", lang: "en", subject: "biology", difficulty: 1, q: "Which organelle makes most ATP?", choices: ["Nucleus", "Mitochondrion", "Ribosome"], answer: 1 },
  { id: "photo", lang: "en", subject: "biology", difficulty: 2, q: "Photosynthesis mainly takes in which gas?", choices: ["Oxygen", "Carbon dioxide", "Nitrogen"], answer: 1 },
  { id: "mitosis", lang: "en", subject: "biology", difficulty: 3, q: "Mitosis of one body cell produces how many nuclei?", choices: ["1", "2", "4"], answer: 1 },
  { id: "ohm-1-sv", lang: "sv", subject: "physics", difficulty: 1, q: "12 V över 6 ohm. Hur stor är strömmen?", choices: ["2 A", "18 A", "72 A"], answer: 0 },
  { id: "vatten", lang: "sv", subject: "chemistry", difficulty: 1, q: "Vilken är formeln för vatten?", choices: ["CO2", "H2O", "NaCl"], answer: 1 },
  { id: "atp-sv", lang: "sv", subject: "biology", difficulty: 1, q: "Vilken organell tillverkar det mesta av ATP?", choices: ["Cellkärna", "Mitokondrie", "Ribosom"], answer: 1 },
  { id: "foto-sv", lang: "sv", subject: "biology", difficulty: 2, q: "Vilken gas tar fotosyntesen främst upp?", choices: ["Syre", "Koldioxid", "Kväve"], answer: 1 },
];

const ELEMENTS = {
  H: { z: 1, mass: 1.008, en: "Hydrogen", sv: "Väte" },
  C: { z: 6, mass: 12.011, en: "Carbon", sv: "Kol" },
  O: { z: 8, mass: 15.999, en: "Oxygen", sv: "Syre" },
  Na: { z: 11, mass: 22.99, en: "Sodium", sv: "Natrium" },
  Cl: { z: 17, mass: 35.45, en: "Chlorine", sv: "Klor" },
  Fe: { z: 26, mass: 55.845, en: "Iron", sv: "Järn" },
};

export function listLessons(lang = "en") {
  const want = lang === "sv" ? "sv" : "en";
  return LESSONS.filter((lesson) => lesson.lang === want).map(({ steps, ...rest }) => ({ ...rest, steps: steps.length }));
}

export function startLesson(id) {
  const lesson = LESSONS.find((item) => item.id === id) ?? LESSONS[0];
  return { id: lesson.id, title: lesson.title, subject: lesson.subject, lang: lesson.lang, step: 0, done: false, prompt: lesson.steps[0].prompt };
}

export function answerLesson(state, text) {
  const lesson = LESSONS.find((item) => item.id === state.id);
  if (!lesson) return { ok: false, error: "Unknown lesson.", state };
  const step = lesson.steps[state.step];
  const given = String(text ?? "").trim().toLowerCase().replace(/\s+/g, "");
  const ok = step.accept.some((item) => item.toLowerCase().replace(/\s+/g, "") === given);
  if (!ok) return { ok: false, error: "Not yet.", state };
  const next = state.step + 1;
  if (next >= lesson.steps.length) return { ok: true, state: { ...state, step: next, done: true, prompt: "Done." } };
  return { ok: true, state: { ...state, step: next, prompt: lesson.steps[next].prompt } };
}

export function pendulum({ length, g = 9.81 }) {
  const period = 2 * Math.PI * Math.sqrt(Number(length) / g);
  return {
    period: round(period),
    steps: [
      "For a small swing, the period does not depend on the mass.",
      "T = 2π √(L / g).",
      `L = ${length} m gives T ≈ ${round(period)} s.`,
    ],
  };
}

export function wave({ frequency, wavelength }) {
  const speed = Number(frequency) * Number(wavelength);
  return {
    speed: round(speed),
    steps: ["Wave speed is frequency times wavelength.", `v = ${frequency} × ${wavelength} = ${round(speed)} m/s.`],
  };
}

export function element(symbol, lang = "en") {
  const row = ELEMENTS[symbol] ?? ELEMENTS[String(symbol ?? "").replace(/^\w/, (char) => char.toUpperCase())];
  if (!row) throw new Error("That element is not in the local table.");
  return { symbol: Object.keys(ELEMENTS).find((key) => ELEMENTS[key] === row), ...row, name: lang === "sv" ? row.sv : row.en };
}

export function balanceEquation(input) {
  const text = String(input ?? "").replace(/\s+/g, "");
  const parts = text.split("=");
  if (parts.length !== 2) throw new Error("Use a form like H2+O2=H2O.");
  const left = parts[0].split("+").filter(Boolean).map(parseCompound);
  const right = parts[1].split("+").filter(Boolean).map(parseCompound);
  if (!left.length || !right.length || left.length + right.length > 5) throw new Error("Use two to five compounds.");
  const elements = [...new Set([...left, ...right].flatMap((counts) => Object.keys(counts)))];
  const total = left.length + right.length;
  const limit = 6 ** total;
  for (let index = 0; index < limit; index += 1) {
    const coeffs = [];
    let value = index;
    for (let cursor = 0; cursor < total; cursor += 1) {
      coeffs.push((value % 6) + 1);
      value = Math.floor(value / 6);
    }
    const ok = elements.every((name) => sideTotal(left, coeffs.slice(0, left.length), name) === sideTotal(right, coeffs.slice(left.length), name));
    if (!ok) continue;
    const divisor = gcdAll(coeffs);
    return {
      left: coeffs.slice(0, left.length).map((count) => count / divisor),
      right: coeffs.slice(left.length).map((count) => count / divisor),
      text: `${coeffs.slice(0, left.length).map((count) => count / divisor).join(" + ")} = ${coeffs.slice(left.length).map((count) => count / divisor).join(" + ")}`,
    };
  }
  throw new Error("Could not balance that equation.");
}

export function startAdaptive(lang = "en") {
  const pool = BANK.filter((item) => item.lang === (lang === "sv" ? "sv" : "en"));
  return { lang: lang === "sv" ? "sv" : "en", difficulty: 1, streak: 0, asked: [], correct: 0, current: pick(pool, 1, []) };
}

export function answerAdaptive(state, choice) {
  const ok = choice === state.current.answer;
  const correct = state.correct + (ok ? 1 : 0);
  const streak = ok ? state.streak + 1 : 0;
  let difficulty = state.difficulty;
  if (streak >= 2 && difficulty < 3) difficulty += 1;
  if (!ok && difficulty > 1) difficulty -= 1;
  const asked = [...state.asked, state.current.id];
  const pool = BANK.filter((item) => item.lang === state.lang);
  const current = pick(pool, difficulty, asked) ?? pick(pool, difficulty, []);
  return {
    ok,
    correctAnswer: state.current.choices[state.current.answer],
    state: { ...state, difficulty, streak: ok ? streak : 0, asked, correct, current: publicQuestion(current) },
  };
}

export function startExam(lang = "en", count = 4) {
  const pool = BANK.filter((item) => item.lang === (lang === "sv" ? "sv" : "en"));
  const questions = pool.slice(0, Math.max(1, Math.min(count, pool.length))).map(publicQuestion);
  return { lang: lang === "sv" ? "sv" : "en", index: 0, correct: 0, done: false, questions, current: questions[0] };
}

export function answerExam(exam, choice) {
  if (exam.done) return { ok: false, exam };
  const ok = choice === exam.questions[exam.index].answer;
  const index = exam.index + 1;
  const correct = exam.correct + (ok ? 1 : 0);
  if (index >= exam.questions.length) return { ok, exam: { ...exam, index, correct, done: true, current: null } };
  return { ok, exam: { ...exam, index, correct, current: exam.questions[index] } };
}

export function diagram(kind) {
  if (kind === "cell") {
    return { kind, parts: [
      { id: "membrane", label: "Membrane" },
      { id: "nucleus", label: "Nucleus" },
      { id: "mitochondrion", label: "Mitochondrion" },
    ] };
  }
  if (kind === "atom") return { kind, parts: [{ id: "proton" }, { id: "neutron" }, { id: "electron" }] };
  if (kind === "circuit") return { kind, law: "V = I·R", parts: [{ id: "cell" }, { id: "lamp" }, { id: "wire" }] };
  return { kind: "projectile", law: "range = v² sin(2θ) / g" };
}

export function clozeFromDocument(text) {
  const sentences = String(text ?? "").split(/(?<=[.!?])\s+/).map((line) => line.trim()).filter((line) => line.split(/\s+/).length > 4);
  return sentences.slice(0, 5).map((sentence) => {
    const words = sentence.replace(/[.!?]$/, "").split(/\s+/);
    const answer = [...words].reverse().find((word) => word.length > 3) ?? words.at(-1);
    return { prompt: sentence.replace(answer, "____"), answer };
  });
}

export function openStudySession(topic, now = Date.now()) {
  return { topic: String(topic || "general").slice(0, 80), started: now, events: [], closed: false };
}

export function logStudy(session, event) {
  return { ...session, events: [...session.events, { ...event, at: event.at ?? Date.now() }].slice(-80) };
}

export function closeStudy(session, score, now = Date.now()) {
  return { ...session, score: Number(score) || 0, ended: now, minutes: Math.max(1, Math.round((now - session.started) / 60000)), closed: true };
}

export function progressReport(sessions) {
  const list = sessions ?? [];
  const closed = list.filter((session) => session.closed);
  const byTopic = {};
  for (const session of closed) byTopic[session.topic] = (byTopic[session.topic] ?? 0) + 1;
  const average = closed.length ? round(closed.reduce((sum, session) => sum + (session.score || 0), 0) / closed.length) : 0;
  return { sessions: list.length, finished: closed.length, average, byTopic };
}

function publicQuestion(item) {
  if (!item) return null;
  return { id: item.id, q: item.q, choices: item.choices, answer: item.answer, difficulty: item.difficulty, subject: item.subject };
}

function pick(pool, difficulty, asked) {
  return pool.find((item) => item.difficulty === difficulty && !asked.includes(item.id))
    ?? pool.find((item) => !asked.includes(item.id))
    ?? null;
}

function parseCompound(raw) {
  const counts = {};
  for (const match of raw.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    counts[match[1]] = (counts[match[1]] ?? 0) + (match[2] ? Number(match[2]) : 1);
  }
  if (!Object.keys(counts).length) throw new Error("Use a form like H2+O2=H2O.");
  return counts;
}

function sideTotal(compounds, coeffs, elementName) {
  return compounds.reduce((sum, counts, index) => sum + coeffs[index] * (counts[elementName] ?? 0), 0);
}

function gcdAll(values) {
  return values.reduce((divisor, value) => gcd(divisor, value));
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}
