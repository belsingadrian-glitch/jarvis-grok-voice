import { createServerFn } from "@tanstack/react-start";
import { parseMonthly, parseProfile, parseStats, ratingSeries } from "../../../JARVIS-0.3.0/showcase/modules/chess/chesscom.mjs";

const UA = "JARVIS-local-study/0.5 (public profile read; no live assistance)";

type Payload = {
  ok: boolean;
  error: string;
  username: string;
  name: string;
  title: string;
  followers: number;
  country: string;
  url: string;
  ratings: { id: string; rating: number; games: number }[];
  games: { pgn: string; white: string; black: string; url: string }[];
};

const empty: Payload = { ok: false, error: "", username: "", name: "", title: "", followers: 0, country: "", url: "", ratings: [], games: [] };

function usernameOf(input: unknown) {
  const data = (input ?? {}) as { username?: string };
  const username = String(data.username ?? "").trim();
  if (!/^[A-Za-z0-9_]{3,25}$/.test(username)) throw new Error("Use a public Chess.com username. No password.");
  return username;
}

async function readJson(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Chess.com returned ${res.status}.`);
  return res.json();
}

export const chessComPublic = createServerFn({ method: "POST" })
  .validator(usernameOf)
  .handler(async ({ data }): Promise<Payload> => {
    const profileJson = await readJson(`https://api.chess.com/pub/player/${data}`);
    if (!profileJson) return { ...empty, error: "No public player with that username." };
    const statsJson = await readJson(`https://api.chess.com/pub/player/${data}/stats`).catch(() => null);
    const archives = await readJson(`https://api.chess.com/pub/player/${data}/games/archives`).catch(() => null);
    const list = Array.isArray(archives?.archives) ? archives.archives as string[] : [];
    const latest = list.at(-1);
    const monthly = latest?.startsWith("https://api.chess.com/pub/") ? await readJson(latest).catch(() => null) : null;
    const profile = parseProfile(profileJson);
    const ratings = ratingSeries(parseStats(statsJson)).map((row: { id: string; rating: number; games: number }) => ({
      id: String(row.id),
      rating: Number(row.rating),
      games: Number(row.games),
    }));
    const games = parseMonthly(monthly).slice(0, 8).map((game: { pgn?: string; white?: string; black?: string; url?: string }) => ({
      pgn: String(game.pgn ?? ""),
      white: String(game.white ?? ""),
      black: String(game.black ?? ""),
      url: String(game.url ?? ""),
    }));
    return {
      ok: true,
      error: "",
      username: String(profile?.username ?? data),
      name: String(profile?.name ?? data),
      title: String(profile?.title ?? ""),
      followers: Number(profile?.followers ?? 0),
      country: String(profile?.country ?? ""),
      url: String(profile?.url ?? ""),
      ratings,
      games,
    };
  });
