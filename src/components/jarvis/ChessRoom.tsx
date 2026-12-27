import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Line as EvalLine, LineChart, ResponsiveContainer } from "recharts";
import { chessComPublic } from "@/lib/jarvis/chesspub";
import { CONTROLS, OPENINGS, PUZZLES, goCommand, optionCommands } from "../../../JARVIS-0.3.0/showcase/modules/chess/content.mjs";
import { formatMs } from "../../../JARVIS-0.3.0/showcase/modules/chess/clock.mjs";
import { chooseLine, parseBestMove, parseInfo } from "../../../JARVIS-0.3.0/showcase/modules/chess/pick.mjs";
import { engineReply, loadPgnGame, newGame, resign, startOpening, startPuzzle, tick, userMove, voiceMove } from "../../../JARVIS-0.3.0/showcase/modules/chess/session.mjs";
import { emptyStats } from "../../../JARVIS-0.3.0/showcase/modules/chess/stats.mjs";
import { BOTS, botById, botsByTier, chooseBotMove, goFor } from "../../../JARVIS-0.3.0/showcase/modules/chess/bots.mjs";
import { classifyMove, explainMove, mateShape } from "../../../JARVIS-0.3.0/showcase/modules/chess/classify.mjs";
import { cancelEffect, celebrationFor, particleHint, startEffect } from "../../../JARVIS-0.3.0/showcase/modules/chess/celebrate.mjs";
import { achievements, byBot, byOpening, emptyTracker, exportHighlights, recordMoment, recordResult, trackerStats } from "../../../JARVIS-0.3.0/showcase/modules/chess/tracker.mjs";
import { BOARDS, PIECE_SETS, applyLook, boardById, emptyLook, rememberLook } from "../../../JARVIS-0.3.0/showcase/modules/chess/workshop.mjs";
import { addTrack, currentTrack, duck, emptyPlayer, musicGain, nextTrack, prevTrack, removeTrack, setPlaying, setRepeat, setShuffle, setVolume } from "../../../JARVIS-0.3.0/showcase/modules/chess/playlist.mjs";
import { endpoints, openingCounts } from "../../../JARVIS-0.3.0/showcase/modules/chess/chesscom.mjs";
import { analysisIntent, arrowsFrom, candidateText, hintText, threats } from "../../../JARVIS-0.3.0/showcase/modules/chess/train.mjs";
import { motionPlan, squarePoint } from "../../../JARVIS-0.3.0/showcase/modules/chess/motion.mjs";
import { exploreOpenings, sansFromPgn } from "../../../JARVIS-0.3.0/showcase/modules/chess/explore.mjs";

const FILES = "abcdefgh";
const LOOK_KEY = "jarvis-chess-look";
const LOOKS_KEY = "jarvis-chess-looks";
const TRACK_KEY = "jarvis-chess-tracker";
const AUDIO_KEY = "jarvis-chess-audio";
const STATS_KEY = "jarvis-chess-stats";
const SAVED_KEY = "jarvis-chess-saved";
const PATHS: Record<string, string> = {
  p: "M22.5 12.5a4.2 4.2 0 0 1 3.4 6.8c2.4 1.2 3.8 3.4 3.4 6.4-.6 4-3.4 5.6-6.8 6.2V34h12.2c.8 1.2.2 2.4-1.6 2.8H12c-1.8-.4-2.4-1.6-1.6-2.8h12.1v-2.1c-3.4-.6-6.2-2.2-6.8-6.2-.4-3 1-5.2 3.4-6.4a4.2 4.2 0 0 1 3.4-6.8z",
  r: "M12 36h21v-3H12zm1.5-4h18V20h-18zm-2-13h22v-3.2h-4.2V10h-3.4v5.8h-6.8V10H14v5.8H9.5z",
  n: "M34 35H15c.4-2.4 2.4-3.6 5-4.4l-2-3.6C13 25.2 11 20 14 15.2 16.2 11.6 21 9.4 24.6 11l-1.4-3.2c2.8-2.2 7.2-1.2 8.8 2 .8 1.6.2 3-.6 4.2 2.8.8 4.6 3.2 4.2 6.2-.4 2.4-2 3.8-1.4 6.4 1.6 1.2 3.2 2.8 3.2 5.2.2 1.2.2 2.4-.4 3.2z",
  b: "M22.5 8.2a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM22.5 13.2a4 4 0 0 1 3.2 6.4c3.6 2 5.8 5.6 4.6 10.2-1.4 5.2-5.2 7.4-7.8 7.4s-6.4-2.2-7.8-7.4c-1.2-4.6 1-8.2 4.6-10.2a4 4 0 0 1 3.2-6.4zM13 36.2h19c.6 1.2 0 2.4-1.8 2.6H14.8c-1.8-.2-2.4-1.4-1.8-2.6z",
  q: "M12 31.5 15.2 16l4.4 8.2L22.5 12l2.9 12.2L29.8 16 33 31.5zM14.2 15.2a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm8.3-4a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm8.3 4a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM12.2 36h20.6c.8 1.2.1 2.6-2 2.8H14.2c-2.1-.2-2.8-1.6-2-2.8z",
  k: "M20.6 6.2h3.8V10h4.2v3.6h-4.2v3.2h-3.8v-3.2H16.4V10h4.2zM16 18.4h13v2.8H16zM14.4 33.2c.6-8.2 3.4-13.2 8.1-13.2s7.5 5 8.1 13.2c-2.2-1.4-5-2.2-8.1-2.2s-5.9.8-8.1 2.2zM12 36.4h21c.6 1.2-.2 2.4-2.2 2.6H14.2c-2-.2-2.8-1.4-2.2-2.6z",
};
const PIXELS: Record<string, string[]> = {
  p: ["..#..", ".###.", "..#..", ".###.", "#####"],
  r: ["#.#.#", "#####", ".###.", ".###.", "#####"],
  n: [".###.", "#.#..", "###..", ".###.", "#####"],
  b: ["..#..", ".###.", "..#..", ".###.", "#####"],
  q: ["#.#.#", ".###.", "..#..", ".###.", "#####"],
  k: ["..#..", "#####", "..#..", ".###.", "#####"],
};

