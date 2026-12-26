// @ts-nocheck
import { controlById } from "./content.mjs";

export function freshClock(controlId) {
  const control = controlById(controlId);
  return {
    control: control.id,
    white: control.initial,
    black: control.initial,
    increment: control.increment,
    running: false,
    updatedAt: 0,
  };
}

export function startClock(clock, now) {
  if (clock.white == null) return { ...clock, running: false, updatedAt: now };
  return { ...clock, running: true, updatedAt: now };
}

/** Subtract elapsed time from the side to move. Returns a flag when that side's time is gone. */
export function tickClock(clock, turn, now) {
  if (!clock.running || clock.white == null) return { clock, flag: null };
  const elapsed = Math.max(0, now - clock.updatedAt);
  const key = turn === "b" ? "black" : "white";
  const left = clock[key] - elapsed;
  const next = { ...clock, [key]: left, updatedAt: now };
  if (left <= 0) return { clock: { ...next, [key]: 0, running: false }, flag: turn };
  return { clock: next, flag: null };
}

export function afterMove(clock, turn, now) {
  if (clock.white == null) return { ...clock, updatedAt: now, running: false };
  const key = turn === "b" ? "black" : "white";
  return {
    ...clock,
    [key]: Math.max(0, clock[key]) + clock.increment,
    updatedAt: now,
    running: true,
  };
}

export function stopClock(clock) {
  return { ...clock, running: false };
}

export function formatMs(ms) {
  if (ms == null) return "∞";
  const safe = Math.max(0, ms);
  const total = Math.ceil(safe / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
