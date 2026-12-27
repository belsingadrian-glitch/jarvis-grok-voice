// @ts-nocheck
/** Guided practice. The student view hides the answer until a submission. */

import { addCard, projectile, reviewCard, solveLinear } from "./study.mjs";
import { pendulum, wave } from "./tutor.mjs";
import { normalizeMath } from "../shared/text.mjs";

export function startEquation(input) {
  const normalized = normalizeMath(input);
  const solved = solveLinear(normalized);
  return {
    equation: String(input),
    normalized,
    hints: solved.steps.slice(0, -1),
    hintShown: false,
    hint: null,
    answer: solved.x,
    submitted: null,
  };
}

export function showHint(state) {
  const hint = state.hints[state.hints.length - 1] ?? state.hints[0] ?? "Isolate the x term.";
  return { ...state, hintShown: true, hint };
}

export function submitEquation(state, text) {
  const value = Number(String(text ?? "").replace(",", ".").replace(/[−–—]/g, "-"));
  const ok = Number.isFinite(value) && Math.abs(value - state.answer) < 1e-6;
  return {
    ok,
    state: { ...state, submitted: { ok, given: text } },
  };
}

export function studentGuide(state) {
  return {
    equation: state.equation,
    hint: state.hintShown ? state.hint : null,
    submitted: state.submitted,
    correct: state.submitted?.ok ?? null,
  };
}

export function samples(kind, input) {
  if (kind === "projectile") {
    const angle = (Number(input.angleDeg) * Math.PI) / 180;
    const speed = Number(input.speed);
    const flight = projectile(input).time;
    return Array.from({ length: 9 }, (_, index) => {
      const t = (flight * index) / 8;
      const x = speed * Math.cos(angle) * t;
      const y = speed * Math.sin(angle) * t - 0.5 * Number(input.g ?? 9.81) * t * t;
      return { t: round(t), x: round(x), y: round(Math.max(0, y)), unit: "m" };
    });
  }
  if (kind === "pendulum") {
    return [0.25, 0.5, 1, 2, 4].map((length) => ({ length, period: pendulum({ length, g: input.g ?? 9.81 }).period, unit: "s" }));
  }
  return [1, 2, 4].map((frequency) => ({ frequency, speed: wave({ frequency, wavelength: input.wavelength ?? 2 }).speed, unit: "m/s" }));
}

export function reviewMistakes(cards, mistakes, now = Date.now()) {
  let next = cards;
  for (const item of mistakes) {
    const front = item.front ?? item.prompt;
    const back = item.back ?? item.expected;
    if (!next.some((card) => card.front === front)) next = addCard(next, front, back);
    const card = next.find((entry) => entry.front === front);
    next = reviewCard(next, card.id, 1, now);
  }
  return next;
}

function round(value) {
  return Math.round(value * 1000) / 1000;
}
