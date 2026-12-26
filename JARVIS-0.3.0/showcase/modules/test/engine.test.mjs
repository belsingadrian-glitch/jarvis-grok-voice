// @ts-nocheck
import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { askStockfish } from "../chess/engine.mjs";

test("Stockfish Lite answers 1. e4 with a legal move", async () => {
  const chess = new Chess();
  chess.move("e4");
  const thought = await askStockfish({ fen: chess.fen(), personality: "classic", control: "bullet", timeout: 20_000 });
  const uci = thought.move;
  const played = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  assert.ok(played);
});
