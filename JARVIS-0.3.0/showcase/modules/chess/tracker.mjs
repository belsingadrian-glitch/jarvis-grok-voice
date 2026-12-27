// @ts-nocheck
export function emptyTracker() {
  return { moments: [], streak: 0, bestStreak: 0, wins: 0 };
}

function stamp(moment, now) {
  return {
    id: `${now}-${moment.uci ?? moment.kind}`,
    at: now,
    kind: moment.kind,
    fen: moment.fen ?? "",
    pgn: moment.pgn ?? "",
    san: moment.san ?? "",
    uci: moment.uci ?? "",
    eval: moment.eval ?? null,
    explanation: moment.explanation ?? "",
    opening: moment.opening ?? "",
    botId: moment.botId ?? "",
  };
}

export function recordMoment(tracker, moment, now = Date.now()) {
  const base = tracker ?? emptyTracker();
  const row = stamp(moment, now);
  return { ...base, moments: [row, ...base.moments].slice(0, 200) };
}

export function recordResult(tracker, result) {
  const base = tracker ?? emptyTracker();
  const win = result === 1;
  const streak = win ? base.streak + 1 : 0;
  return { ...base, streak, bestStreak: Math.max(base.bestStreak, streak), wins: base.wins + (win ? 1 : 0) };
}

function since(now, days) {
  return now - days * 86_400_000;
}

export function trackerStats(tracker, now = Date.now()) {
  const moments = tracker?.moments ?? [];
  const count = (kind, after) => moments.filter((moment) => moment.kind === kind && moment.at >= after).length;
  return {
    lifetimeBrilliant: count("brilliant", 0),
    today: count("brilliant", since(now, 1)),
    week: count("brilliant", since(now, 7)),
    month: count("brilliant", since(now, 30)),
    rooks: count("rook", 0),
    queens: count("queen", 0),
    minors: count("minor", 0),
    bestStreak: tracker?.bestStreak ?? 0,
    streak: tracker?.streak ?? 0,
  };
}

export function replayMoment(tracker, id) {
  return tracker?.moments?.find((moment) => moment.id === id) ?? null;
}

export function exportHighlights(tracker) {
  const rows = (tracker?.moments ?? []).filter((moment) => moment.kind === "brilliant" || moment.kind === "rook" || moment.kind === "queen");
  if (!rows.length) return "";
  return rows.map((moment) => `; ${moment.explanation}\n${moment.pgn || `[FEN "${moment.fen}"]`} { ${moment.san} ${moment.eval ?? ""} }`).join("\n\n");
}

const MILESTONES = [
  { id: "first-brilliant", test: (stats) => stats.lifetimeBrilliant >= 1, name: "First brilliant" },
  { id: "five-brilliant", test: (stats) => stats.lifetimeBrilliant >= 5, name: "Five brilliants" },
  { id: "ten-brilliant", test: (stats) => stats.lifetimeBrilliant >= 10, name: "Ten brilliants" },
  { id: "rook", test: (stats) => stats.rooks >= 1, name: "Rook sacrifice" },
  { id: "rook-five", test: (stats) => stats.rooks >= 5, name: "Five rook sacrifices" },
  { id: "queen", test: (stats) => stats.queens >= 1, name: "Queen sacrifice" },
  { id: "streak-3", test: (stats) => stats.bestStreak >= 3, name: "Three-win streak" },
];

export function achievements(tracker, now = Date.now()) {
  const stats = trackerStats(tracker, now);
  return MILESTONES.filter((item) => item.test(stats)).map(({ id, name }) => ({ id, name }));
}

export function byOpening(tracker) {
  const map = new Map();
  for (const moment of tracker?.moments ?? []) {
    if (moment.kind !== "brilliant") continue;
    const key = moment.opening || "unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].map(([opening, count]) => ({ opening, count }));
}

export function byBot(tracker) {
  const map = new Map();
  for (const moment of tracker?.moments ?? []) {
    if (moment.kind !== "brilliant" || !moment.botId) continue;
    map.set(moment.botId, (map.get(moment.botId) ?? 0) + 1);
  }
  return [...map.entries()].map(([botId, count]) => ({ botId, count }));
}
