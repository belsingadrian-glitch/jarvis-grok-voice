// @ts-nocheck
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { goCommand, optionCommands, personalityById } from "./content.mjs";
import { chooseLine, parseBestMove, parseInfo } from "./pick.mjs";

const require = createRequire(import.meta.url);
const ENGINE_FILE = join(dirname(fileURLToPath(import.meta.url)), "vendor", "stockfish-19-lite-single.cjs");

let chain = Promise.resolve();
let engine;

function boot() {
  if (engine) return engine;
  const start = require(ENGINE_FILE);
  engine = start();
  engine.listener = () => {};
  return engine;
}

function once(timeoutMs) {
  const eng = boot();
  const lines = [];
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      eng.listener = () => {};
      try { eng.processCommand("stop"); } catch { /* already idle */ }
      reject(new Error("Stockfish timed out"));
    }, timeoutMs);
    eng.listener = (line) => {
      const text = String(line);
      lines.push(text);
      if (parseBestMove(text)) {
        clearTimeout(timer);
        eng.listener = () => {};
        resolve(lines);
      }
    };
  });
}

/** One Stockfish search. Calls are queued so a single Lite process is not re-entered. */
export function askStockfish({ fen, personality = "classic", control = "blitz", timeout = 12_000 } = {}) {
  const run = chain.then(async () => {
    const person = personalityById(personality);
    const eng = boot();
    const ready = once(timeout);
    eng.processCommand("uci");
    eng.processCommand("isready");
    eng.processCommand("ucinewgame");
    for (const command of optionCommands(person)) eng.processCommand(command);
    eng.processCommand(`position fen ${fen}`);
    eng.processCommand(goCommand(control));
    const lines = await ready;
    const infos = [];
    for (const line of lines) {
      const info = parseInfo(line);
      if (info) infos[info.multipv - 1] = info;
    }
    const packed = infos.filter(Boolean);
    const best = parseBestMove(lines.at(-1));
    if (best && best !== "(none)" && !packed.some((line) => line.move === best)) {
      packed.push({ multipv: packed.length + 1, move: best, cp: packed[0]?.cp ?? 0, mate: packed[0]?.mate ?? null });
    }
    const chosen = chooseLine(person.id, fen, packed.length ? packed : [{ move: best, cp: 0, mate: null }]);
    if (!chosen?.move || chosen.move === "(none)") throw new Error("Stockfish returned no move");
    return { move: chosen.move, cp: chosen.cp, mate: chosen.mate, lines: packed, name: "Stockfish 19 Lite" };
  });
  chain = run.then(() => {}, () => {});
  return run;
}

export function stockfishAvailable() {
  return true;
}
