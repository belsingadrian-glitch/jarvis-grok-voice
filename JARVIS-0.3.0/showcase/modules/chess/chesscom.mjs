// @ts-nocheck
/** Public Chess.com Published Data API. Read-only. No passwords, cookies, or live-game help. */

const ROOT = "https://api.chess.com/pub";

export function cleanUsername(value) {
  const username = String(value ?? "").trim();
  return /^[A-Za-z0-9_]{3,25}$/.test(username) ? username : null;
}

export function endpoints(username) {
  const name = cleanUsername(username);
  if (!name) return null;
  return {
    profile: `${ROOT}/player/${name}`,
    stats: `${ROOT}/player/${name}/stats`,
    archives: `${ROOT}/player/${name}/games/archives`,
    member: `https://www.chess.com/member/${name}`,
    play: "https://www.chess.com/play",
  };
}

export function monthPgn(username, year, month) {
  const name = cleanUsername(username);
  if (!name || !year || !month) return null;
  const mm = String(month).padStart(2, "0");
  return `${ROOT}/player/${name}/games/${year}/${mm}/pgn`;
}

export function parseProfile(json) {
  if (!json || typeof json.username !== "string") return null;
  return {
    username: json.username,
    name: json.name || json.username,
    title: json.title || "",
    avatar: json.avatar || "",
    url: json.url || "",
    followers: json.followers ?? 0,
    country: typeof json.country === "string" ? json.country.split("/").pop() : "",
    joined: json.joined ?? null,
  };
}

function recordOf(row) {
  if (!row) return null;
  const record = row.record ?? {};
  const wins = record.win ?? 0;
  const losses = record.loss ?? 0;
  const draws = record.draw ?? 0;
  return { rating: row.last?.rating ?? null, wins, losses, draws, games: wins + losses + draws, best: row.best?.rating ?? null };
}

export function parseStats(json) {
  if (!json || typeof json !== "object") return null;
  return {
    rapid: recordOf(json.chess_rapid),
    blitz: recordOf(json.chess_blitz),
    bullet: recordOf(json.chess_bullet),
    daily: recordOf(json.chess_daily),
  };
}

export function splitPgn(text) {
  return String(text ?? "").split(/\n(?=\[Event )/).map((game) => game.trim()).filter((game) => game.startsWith("[Event "));
}

export function gameResult(pgn) {
  const match = String(pgn).match(/\b(1-0|0-1|1\/2-1\/2)\s*$/m) || String(pgn).match(/\[Result "(1-0|0-1|1\/2-1\/2|\*)"\]/);
  return match ? match[1] : "*";
}

export function completedGames(games) {
  return (games ?? []).map((game) => (typeof game === "string" ? { pgn: game } : game)).filter((game) => {
    const result = gameResult(game.pgn || "");
    return result === "1-0" || result === "0-1" || result === "1/2-1/2";
  });
}

export function parseMonthly(json) {
  const games = Array.isArray(json?.games) ? json.games : [];
  return completedGames(games.map((game) => ({
    pgn: game.pgn || "",
    url: game.url || "",
    timeControl: game.time_control || "",
    endTime: game.end_time ?? null,
    white: game.white?.username || "",
    black: game.black?.username || "",
  }))).filter((game) => game.pgn);
}

const SAN = /\b(?:O-O-O|O-O|[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?)\b/g;

export function openingOf(pgn) {
  const body = String(pgn).replace(/\[[^\]]+\]/g, " ").replace(/\{[^}]*\}/g, " ");
  const moves = body.match(SAN) ?? [];
  return moves.slice(0, 4).join(" ");
}

export function openingCounts(games) {
  const map = new Map();
  for (const game of games ?? []) {
    const key = openingOf(game.pgn || game) || "unparsed";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return [...map.entries()].map(([opening, count]) => ({ opening, count })).sort((a, b) => b.count - a.count);
}

export function ratingSeries(stats) {
  if (!stats) return [];
  return ["bullet", "blitz", "rapid", "daily"].flatMap((id) => {
    const row = stats[id];
    return row?.rating == null ? [] : [{ id, rating: row.rating, games: row.games }];
  });
}
