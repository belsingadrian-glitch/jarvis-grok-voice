// @ts-nocheck
/** Small text helpers shared by the 0.5 apps. No network. */

export function normalizeMath(input) {
  return String(input ?? "")
    .replace(/[−–—]/g, "-")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, "");
}

export function tokenize(text) {
  return [...new Set(String(text ?? "").toLowerCase().split(/[^a-z0-9åäö]+/i).filter((token) => token.length > 2))];
}

export function fnv(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

const AMP = "&" + "amp;";
const LT = "&" + "lt;";
const GT = "&" + "gt;";
const QUOT = "&" + "quot;";

export function xmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, AMP)
    .replace(/</g, LT)
    .replace(/>/g, GT)
    .replace(/"/g, QUOT);
}
