// @ts-nocheck
/** Data Claude's animated shell can bind to. This file renders nothing. */

export const UI_VERSION = "0.4.0";

export const UI_EVENTS = [
  "chess.move",
  "chess.eval",
  "chess.review",
  "study.step",
  "study.diagram",
  "business.series",
  "vibe.atmosphere",
  "studio.export",
  "mission.board",
  "knowledge.map",
  "automation.step",
];

export function uiEvent(module, name, data = {}) {
  return {
    version: UI_VERSION,
    module,
    name,
    data,
    particles: data.particles ?? null,
    atmosphere: data.atmosphere ?? null,
  };
}
