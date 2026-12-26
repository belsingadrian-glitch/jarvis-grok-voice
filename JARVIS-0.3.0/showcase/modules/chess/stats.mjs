// @ts-nocheck
export function emptyStats() {
  return { rating: 1200, games: 0, wins: 0, losses: 0, draws: 0, puzzles: 0, openings: 0, history: [] };
}

/** result: 1 win, 0 draw, -1 loss for the human. Opponent rating defaults to a club player. */
export function recordGame(stats, { result, opp = 1400, control = "blitz", personality = "classic", at = Date.now() }) {
  const base = stats ?? emptyStats();
  const expected = 1 / (1 + 10 ** ((opp - base.rating) / 400));
  const score = result === 1 ? 1 : result === 0 ? 0.5 : 0;
  const rating = Math.max(100, Math.round(base.rating + 24 * (score - expected)));
  const row = { result, opp, control, personality, at, rating };
  return {
    rating,
    games: base.games + 1,
    wins: base.wins + (result === 1 ? 1 : 0),
    losses: base.losses + (result === -1 ? 1 : 0),
    draws: base.draws + (result === 0 ? 1 : 0),
    puzzles: base.puzzles,
    openings: base.openings,
    history: [row, ...base.history].slice(0, 40),
  };
}

export function recordDrill(stats, kind) {
  const base = stats ?? emptyStats();
  return { ...base, puzzles: base.puzzles + (kind === "puzzle" ? 1 : 0), openings: base.openings + (kind === "opening" ? 1 : 0) };
}
