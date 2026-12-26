// @ts-nocheck
/** Tutoring helpers that run without a model. A brain can explain the same steps later. */

const QUIZ = [
  { id: "ohm", lang: "en", q: "A lamp draws 2 A at 12 V. What is its resistance?", choices: ["4 ohm", "6 ohm", "24 ohm"], answer: 1 },
  { id: "ohm-sv", lang: "sv", q: "En lampa drar 2 A vid 12 V. Hur stor är resistansen?", choices: ["4 ohm", "6 ohm", "24 ohm"], answer: 1 },
  { id: "cell", lang: "en", q: "Which organelle makes most of a cell's ATP?", choices: ["Nucleus", "Mitochondrion", "Ribosome"], answer: 1 },
  { id: "cell-sv", lang: "sv", q: "Vilken organell tillverkar det mesta av cellens ATP?", choices: ["Cellkärna", "Mitokondrie", "Ribosom"], answer: 1 },
  { id: "water", lang: "en", q: "What is the chemical formula of water?", choices: ["CO2", "H2O", "NaCl"], answer: 1 },
  { id: "water-sv", lang: "sv", q: "Vilken är den kemiska formeln för vatten?", choices: ["CO2", "H2O", "NaCl"], answer: 1 },
];

export function quiz(lang = "en") {
  const want = lang === "sv" ? "sv" : "en";
  return QUIZ.filter((item) => item.lang === want).map(({ answer, ...rest }) => rest);
}

export function grade(id, choice) {
  const item = QUIZ.find((row) => row.id === id);
  if (!item) return { ok: false, error: "Unknown question." };
  return { ok: choice === item.answer, correct: item.choices[item.answer] };
}

export function emptyCards() {
  return [];
}

export function addCard(cards, front, back) {
  const text = String(front ?? "").trim();
  const answer = String(back ?? "").trim();
  if (!text || !answer) throw new Error("A card needs a front and a back.");
  return [...cards, { id: `${cards.length + 1}-${text.slice(0, 12)}`, front: text, back: answer, ease: 2.5, interval: 0, due: 0, reps: 0 }];
}

/** SM-2 style review. grade is 0–5. */
export function reviewCard(cards, id, grade, now = Date.now()) {
  return cards.map((card) => {
    if (card.id !== id) return card;
    const q = Math.max(0, Math.min(5, grade));
    const ease = Math.max(1.3, card.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    const reps = q < 3 ? 0 : card.reps + 1;
    const interval = reps <= 1 ? 1 : reps === 2 ? 6 : Math.round(card.interval * ease);
    const due = now + interval * 86_400_000;
    return { ...card, ease, reps, interval, due };
  });
}

export function dueCards(cards, now = Date.now()) {
  return cards.filter((card) => card.due <= now);
}

export function solveLinear(input) {
  const text = String(input ?? "").replace(/\s+/g, "");
  const parts = text.split("=");
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error("Use a form like 2x+3=11 or 3x+1=x+9.");
  const parse = (side) => {
    let a = 0;
    let b = 0;
    const terms = side.replace(/-/g, "+-").split("+").filter(Boolean);
    if (!terms.length) throw new Error("Use a form like 2x+3=11 or 3x+1=x+9.");
    for (const term of terms) {
      if (term.includes("x")) {
        const raw = term.replace("x", "");
        a += raw === "" || raw === "+" ? 1 : raw === "-" ? -1 : Number(raw);
      } else b += Number(term);
    }
    return { a, b };
  };
  const left = parse(parts[0]);
  const right = parse(parts[1]);
  const a = left.a - right.a;
  const b = right.b - left.b;
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error("Use a form like 2x+3=11 or 3x+1=x+9.");
  if (a === 0) throw new Error(b === 0 ? "Every number works." : "No solution.");
  const x = b / a;
  return {
    x,
    steps: [
      `${left.a}x + ${left.b} = ${right.a}x + ${right.b}`,
      `Move the x terms: ${a}x = ${b}`,
      `x = ${b} / ${a} = ${x}`,
    ],
  };
}

export function projectile({ speed, angleDeg, g = 9.81 }) {
  const angle = (Number(angleDeg) * Math.PI) / 180;
  const v = Number(speed);
  const range = (v * v * Math.sin(2 * angle)) / g;
  const height = (v * v * Math.sin(angle) ** 2) / (2 * g);
  const time = (2 * v * Math.sin(angle)) / g;
  return {
    range: round(range),
    height: round(height),
    time: round(time),
    steps: [
      `Split the launch into v·cos(${angleDeg}°) and v·sin(${angleDeg}°).`,
      `Time in the air is 2·v·sin(θ) / g = ${round(time)} s.`,
      `Range is v²·sin(2θ) / g = ${round(range)} m.`,
      `Peak height is v²·sin²(θ) / (2g) = ${round(height)} m.`,
    ],
  };
}

/**
 * @param {{ voltage?: number, current?: number, resistance?: number }} [input]
 */
export function ohms({ voltage, current, resistance } = {}) {
  const known = [voltage, current, resistance].filter((value) => value != null && value !== "").length;
  if (known < 2) throw new Error("Give two of voltage, current and resistance.");
  if (voltage == null || voltage === "") return { voltage: round(Number(current) * Number(resistance)), law: "V = I·R" };
  if (current == null || current === "") return { current: round(Number(voltage) / Number(resistance)), law: "I = V / R" };
  return { resistance: round(Number(voltage) / Number(current)), law: "R = V / I" };
}

export function readDocument(text) {
  const body = String(text ?? "").trim();
  const sentences = body.split(/(?<=[.!?])\s+/).filter(Boolean);
  const words = body ? body.split(/\s+/).length : 0;
  const questions = sentences.filter((line) => line.includes("?"));
  return {
    words,
    sentences: sentences.length,
    minutes: Math.max(1, Math.round(words / 200)) || 0,
    questions,
    headings: body.split("\n").filter((line) => /^#{1,3}\s|^\d+\.\s/.test(line)).map((line) => line.replace(/^#+\s/, "")),
  };
}

export function track(history, event) {
  return [{ ...event, at: event.at ?? Date.now() }, ...(history ?? [])].slice(0, 100);
}

function round(n) {
  return Math.round(n * 1000) / 1000;
}