type Move = { from: string; to: string; san: string; uci: string; promotion: string | null; captured?: string | null; color?: string };
type Game = ReturnType<typeof newGame>;
type Stats = ReturnType<typeof emptyStats>;
type LineInfo = { move: string | null; cp: number | null; mate: number | null };
type Search = { fen: string; personality: string; control: string; resolve: (thought: LineInfo & { lines: LineInfo[] }) => void; infos: LineInfo[] };
type Tab = "play" | "bots" | "tracker" | "themes" | "music" | "chesscom" | "train";
type Effect = {
  kind: string;
  title: string;
  line: string;
  durationMs: number;
  cancelled?: boolean;
  zoom?: number;
  sound?: { freq: number; dur: number }[] | null;
  commentator?: boolean;
  badge?: { color: string; marks: string } | null;
  particles?: number;
  blocksClock?: boolean;
} | null;

export function ChessRoom() {
  const loadPublic = useServerFn(chessComPublic);
  const worker = useRef<Worker | null>(null);
  const job = useRef<Search | null>(null);
  const queued = useRef<Search | null>(null);
  const linesFor = useRef<{ fen: string; lines: LineInfo[] }>({ fen: "", lines: [] });
  const urls = useRef<Map<string, string>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [stats, setStats] = useState<Stats>(emptyStats());
  const [game, setGame] = useState<Game>(() => newGame({ stats: emptyStats(), theme: "classic", personality: "jarvis" }));
  const [saved, setSaved] = useState<{ pgn: string; note: string }[]>([]);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [selected, setSelected] = useState<string | null>(null);
  const [promo, setPromo] = useState<Move[] | null>(null);
  const [saying, setSaying] = useState("knight f3");
  const [pgnText, setPgnText] = useState("");
  const [banner, setBanner] = useState("Local training. Hints stay on this board.");
  const [graph, setGraph] = useState<{ ply: number; cp: number; fen: string }[]>([]);
  const [viewFen, setViewFen] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [analysis, setAnalysis] = useState("Stockfish has not searched yet.");
  const [look, setLook] = useState(emptyLook());
  const [looks, setLooks] = useState<ReturnType<typeof emptyLook>[]>([]);
  const [tracker, setTracker] = useState(emptyTracker());
  const [player, setPlayer] = useState(emptyPlayer());
  const [tab, setTab] = useState<Tab>("play");
  const [effect, setEffect] = useState<Effect>(null);
  const [training, setTraining] = useState(true);
  const [lang, setLang] = useState<"en" | "sv">("en");
  const [reduced, setReduced] = useState(false);
  const [flight, setFlight] = useState<{ from: string; to: string; phase: "start" | "end" } | null>(null);
  const [drag, setDrag] = useState<{ sq: string; dx: number; dy: number } | null>(null);
  const [username, setUsername] = useState("");
  const [account, setAccount] = useState<string>("");
  const [zoom, setZoom] = useState(1);
  const dragOrigin = useRef<{ x: number; y: number; sq: string } | null>(null);

  const motion = motionPlan({ intensity: look.intensity, reduced });
  const board = boardById(look.board);
  const bot = botById(game.personality);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    try {
      const loaded = localStorage.getItem(STATS_KEY);
      const games = localStorage.getItem(SAVED_KEY);
      const storedLook = localStorage.getItem(LOOK_KEY);
      const storedLooks = localStorage.getItem(LOOKS_KEY);
      const storedTracker = localStorage.getItem(TRACK_KEY);
      const storedAudio = localStorage.getItem(AUDIO_KEY);
      if (loaded) {
        const next = JSON.parse(loaded) as Stats;
        setStats(next);
        setGame((current: Game) => ({ ...current, stats: next }));
      }
      if (games) setSaved(JSON.parse(games));
      if (storedLook) setLook({ ...emptyLook(), ...JSON.parse(storedLook) });
      if (storedLooks) setLooks(JSON.parse(storedLooks));
      if (storedTracker) setTracker({ ...emptyTracker(), ...JSON.parse(storedTracker) });
      if (storedAudio) setPlayer((current) => ({ ...current, ...JSON.parse(storedAudio), tracks: [], playing: false }));
    } catch {
      /* ignore a bad local save */
    }
  }, []);

  useEffect(() => {
    const onSpeech = (event: Event) => {
      const active = Boolean((event as CustomEvent).detail?.active);
      setPlayer((current: { volumes: { music: number } }) => duck(current, active));
    };
    window.addEventListener("jarvis-speech", onSpeech);
    return () => window.removeEventListener("jarvis-speech", onSpeech);
  }, []);

  useEffect(() => {
    const engine = new Worker("/stockfish/stockfish-19-lite-single.js");
    worker.current = engine;
    engine.onmessage = (event) => {
      const line = String(event.data ?? "");
      const current = job.current;
      if (!current) return;
      const info = parseInfo(line);
      if (info) current.infos[info.multipv - 1] = { move: info.move, cp: info.cp, mate: info.mate };
      linesFor.current = { fen: current.fen, lines: current.infos.filter(Boolean) };
      const best = parseBestMove(line);
      if (!best) return;
      const finished = current;
      job.current = null;
      const lines = finished.infos.filter(Boolean);
      if (queued.current) {
        const next = queued.current;
        queued.current = null;
        beginSearch(next);
        finished.resolve({ move: null, cp: null, mate: null, lines });
        return;
      }
      const picked = chooseThought(finished.personality, finished.fen, lines.length ? lines : [{ move: best, cp: null, mate: null }]);
      const move = !picked?.move || picked.move === "(none)" ? null : picked.move;
      finished.resolve({ move, cp: picked?.cp ?? null, mate: picked?.mate ?? null, lines });
    };
    engine.postMessage("uci");
    return () => {
      engine.postMessage("quit");
      engine.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    if (game.over || game.mode !== "game" || game.turn === game.human) return;
    let cancel = false;
    const fen = game.fen;
    setThinking(true);
    void think(fen, game.personality, game.control).then((thought) => {
      if (cancel || !thought?.move) {
        setThinking(false);
        return;
      }
      const side = fen.split(" ")[1];
      const whiteCp = side === "w" ? thought.cp : thought.cp == null ? null : -thought.cp;
      setAnalysis(thought.mate != null ? `Mate in ${Math.abs(thought.mate)}.` : `Eval ${whiteCp ?? 0} for White.`);
      if (typeof whiteCp === "number") setGraph((points) => [...points, { ply: points.length + 1, cp: whiteCp, fen }].slice(-40));
      setGame((current: Game) => {
        if (current.fen !== fen || current.over) return current;
        return engineReply(current, thought.move, thought, Date.now()).state;
      });
      setThinking(false);
    }).catch(() => setThinking(false));
    return () => {
      cancel = true;
    };
  }, [game.fen, game.turn, game.over, game.mode, game.human, game.personality, game.control]);

  useEffect(() => {
    if (!training || game.over || viewFen || game.mode !== "game" || game.turn !== game.human) return;
    let cancel = false;
    const fen = game.fen;
    void think(fen, "jarvis", "rapid").then((thought) => {
      if (cancel) return;
      const best = thought.lines?.[0];
      if (best?.cp != null) {
        const side = fen.split(" ")[1];
        const whiteCp = side === "w" ? best.cp : -best.cp;
        setAnalysis(`Training eval ${whiteCp} for White. ${candidateText(thought.lines, lang)}`);
      }
    });
    return () => {
      cancel = true;
    };
  }, [training, game.fen, game.turn, game.over, game.mode, viewFen, lang]);

  useEffect(() => {
    if (game.over || game.mode !== "game" || game.clock.white == null) return;
    const id = window.setInterval(() => setGame((current: Game) => tick(current, Date.now())), 200);
    return () => window.clearInterval(id);
  }, [game.over, game.mode, game.clock.white]);

  useEffect(() => {
    if (!game.stats) return;
    setStats(game.stats);
    localStorage.setItem(STATS_KEY, JSON.stringify(game.stats));
  }, [game.stats]);

  useEffect(() => {
    if (!game.over || !game.pgn || game.mode !== "game") return;
    setSaved((list) => {
      if (list[0]?.pgn === game.pgn) return list;
      const next = [{ pgn: game.pgn, note: game.note || "Saved game" }, ...list].slice(0, 12);
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
    setTracker((current) => {
      const score = (game as Game & { result?: number }).result;
      if (score == null) return current;
      const next = recordResult(current, score);
      const worst = Math.min(...graph.map((point) => point.cp), 0);
      const comeback = score === 1 && worst <= -300;
      const withComeback = comeback ? recordMoment(next, { kind: "comeback", fen: game.fen, pgn: game.pgn, explanation: "Won after being worse than -3.", botId: game.personality }, Date.now()) : next;
      const finalTracker = score === 1 && withComeback.streak >= 2 ? recordMoment(withComeback, { kind: "streak", pgn: game.pgn, explanation: `${withComeback.streak} wins.` }, Date.now()) : withComeback;
      localStorage.setItem(TRACK_KEY, JSON.stringify(finalTracker));
      if (comeback) launch("comeback", game.fen);
      else if (score === 1 && finalTracker.streak >= 3) launch("streak", game.fen);
      return finalTracker;
    });
  }, [game.over, game.pgn, game.note, game.mode]);

  useEffect(() => {
    const last = game.last as Move | null;
    if (!last || reduced || motion.moveMs === 0) {
      setFlight(null);
      return;
    }
    setFlight({ from: last.from, to: last.to, phase: "start" });
    let frame = 0;
    const first = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setFlight({ from: last.from, to: last.to, phase: "end" }));
    });
    const timer = window.setTimeout(() => setFlight(null), motion.moveMs + 60);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [game.last, game.fen, reduced, motion.moveMs]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const track = currentTrack(player);
    const url = track ? urls.current.get(track.id) : null;
    audio.volume = musicGain(player);
    if (!player.playing || !url) {
      audio.pause();
      return;
    }
    if (audio.src !== url) audio.src = url;
    audio.play().catch(() => setPlayer((current) => setPlaying(current, false)));
  }, [player]);

  useEffect(() => {
    if (!effect || effect.cancelled || !effect.durationMs) return;
    const timer = window.setTimeout(() => setEffect(null), effect.durationMs);
    return () => window.clearTimeout(timer);
  }, [effect]);

  function beginSearch(next: Search) {
    job.current = next;
    const engine = worker.current;
    if (!engine) return;
    const commands = searchCommands(next.personality, next.control);
    for (const command of commands.options) engine.postMessage(command);
    engine.postMessage(`position fen ${next.fen}`);
    engine.postMessage(commands.go);
  }

  function think(fen: string, personality: string, control: string) {
    return new Promise<LineInfo & { lines: LineInfo[] }>((resolve) => {
      const next: Search = { fen, personality, control, resolve, infos: [] };
      if (job.current) {
        queued.current = next;
        worker.current?.postMessage("stop");
        return;
      }
      if (!worker.current) {
        resolve({ move: null, cp: null, mate: null, lines: [] });
        return;
      }
      beginSearch(next);
    });
  }

  function persistLook(next: typeof look) {
    setLook(next);
    localStorage.setItem(LOOK_KEY, JSON.stringify(next));
  }

  function launch(kind: string, fen: string) {
    const script = celebrationFor(kind, { intensity: look.intensity, reduced, sounds: look.sounds, slow: look.slow, allow: look.allow, lang, nonce: Date.now() });
    const started = startEffect(script, Date.now()) as Effect;
    if (!started) return;
    setEffect(started);
    setZoom(started.zoom || 1);
    window.setTimeout(() => setZoom(1), started.durationMs || 400);
    const hint = particleHint(started);
    window.dispatchEvent(new CustomEvent("jarvis-particles", { detail: { ...hint, fen } }));
    if (started.sound && look.sounds && !reduced) playTones(started.sound, player.volumes.effects);
  }

  function skipEffect() {
    setEffect((current: Effect) => cancelEffect(current, Date.now()) as Effect);
    setZoom(1);
  }

  function open(next: Game) {
    setGame(next);
    setOrientation(next.human === "b" ? "b" : "w");
    setSelected(null);
    setPromo(null);
    setBanner(next.note || "New game.");
    setGraph([]);
    setViewFen(null);
    skipEffect();
  }

  function noteMoment(before: string, uci: string, state: Game) {
    const lines = linesFor.current.fen === before ? linesFor.current.lines : [];
    const judged = classifyMove({ fen: before, uci, lines });
    const shape = state.over ? mateShape(state.fen) : null;
    const explanation = explainMove(judged, lang);
    setBanner(explanation);
    const kind = shape === "smothered" ? "smothered" : shape === "back-rank" ? "back-rank" : shape === "checkmate" ? "checkmate" : judged.brilliant && judged.sacrifice === "rook" ? "rook" : judged.brilliant && judged.sacrifice === "queen" ? "queen" : judged.brilliant ? "brilliant" : judged.label === "sacrifice" && judged.sacrifice ? judged.sacrifice : judged.label === "underpromotion" ? "underpromotion" : null;
    if (judged.brilliant || judged.sacrifice || shape) {
      setTracker((current) => {
        const momentKind = judged.brilliant ? "brilliant" : judged.sacrifice || shape || judged.label;
        const next = recordMoment(current, {
          kind: momentKind,
          fen: before,
          pgn: state.pgn,
          san: state.last?.san ?? "",
          uci,
          eval: judged.drop,
          explanation,
          opening: exploreOpenings(sansFromPgn(state.pgn)).title,
          botId: state.personality,
        });
        localStorage.setItem(TRACK_KEY, JSON.stringify(next));
        return next;
      });
    }
    if (kind) launch(kind, state.fen);
  }

  function apply(result: { ok: boolean; error?: string; state: Game }, before?: string) {
    if (result.ok && before && result.state.last?.uci) noteMoment(before, result.state.last.uci, result.state);
    setGame(result.state);
    if (!result.ok) setBanner(result.error || "Illegal move.");
    setSelected(null);
    setPromo(null);
  }

  function play(spec: Move | string) {
    skipEffect();
    const before = game.fen;
    const payload = typeof spec === "string" ? spec : spec.promotion ? { from: spec.from, to: spec.to, promotion: spec.promotion } : spec.san;
    apply(userMove(game, payload, Date.now()), before);
  }

  function onVoice(text: string) {
    const intent = analysisIntent(text);
    if (intent === "hint") {
      setBanner(hintText(linesFor.current.fen === game.fen ? linesFor.current.lines : [], lang));
      return;
    }
    if (intent === "best") {
      setBanner(candidateText(linesFor.current.fen === game.fen ? linesFor.current.lines : [], lang));
      return;
    }
    if (intent === "threats") {
      const found = threats(viewFen || game.fen);
      setBanner(found.length ? found.map((item: { san: string }) => item.san).join(", ") : lang === "sv" ? "Inga enkla hot." : "No simple material threats.");
      return;
    }
    if (intent === "eval") {
      setBanner(analysis);
      return;
    }
    apply(voiceMove(game, text, Date.now()), game.fen);
  }

  function squareFromPoint(clientX: number, clientY: number) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const file = Math.min(7, Math.max(0, Math.floor((clientX - rect.left) / (rect.width / 8))));
    const rank = Math.min(7, Math.max(0, Math.floor((clientY - rect.top) / (rect.height / 8))));
    const f = orientation === "w" ? file : 7 - file;
    const r = orientation === "w" ? 7 - rank : rank;
    return `${FILES[f]}${r + 1}`;
  }

  function chooseSquare(sq: string) {
    if (locked) return;
    const fromHere = game.legal.filter((move: Move) => move.from === selected && move.to === sq);
    if (fromHere.length > 1) {
      setPromo(fromHere);
      return;
    }
    if (fromHere[0]) {
      play(fromHere[0]);
      return;
    }
    setSelected(game.legal.some((move: Move) => move.from === sq) ? sq : null);
  }

  const shownFen = viewFen ?? game.fen;
  const pieces = fenPieces(shownFen);
  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = orientation === "w" ? FILES : [...FILES].reverse().join("");
  const targets = new Set(viewFen ? [] : game.legal.filter((move: Move) => move.from === selected).map((move: Move) => move.to));
  const locked = Boolean(viewFen) || game.over || (game.mode === "game" && game.turn !== game.human);
  const arrowLines = training && !viewFen && linesFor.current.fen === game.fen ? linesFor.current.lines : [];
  const arrows = training && !viewFen ? arrowsFrom(arrowLines) : [];
  const threatMarks = training && !viewFen ? threats(game.fen) : [];
  const statsNow = trackerStats(tracker);
  const tabs: Tab[] = ["play", "bots", "tracker", "themes", "music", "chesscom", "train"];

  return (
    <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,40rem)_minmax(18rem,1fr)]">
      <div className="flex gap-3">
        <EvalBar cp={whiteEval(game)} duration={motion.barMs} />
        <div className="min-w-0 flex-1" style={{ transform: `scale(${zoom})`, transition: reduced ? undefined : "transform 420ms cubic-bezier(0.22, 0.8, 0.24, 1)" }}>
          <div className="mb-2 flex items-center justify-between text-sm text-muted">
            <span>{formatMs(game.clock.black)}</span>
            <span>{thinking ? "Stockfish is thinking" : game.status}</span>
            <span>{formatMs(game.clock.white)}</span>
          </div>
          <div ref={boardRef} className="relative aspect-square w-full touch-none" style={{ background: board.frame, padding: 4 }} role="grid" aria-label="Chessboard">
            <div className="grid h-full grid-cols-8">
              {ranks.flatMap((rank) => [...files].map((file) => {
                const sq = `${file}${rank}`;
                const dark = (FILES.indexOf(file) + rank) % 2 === 1;
                const last = !viewFen && game.last && (game.last.from === sq || game.last.to === sq);
                const edgeFile = orientation === "w" ? file === "h" : file === "a";
                const edgeRank = orientation === "w" ? rank === 1 : rank === 8;
                const mark = dark ? board.light : board.dark;
                return (
                  <button key={sq} type="button" role="gridcell" aria-label={squareLabel(sq, pieces.get(sq) ?? null)} onClick={() => chooseSquare(sq)} className="relative aspect-square" style={{ background: selected === sq ? board.highlight : dark ? board.dark : board.light }}>
                    {last ? <span className="pointer-events-none absolute inset-0" style={{ background: board.last }} /> : null}
                    {targets.has(sq) ? <span className="pointer-events-none absolute inset-0 m-auto size-3 rounded-full bg-black/25" /> : null}
                    {edgeRank ? <span className="pointer-events-none absolute bottom-0.5 left-1 text-[10px] font-semibold leading-none" style={{ color: mark }}>{file}</span> : null}
                    {edgeFile ? <span className="pointer-events-none absolute top-0.5 right-1 text-[10px] font-semibold leading-none" style={{ color: mark }}>{rank}</span> : null}
                  </button>
                );
              }))}
            </div>
            {pieces.size ? [...pieces.entries()].map(([sq, code]) => {
              const at = place(sq, flight, orientation);
              const point = squarePoint(at, orientation);
              if (!point) return null;
              const dragging = drag?.sq === sq;
              return (
                <div
                  key={sq}
                  className="absolute flex items-center justify-center"
                  style={{
                    width: "12.5%",
                    height: "12.5%",
                    left: `${point.left}%`,
                    top: `${point.top}%`,
                    transition: flight && !dragging && motion.moveMs ? `left ${motion.moveMs}ms ${motion.spring}, top ${motion.moveMs}ms ${motion.spring}` : undefined,
                    transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
                    zIndex: dragging || flight?.to === sq ? 4 : 2,
                    cursor: locked ? "default" : "grab",
                  }}
                  onPointerDown={(event) => {
                    if (locked || viewFen) return;
                    event.preventDefault();
                    dragOrigin.current = { x: event.clientX, y: event.clientY, sq };
                    setDrag({ sq, dx: 0, dy: 0 });
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerMove={(event) => {
                    const origin = dragOrigin.current;
                    if (!origin || origin.sq !== sq) return;
                    setDrag({ sq, dx: event.clientX - origin.x, dy: event.clientY - origin.y });
                  }}
                  onPointerUp={(event) => {
                    const origin = dragOrigin.current;
                    dragOrigin.current = null;
                    setDrag(null);
                    if (!origin) return;
                    const dist = Math.hypot(event.clientX - origin.x, event.clientY - origin.y);
                    if (dist < 8) {
                      chooseSquare(sq);
                      return;
                    }
                    const target = squareFromPoint(event.clientX, event.clientY);
                    if (!target) return;
                    setSelected(sq);
                    const choices = game.legal.filter((move: Move) => move.from === sq && move.to === target);
                    if (choices.length > 1) setPromo(choices);
                    else if (choices[0]) play(choices[0]);
                  }}
                >
                  <Piece code={code} set={look.pieces} />
                </div>
              );
            }) : null}
            {flight && game.last?.captured && motion.captureMs ? (
              <div className="pointer-events-none absolute flex items-center justify-center" style={{ width: "12.5%", height: "12.5%", left: `${squarePoint(flight.to, orientation)?.left ?? 0}%`, top: `${squarePoint(flight.to, orientation)?.top ?? 0}%`, animation: `jarvis-capture ${motion.captureMs}ms ease forwards` }}>
                <Piece code={capturedCode(game.last)} set={look.pieces} />
              </div>
            ) : null}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 8 8" aria-hidden>
              {arrows.map((arrow: { from: string; to: string; rank: number }) => {
                const a = squarePoint(arrow.from, orientation);
                const b = squarePoint(arrow.to, orientation);
                if (!a || !b) return null;
                const color = arrow.rank === 0 ? "#1f8f4e" : arrow.rank === 1 ? "#2f6feb" : "#888";
                return <line key={`${arrow.from}${arrow.to}`} x1={a.x + 0.5} y1={a.y + 0.5} x2={b.x + 0.5} y2={b.y + 0.5} stroke={color} strokeWidth={arrow.rank === 0 ? 0.16 : 0.1} strokeLinecap="round" opacity={0.85} />;
              })}
              {threatMarks.map((mark: { to: string; san: string }) => {
                const point = squarePoint(mark.to, orientation);
                if (!point) return null;
                return <circle key={mark.san} cx={point.x + 0.5} cy={point.y + 0.5} r="0.18" fill="none" stroke="#c0392b" strokeWidth="0.06" />;
              })}
            </svg>
            {effect && !effect.cancelled ? <Celebration effect={effect} count={statsNow.rooks} onSkip={skipEffect} /> : null}
          </div>
          {promo ? (
            <div className="mt-3 flex gap-2">
              {promo.map((move) => (
                <button key={move.uci} type="button" onClick={() => play(move)} className="h-11 flex-1 rounded-xl bg-accent text-sm font-medium text-accent-ink">{(move.promotion ?? "q").toUpperCase()}</button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1">
          {tabs.map((id) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`h-9 rounded-full px-3 text-xs font-medium ${tab === id ? "bg-accent text-accent-ink" : "border border-line text-fg"}`}>{id}</button>
          ))}
        </div>
        <p className="min-h-6 text-sm leading-relaxed text-fg" role="status">{viewFen ? "Analysis only. The saved game was not changed." : banner}</p>
        {tab === "play" ? (
          <>
            <p className="text-sm text-muted">{bot ? `${bot.name} · ${bot.tier} · ${bot.note}` : game.personality} · Book {exploreOpenings(sansFromPgn(game.pgn)).title}</p>
            <p className="text-sm text-muted">{bot?.estimate ? `Estimated strength ${bot.estimate}. Not a verified rating.` : "JARVIS uses full local Stockfish. That is not a verified rating."}</p>
            {graph.length > 1 ? (
              <div className="h-24">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={graph}><EvalLine type="monotone" dataKey="cp" stroke="var(--color-accent)" dot={false} /></LineChart>
                </ResponsiveContainer>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              {(Object.values(CONTROLS) as { id: string; label: string }[]).map((control) => (
                <button key={control.id} type="button" onClick={() => open(newGame({ control: control.id, personality: game.personality, theme: look.board, human: game.human, stats }))} className="h-11 rounded-xl border border-line bg-surface text-sm text-fg">{control.label}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => open(newGame({ control: game.control, personality: game.personality, theme: look.board, human: game.human === "w" ? "b" : "w", stats }))} className="h-11 rounded-full border border-line px-4 text-sm text-fg">Play {game.human === "w" ? "Black" : "White"}</button>
              <button type="button" onClick={() => setOrientation((side) => side === "w" ? "b" : "w")} className="h-11 rounded-full border border-line px-4 text-sm text-fg">Rotate</button>
              <button type="button" onClick={() => { setGame(resign(game)); setBanner("You resigned."); }} className="h-11 rounded-full border border-line px-4 text-sm text-fg">Resign</button>
              <button type="button" onClick={() => setLang((item) => item === "en" ? "sv" : "en")} className="h-11 rounded-full border border-line px-4 text-sm text-fg">{lang === "en" ? "Svenska" : "English"}</button>
            </div>
            <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); onVoice(saying); }}>
              <input value={saying} onChange={(event) => setSaying(event.target.value)} aria-label="Say a move or ask for a hint" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base text-fg" />
              <button type="submit" className="h-12 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink">Move</button>
            </form>
            <p className="text-sm text-muted">Say a move, or hint, eval, threats. Rating {stats.rating} · {stats.wins}-{stats.losses}-{stats.draws}</p>
            <div className="flex flex-wrap gap-2">
              {PUZZLES.map((puzzle) => (
                <button key={puzzle.id} type="button" onClick={() => open(startPuzzle(puzzle.id, { stats, theme: look.board }))} className="h-11 rounded-xl border border-line px-3 text-sm text-fg">{puzzle.name}</button>
              ))}
              {OPENINGS.map((line) => (
                <button key={line.id} type="button" onClick={() => open(startOpening(line.id, { stats, theme: look.board }))} className="h-11 rounded-xl border border-line px-3 text-sm text-fg">{line.name}</button>
              ))}
            </div>
            <label className="flex flex-col gap-2 text-sm text-muted">PGN
              <textarea value={pgnText || game.pgn} onChange={(event) => setPgnText(event.target.value)} className="min-h-24 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
            </label>
            <button type="button" onClick={() => { try { open(loadPgnGame(pgnText || game.pgn, { stats, theme: look.board, human: game.human })); } catch (error) { setBanner(error instanceof Error ? error.message : "That PGN could not be read."); } }} className="h-11 rounded-xl border border-line text-sm text-fg">Load PGN</button>
          </>
        ) : null}
        {tab === "bots" ? (
          <div className="flex max-h-[36rem] flex-col gap-3 overflow-auto pr-1">
            {botsByTier().map((group: { tier: string; bots: typeof BOTS }) => (
              <div key={group.tier}>
                <p className="mb-2 text-xs font-medium tracking-widest text-muted uppercase">{group.tier}</p>
                <div className="grid gap-2">
                  {(group.bots as { id: string; name: string; style: string; note: string; estimate: number | null; flagship?: boolean }[]).map((item) => (
                    <button key={item.id} type="button" onClick={() => open(newGame({ control: game.control, personality: item.id, theme: look.board, human: game.human, stats }))} className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-left ${game.personality === item.id ? "border-accent" : "border-line"}`}>
                      <span className="flex size-10 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: `hsl(${hue(item.id)} 45% 38%)` }}>{item.name.slice(0, 1)}</span>
                      <span>
                        <span className="block text-sm text-fg">{item.name}{item.flagship ? " · flagship" : ""}</span>
                        <span className="block text-xs text-muted">{item.style} · {item.estimate ? `est. ${item.estimate}` : "full engine"} · {item.note}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {tab === "tracker" ? (
          <div className="flex flex-col gap-2 text-sm text-fg">
            <p>Brilliant {statsNow.lifetimeBrilliant} · today {statsNow.today} · week {statsNow.week} · month {statsNow.month}</p>
            <p>Rook sacrifices {statsNow.rooks} · queen {statsNow.queens} · minor {statsNow.minors}</p>
            <p>Streak {statsNow.streak} · best {statsNow.bestStreak}</p>
            <p className="text-muted">{achievements(tracker).map((item: { name: string }) => item.name).join(" · ") || "No milestones yet."}</p>
            <p className="text-muted">Openings {byOpening(tracker).map((item: { opening: string; count: number }) => `${item.opening} ${item.count}`).join(", ") || "—"}</p>
            <p className="text-muted">Bots {byBot(tracker).map((item: { botId: string; count: number }) => `${item.botId} ${item.count}`).join(", ") || "—"}</p>
            <button type="button" className="h-11 rounded-xl border border-line" onClick={() => download("jarvis-highlights.pgn", exportHighlights(tracker) || "; no highlights yet\n")}>Export highlights</button>
            <div className="flex flex-col gap-1">
              {tracker.moments.slice(0, 8).map((moment: { id: string; san: string; kind: string; explanation: string; fen: string }) => (
                <button key={moment.id} type="button" className="text-left text-sm text-fg" onClick={() => { setViewFen(moment.fen); setBanner(moment.explanation); }}>{moment.kind} {moment.san}</button>
              ))}
            </div>
          </div>
        ) : null}
        {tab === "themes" ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {BOARDS.map((item) => (
                <button key={item.id} type="button" onClick={() => persistLook({ ...look, board: item.id })} className="h-11 rounded-full border border-line px-3 text-sm text-fg" style={{ background: item.dark, color: item.light }}>{item.name}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {PIECE_SETS.map((item) => (
                <button key={item.id} type="button" onClick={() => persistLook({ ...look, pieces: item.id })} className={`h-11 rounded-full border px-3 text-sm ${look.pieces === item.id ? "border-accent text-fg" : "border-line text-fg"}`}>{item.name}</button>
              ))}
            </div>
            <label className="text-sm text-muted">Animation
              <input type="range" min="0" max="100" value={Math.round(look.intensity * 100)} onChange={(event) => persistLook({ ...look, intensity: Number(event.target.value) / 100 })} className="w-full" />
            </label>
            <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={look.sounds} onChange={(event) => persistLook({ ...look, sounds: event.target.checked })} /> Sounds</label>
            <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={look.slow} onChange={(event) => persistLook({ ...look, slow: event.target.checked })} /> Slow brilliant replay</label>
            <div className="grid grid-cols-2 gap-2 text-sm text-fg">
              {Object.keys(look.allow).map((key) => (
                <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={look.allow[key as keyof typeof look.allow]} onChange={(event) => persistLook({ ...look, allow: { ...look.allow, [key]: event.target.checked } })} />{key}</label>
              ))}
            </div>
            <button type="button" className="h-11 rounded-xl border border-line text-sm" onClick={() => { const next = rememberLook(looks, { ...look, name: board.name }); setLooks(next); localStorage.setItem(LOOKS_KEY, JSON.stringify(next)); }}>Save preset</button>
            <div className="flex flex-wrap gap-2">
              {looks.map((item) => (
                <button key={item.id} type="button" className="h-10 rounded-full border border-line px-3 text-xs text-fg" onClick={() => persistLook(applyLook(looks, item.id))}>{item.name || item.board}</button>
              ))}
            </div>
          </div>
        ) : null}
        {tab === "music" ? (
          <div className="flex flex-col gap-3 text-sm text-fg">
            <p className="text-muted">Your files only. Nothing commercial is bundled. Track names persist; the audio itself lasts for this session.</p>
            <input type="file" accept="audio/*" multiple onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              let next = player;
              for (const file of files) {
                const id = `${file.name}-${file.size}`;
                urls.current.set(id, URL.createObjectURL(file));
                next = addTrack(next, { id, name: file.name });
              }
              setPlayer(setPlaying(next, true));
            }} />
            <p>{currentTrack(player)?.name || "No track"} {player.playing ? "· playing" : "· paused"} {player.ducked ? "· ducked for speech" : ""}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="h-11 rounded-full border border-line px-4" onClick={() => setPlayer((current) => setPlaying(current, !current.playing))}>{player.playing ? "Pause" : "Play"}</button>
              <button type="button" className="h-11 rounded-full border border-line px-4" onClick={() => setPlayer((current) => prevTrack(current))}>Previous</button>
              <button type="button" className="h-11 rounded-full border border-line px-4" onClick={() => setPlayer((current) => nextTrack(current))}>Next</button>
              <button type="button" className="h-11 rounded-full border border-line px-4" onClick={() => setPlayer((current) => setShuffle(current, !current.shuffle))}>Shuffle {player.shuffle ? "on" : "off"}</button>
              <button type="button" className="h-11 rounded-full border border-line px-4" onClick={() => setPlayer((current) => { const order = ["off", "all", "one"]; const repeat = order[(order.indexOf(current.repeat) + 1) % 3]; const next = setRepeat(current, repeat); localStorage.setItem(AUDIO_KEY, JSON.stringify({ volumes: next.volumes, shuffle: next.shuffle, repeat: next.repeat })); return next; })}>Repeat {player.repeat}</button>
            </div>
            {(["music", "commentary", "effects"] as const).map((channel) => (
              <label key={channel} className="text-muted">{channel}
                <input type="range" min="0" max="100" value={Math.round((player.volumes[channel] ?? 0) * 100)} onChange={(event) => setPlayer((current) => {
                  const next = setVolume(current, channel, Number(event.target.value) / 100);
                  localStorage.setItem(AUDIO_KEY, JSON.stringify({ volumes: next.volumes, shuffle: next.shuffle, repeat: next.repeat }));
                  return next;
                })} className="w-full" />
              </label>
            ))}
            <ul className="flex flex-col gap-1">
              {player.tracks.map((track: { id: string; name: string }) => (
                <li key={track.id} className="flex items-center justify-between gap-2"><span>{track.name}</span><button type="button" onClick={() => setPlayer((current) => removeTrack(current, track.id))}>Remove</button></li>
              ))}
            </ul>
            <audio ref={audioRef} onEnded={() => setPlayer((current) => nextTrack(current))} />
          </div>
        ) : null}
        {tab === "chesscom" ? (
          <form className="flex flex-col gap-3 text-sm" onSubmit={async (event) => {
            event.preventDefault();
            setAccount("Looking up the public profile…");
            try {
              const result = await loadPublic({ data: username });
              if (!result.ok) {
                setAccount(result.error || "No public profile.");
                return;
              }
              const links = endpoints(result.username);
              setAccount([
                `${result.title ? result.title + " " : ""}${result.name} · ${result.followers} followers`,
                result.ratings.map((row) => `${row.id} ${row.rating} (${row.games})`).join(" · "),
                openingCounts(result.games).slice(0, 3).map((row: { opening: string; count: number }) => `${row.opening} × ${row.count}`).join(" · "),
                links ? links.member : result.url,
              ].filter(Boolean).join("\n"));
              setSaved((list) => {
                const imported = result.games.map((item) => ({ pgn: item.pgn, note: `${item.white} vs ${item.black}` }));
                return [...imported, ...list].slice(0, 12);
              });
              if (result.games[0]) setPgnText(result.games[0].pgn);
            } catch (error) {
              setAccount(error instanceof Error ? error.message : "The public profile could not be loaded.");
            }
          }}>
            <p className="text-muted">Public username only. JARVIS never asks for a Chess.com password, and it will not move for you in a live match.</p>
            <input value={username} onChange={(event) => setUsername(event.target.value)} aria-label="Chess.com username" placeholder="username" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
            <button type="submit" className="h-11 rounded-xl bg-accent text-sm font-medium text-accent-ink">Link public profile</button>
            <a className="text-fg underline" href="https://www.chess.com/play" target="_blank" rel="noreferrer">Play on Chess.com</a>
            <pre className="whitespace-pre-wrap text-fg">{account}</pre>
            <p className="text-muted">Completed games from the latest public month are listed under Play as PGN. In-progress games are ignored.</p>
          </form>
        ) : null}
        {tab === "train" ? (
          <div className="flex flex-col gap-2 text-sm text-fg">
            <label className="flex items-center gap-2"><input type="checkbox" checked={training} onChange={(event) => setTraining(event.target.checked)} /> Local training hints</label>
            <p className="text-muted">Arrows, threats and evaluation run only in this local game and on loaded PGN. They are not available inside a live Chess.com game.</p>
            <p>{hintText(arrowLines, lang)}</p>
            <p>{candidateText(arrowLines, lang)}</p>
            <p>{analysis}</p>
            {graph.length ? (
              <div className="flex flex-wrap gap-2">
                {graph.map((point) => (
                  <button key={point.ply} type="button" onClick={() => setViewFen(point.fen)} className="h-10 rounded-lg border border-line px-2 text-xs">Ply {point.ply}</button>
                ))}
                {viewFen ? <button type="button" onClick={() => setViewFen(null)} className="h-10 rounded-lg bg-accent px-3 text-xs text-accent-ink">Back to game</button> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <style>{`@keyframes jarvis-capture { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.6); } } @keyframes jarvis-rise { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } @keyframes jarvis-pop { 0% { transform: scale(0.4); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }`}</style>
    </section>
  );
}

function searchCommands(personality: string, control: string) {
  const bot = botById(personality);
  return { options: optionCommands(personality), go: bot ? goFor(bot, control) : goCommand(control) };
}

function chooseThought(personality: string, fen: string, lines: LineInfo[]) {
  const bot = botById(personality);
  if (bot) return chooseBotMove(bot, fen, lines);
  const picked = chooseLine(personality, fen, lines);
  return picked ? { move: picked.move, cp: picked.cp ?? null, mate: picked.mate ?? null } : { move: null, cp: null, mate: null };
}

function whiteEval(game: Game) {
  if (!game.eval) return 0;
  const cp = game.eval.cp;
  const mate = game.eval.mate;
  if (mate != null) return game.turn === "b" ? (mate > 0 ? 800 : -800) : (mate < 0 ? 800 : -800);
  if (cp == null) return 0;
  return game.turn === "b" ? cp : -cp;
}

function EvalBar({ cp, duration }: { cp: number; duration: number }) {
  const white = Math.max(0.04, Math.min(0.96, 1 / (1 + 10 ** (-cp / 400))));
  return (
    <div className="relative w-4 self-stretch overflow-hidden rounded-full bg-zinc-900" aria-label={`White evaluation ${cp}`}>
      <div className="absolute inset-x-0 bottom-0 bg-zinc-100" style={{ height: `${Math.round(white * 100)}%`, transition: duration ? `height ${duration}ms cubic-bezier(0.22, 0.8, 0.24, 1)` : undefined }} />
    </div>
  );
}

function fenPieces(fen: string) {
  const map = new Map<string, string>();
  fen.split(" ")[0].split("/").forEach((row, index) => {
    let file = 0;
    for (const char of row) {
      if (/\d/.test(char)) file += Number(char);
      else {
        map.set(`${FILES[file]}${8 - index}`, char);
        file += 1;
      }
    }
  });
  return map;
}

function place(sq: string, flight: { from: string; to: string; phase: "start" | "end" } | null, _orientation: "w" | "b") {
  if (flight?.phase === "start" && sq === flight.to) return flight.from;
  return sq;
}

function squareLabel(sq: string, piece: string | null) {
  if (!piece) return `${sq} empty`;
  const names: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  return `${sq} ${piece === piece.toUpperCase() ? "white" : "black"} ${names[piece.toLowerCase()] ?? "piece"}`;
}

function capturedCode(last: Move) {
  const type = last.captured || "p";
  return last.color === "w" ? type : type.toUpperCase();
}

function hue(id: string) {
  return [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;
}

function Piece({ code, set }: { code: string; set: string }) {
  if (set === "diagram") {
    const side = code === code.toUpperCase() ? "w" : "b";
    return <img src={`/chess/${side}${code.toUpperCase()}.svg`} alt="" draggable={false} className="pointer-events-none h-[92%] w-[92%] select-none" />;
  }
  if (set === "letter") {
    const white = code === code.toUpperCase();
    return <span className={`pointer-events-none text-xl font-semibold ${white ? "text-white drop-shadow-[0_1px_0_#111]" : "text-zinc-950"}`}>{code.toUpperCase()}</span>;
  }
  if (set === "pixel") {
    const rows = PIXELS[code.toLowerCase()] ?? PIXELS.p;
    const white = code === code.toUpperCase();
    return (
      <svg viewBox="0 0 5 5" className="h-[78%] w-[78%]" aria-hidden>
        {rows.flatMap((row, y) => [...row].map((cell, x) => cell === "#" ? <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill={white ? "#fff" : "#111"} stroke="#111" strokeWidth="0.08" /> : null))}
      </svg>
    );
  }
  const white = code === code.toUpperCase();
  const fill = set === "contour" ? "none" : white ? "#fffef8" : "#171717";
  const accent = set === "inlay" ? (white ? "#1fc8c0" : "#f0d8b2") : fill;
  return (
    <svg viewBox="0 0 45 45" className="h-[88%] w-[88%]" aria-hidden>
      <path d={PATHS[code.toLowerCase()] ?? PATHS.p} fill={fill} stroke="#111" strokeWidth={set === "contour" ? 1.6 : 1.2} />
      {set === "inlay" ? <circle cx="22.5" cy="28" r="3" fill={accent} /> : null}
    </svg>
  );
}

function Celebration({ effect, count, onSkip }: { effect: { kind: string; title: string; line: string; commentator?: boolean; badge?: { color: string; marks: string } | null }; count: number; onSkip: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      {effect.badge ? (
        <div className="flex size-24 items-center justify-center rounded-full text-3xl font-bold text-zinc-950" style={{ background: effect.badge.color, animation: "jarvis-pop 420ms ease" }}>{effect.badge.marks}</div>
      ) : (
        <p className="bg-black/70 px-4 py-3 text-center text-2xl font-semibold tracking-wide text-white" style={{ animation: "jarvis-pop 420ms ease" }}>{effect.kind === "rook" ? `+${Math.max(1, count)} ROOK SACRIFICE` : effect.title}</p>
      )}
      {effect.commentator ? (
        <div className="absolute bottom-3 left-3 flex items-end gap-2" style={{ animation: "jarvis-rise 500ms ease" }}>
          <svg viewBox="0 0 40 48" className="h-16 w-12" aria-hidden>
            <circle cx="20" cy="14" r="8" fill="#f0d8b2" stroke="#111" />
            <circle cx="17" cy="13" r="1" fill="#111" />
            <circle cx="23" cy="13" r="1" fill="#111" />
            <path d="M8 46c2-12 8-16 12-16s10 4 12 16" fill="#1a3a40" stroke="#111" />
          </svg>
          <p className="max-w-40 rounded-xl bg-white px-2 py-1 text-xs text-zinc-900">{effect.line}</p>
        </div>
      ) : null}
      <button type="button" onClick={onSkip} className="pointer-events-auto absolute right-2 top-2 h-8 rounded-full bg-black/70 px-3 text-xs text-white">Skip</button>
    </div>
  );
}

function playTones(notes: { freq: number; dur: number }[], volume: number) {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  let time = ctx.currentTime;
  for (const note of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = note.freq;
    gain.gain.setValueAtTime(Math.max(0.001, volume * 0.15), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + note.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + note.dur + 0.02);
    time += note.dur;
  }
  window.setTimeout(() => ctx.close(), 1200);
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/x-chess-pgn" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
