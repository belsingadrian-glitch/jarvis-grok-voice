import { BookOpen, Briefcase, GraduationCap, ListTodo, Mic, PenLine, Sparkles, Swords, Workflow } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CONTROLS, OPENINGS, PERSONALITIES, PUZZLES, THEMES, goCommand, optionCommands } from "../../../JARVIS-0.3.0/showcase/modules/chess/content.mjs";
import { formatMs } from "../../../JARVIS-0.3.0/showcase/modules/chess/clock.mjs";
import { chooseLine, parseBestMove, parseInfo } from "../../../JARVIS-0.3.0/showcase/modules/chess/pick.mjs";
import { engineReply, loadPgnGame, newGame, resign, startOpening, startPuzzle, tick, userMove, voiceMove } from "../../../JARVIS-0.3.0/showcase/modules/chess/session.mjs";
import { emptyStats } from "../../../JARVIS-0.3.0/showcase/modules/chess/stats.mjs";
import { addCard, dueCards, grade, ohms, projectile, quiz, readDocument, reviewCard, solveLinear, track } from "../../../JARVIS-0.3.0/showcase/modules/study/study.mjs";
import { breakEven, emptySandbox, margin, marketingDraft, placeOrder, planOutline, researchBrief, scoreSuppliers, stock, storefront, vat } from "../../../JARVIS-0.3.0/showcase/modules/business/business.mjs";
import { DEFAULT_PROFILE, compileInstructions, parseLights, parseMedia, rememberContext, saveProfile } from "../../../JARVIS-0.3.0/showcase/modules/vibe/vibe.mjs";
import { addTask, documentFromBrief, exportProject, importProject, scaffold, slidesFromOutline, svgPoster, toggleTask, translate } from "../../../JARVIS-0.3.0/showcase/modules/studio/studio.mjs";
import { exploreOpenings, sansFromPgn } from "../../../JARVIS-0.3.0/showcase/modules/chess/explore.mjs";
import { VoicePanel } from "./VoicePanel";
import { AutomationRoom, BusinessPlus, KnowledgeRoom, MissionRoom, StudioPlus, StudyPlus, VibePlus } from "./Labs";

const STATS_KEY = "jarvis-chess-stats";
const SAVED_KEY = "jarvis-chess-saved";
const ROOMS = [
  { id: "chess", label: "Chess", icon: Swords },
  { id: "study", label: "Study", icon: GraduationCap },
  { id: "business", label: "Business", icon: Briefcase },
  { id: "vibe", label: "Vibe", icon: Sparkles },
  { id: "studio", label: "Studio", icon: PenLine },
  { id: "mission", label: "Mission", icon: ListTodo },
  { id: "knowledge", label: "Knowledge", icon: BookOpen },
  { id: "automation", label: "Automation", icon: Workflow },
  { id: "voice", label: "Voice", icon: Mic },
] as const;

type RoomId = (typeof ROOMS)[number]["id"];
type VoiceDesk = { voices: { id: string; tone: string }[]; online: boolean };
type Move = { from: string; to: string; san: string; uci: string; promotion: string | null };
type Game = ReturnType<typeof newGame>;
type Stats = ReturnType<typeof emptyStats>;
type Thought = { move: string | null; cp: number | null; mate: number | null };
type Search = { fen: string; personality: string; control: string; resolve: (thought: Thought) => void; infos: Thought[] };

const FILES = "abcdefgh";

export function Desk({ voice }: { voice: VoiceDesk }) {
  const [room, setRoom] = useState<RoomId>("chess");
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-4">
        <div>
          <p className="text-xs font-medium tracking-widest text-accent uppercase">Local modules</p>
          <h1 className="mt-2 font-display text-5xl leading-none text-fg">JARVIS</h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
            Chess runs on Stockfish in this browser. Study, planning, mission and knowledge stay on this device. The mouth does not follow the brain.
          </p>
        </div>
        <nav aria-label="Modules" className="flex flex-wrap gap-2">
          {ROOMS.map((item) => {
            const Icon = item.icon;
            const on = room === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => setRoom(item.id)}
                className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm ${on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-fg"}`}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>
      {room === "chess" ? <ChessRoom /> : null}
      {room === "study" ? <StudyRoom /> : null}
      {room === "business" ? <BusinessRoom /> : null}
      {room === "vibe" ? <VibeRoom /> : null}
      {room === "studio" ? <StudioRoom /> : null}
      {room === "mission" ? <MissionRoom /> : null}
      {room === "knowledge" ? <KnowledgeRoom /> : null}
      {room === "automation" ? <AutomationRoom /> : null}
      {room === "voice" ? <VoicePanel desk={voice} /> : null}
    </main>
  );
}

function ChessRoom() {
  const worker = useRef<Worker | null>(null);
  const job = useRef<Search | null>(null);
  const queued = useRef<Search | null>(null);
  const [stats, setStats] = useState<Stats>(emptyStats());
  const [game, setGame] = useState<Game>(() => newGame({ stats: emptyStats(), theme: "diagram" }));
  const [saved, setSaved] = useState<{ pgn: string; note: string }[]>([]);
  const [orientation, setOrientation] = useState<"w" | "b">("w");
  const [selected, setSelected] = useState<string | null>(null);
  const [promo, setPromo] = useState<Move[] | null>(null);
  const [saying, setSaying] = useState("knight f3");
  const [pgnText, setPgnText] = useState("");
  const [banner, setBanner] = useState("");
  const [graph, setGraph] = useState<{ ply: number; cp: number; fen: string }[]>([]);
  const [viewFen, setViewFen] = useState<string | null>(null);
  const [pieceStyle, setPieceStyle] = useState<"diagram" | "ink">("diagram");
  const [thinking, setThinking] = useState(false);
  const [analysis, setAnalysis] = useState("Stockfish has not searched yet.");

  useEffect(() => {
    try {
      const loaded = localStorage.getItem(STATS_KEY);
      const games = localStorage.getItem(SAVED_KEY);
      if (loaded) {
        const next = JSON.parse(loaded) as Stats;
        setStats(next);
        setGame((current: Game) => (current.pgn ? current : { ...current, stats: next }));
      }
      if (games) setSaved(JSON.parse(games));
    } catch {
      /* ignore a bad local save */
    }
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
      const best = parseBestMove(line);
      if (!best) return;
      const finished = current;
      job.current = null;
      if (queued.current) {
        const next = queued.current;
        queued.current = null;
        beginSearch(next);
        finished.resolve({ move: null, cp: null, mate: null });
        return;
      }
      const lines = finished.infos.filter(Boolean);
      const picked = chooseLine(finished.personality, finished.fen, lines.length ? lines : [{ move: best, cp: null, mate: null }]);
      const move = !picked?.move || picked.move === "(none)" ? null : picked.move;
      finished.resolve({ move, cp: picked?.cp ?? null, mate: picked?.mate ?? null });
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
      const whiteMate = side === "w" ? thought.mate : thought.mate == null ? null : -thought.mate;
      setAnalysis(whiteMate != null ? `Mate in ${Math.abs(whiteMate)} for ${whiteMate > 0 ? "White" : "Black"}.` : `Eval ${whiteCp ?? 0} for White.`);
      if (typeof whiteCp === "number") setGraph((points) => [...points, { ply: points.length + 1, cp: whiteCp, fen }].slice(-30));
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
  }, [game.over, game.pgn, game.note, game.mode]);

  function beginSearch(next: Search) {
    job.current = next;
    const engine = worker.current;
    if (!engine) return;
    for (const command of optionCommands(next.personality)) engine.postMessage(command);
    engine.postMessage(`position fen ${next.fen}`);
    engine.postMessage(goCommand(next.control));
  }

  function think(fen: string, personality: string, control: string) {
    return new Promise<Thought>((resolve) => {
      const next = { fen, personality, control, resolve, infos: [] as Thought[] };
      if (job.current) {
        queued.current = next;
        worker.current?.postMessage("stop");
        return;
      }
      job.current = next;
      const engine = worker.current;
      if (!engine) {
        resolve({ move: null, cp: null, mate: null });
        return;
      }
      for (const command of optionCommands(personality)) engine.postMessage(command);
      engine.postMessage(`position fen ${fen}`);
      engine.postMessage(goCommand(control));
    });
  }

  function open(next: Game) {
    setGame(next);
    setOrientation(next.human === "b" ? "b" : "w");
    setSelected(null);
    setPromo(null);
    setBanner(next.note || "");
    setGraph([]);
    setViewFen(null);
  }

  function apply(result: { ok: boolean; error?: string; state: Game }) {
    setGame(result.state);
    setBanner(result.ok ? result.state.note || "" : result.error || "Illegal move.");
    setSelected(null);
    setPromo(null);
  }

  function play(spec: Move | string) {
    const payload = typeof spec === "string" ? spec : spec.promotion ? { from: spec.from, to: spec.to, promotion: spec.promotion } : spec.san;
    apply(userMove(game, payload, Date.now()));
  }

  const theme = THEMES[game.theme as keyof typeof THEMES] ?? THEMES.night;
  const ranks = orientation === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = orientation === "w" ? FILES : [...FILES].reverse().join("");
  const pieces = fenPieces(viewFen ?? game.fen);
  const targets = new Set(viewFen ? [] : game.legal.filter((move: Move) => move.from === selected).map((move: Move) => move.to));
  const locked = Boolean(viewFen) || game.over || (game.mode === "game" && game.turn !== game.human);

  return (
    <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,36rem)_minmax(16rem,1fr)]">
      <div className="flex gap-3">
        <EvalBar cp={whiteEval(game)} />
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center justify-between text-sm text-muted">
            <span>{formatMs(game.clock.black)}</span>
            <span>{thinking ? "Stockfish is thinking" : game.status}</span>
            <span>{formatMs(game.clock.white)}</span>
          </div>
          <div className={`grid aspect-square w-full grid-cols-8 overflow-hidden ${theme.id === "diagram" ? "border border-[#6d4c33]" : "rounded-card border border-line"}`} role="grid" aria-label="Chessboard">
            {ranks.flatMap((rank) => [...files].map((file) => {
              const sq = `${file}${rank}`;
              const piece = pieces.get(sq) ?? null;
              const dark = (FILES.indexOf(file) + rank) % 2 === 1;
              const last = !viewFen && game.last && (game.last.from === sq || game.last.to === sq);
              const edgeFile = orientation === "w" ? file === "h" : file === "a";
              const edgeRank = orientation === "w" ? rank === 1 : rank === 8;
              const mark = dark ? theme.light : theme.dark;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={squareLabel(sq, piece)}
                  onClick={() => {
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
                  }}
                  className="relative flex aspect-square items-center justify-center"
                  style={{ background: dark ? theme.dark : theme.light, boxShadow: selected === sq ? "inset 0 0 0 3px #6d4c33" : undefined }}
                >
                  {last ? <span className="pointer-events-none absolute inset-0 bg-black/10" /> : null}
                  {piece ? pieceStyle === "diagram" ? <DiagramPiece code={piece} /> : <Piece code={piece} ink={theme.ink} accent={theme.accent} /> : null}
                  {targets.has(sq) ? <span className="absolute size-3 rounded-full bg-black/25" /> : null}
                  {edgeRank ? <span className="pointer-events-none absolute bottom-0.5 left-1 text-[10px] font-semibold leading-none" style={{ color: mark }}>{file}</span> : null}
                  {edgeFile ? <span className="pointer-events-none absolute top-0.5 right-1 text-[10px] font-semibold leading-none" style={{ color: mark }}>{rank}</span> : null}
                </button>
              );
            }))}
          </div>
          {promo ? (
            <div className="mt-3 flex gap-2">
              {promo.map((move) => (
                <button key={move.uci} type="button" onClick={() => play(move)} className="h-11 flex-1 rounded-xl bg-accent text-sm font-medium text-accent-ink">
                  {(move.promotion ?? "q").toUpperCase()}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <p className="min-h-6 text-sm leading-relaxed text-fg" role="status">{viewFen ? "Analysis only. The saved game was not changed." : banner || analysis}</p>
        <p className="text-sm text-muted">Book · {exploreOpenings(sansFromPgn(game.pgn)).title}</p>
        {graph.length > 1 ? (
          <div className="h-24">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={graph}>
                <Line type="monotone" dataKey="cp" stroke="var(--color-accent)" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : null}
        {graph.length ? (
          <div className="flex flex-wrap gap-2">
            {graph.map((point) => (
              <button key={point.ply} type="button" onClick={() => setViewFen(point.fen)} className="h-10 rounded-lg border border-line px-2 text-xs text-fg">
                Ply {point.ply}
              </button>
            ))}
            {viewFen ? <button type="button" onClick={() => setViewFen(null)} className="h-10 rounded-lg bg-accent px-3 text-xs font-medium text-accent-ink">Back to game</button> : null}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          {(Object.values(CONTROLS) as { id: string; label: string }[]).map((control) => (
            <button key={control.id} type="button" onClick={() => open(newGame({ control: control.id, personality: game.personality, theme: game.theme, human: game.human, stats }))} className="h-11 rounded-xl border border-line bg-surface text-sm text-fg">
              {control.label}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          Personality
          <select value={game.personality} onChange={(event) => open(newGame({ control: game.control, personality: event.target.value, theme: game.theme, human: game.human, stats }))} className="h-12 rounded-xl border border-line bg-bg px-3 text-base text-fg">
            {Object.values(PERSONALITIES).map((item) => <option key={item.id} value={item.id}>{item.name} — {item.note}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          {Object.values(THEMES).map((item) => (
            <button key={item.id} type="button" onClick={() => setGame((current: Game) => ({ ...current, theme: item.id }))} className="h-11 rounded-full border border-line px-4 text-sm text-fg" style={{ background: item.dark, color: item.ink }}>
              {item.name}
            </button>
          ))}
          <button type="button" onClick={() => open(newGame({ control: game.control, personality: game.personality, theme: game.theme, human: game.human === "w" ? "b" : "w", stats }))} className="h-11 rounded-full border border-line px-4 text-sm text-fg">
            Play {game.human === "w" ? "Black" : "White"}
          </button>
          <button type="button" onClick={() => setPieceStyle((style) => style === "diagram" ? "ink" : "diagram")} className="h-11 rounded-full border border-line px-4 text-sm text-fg">{pieceStyle === "diagram" ? "Ink pieces" : "Diagram pieces"}</button>
          <button type="button" onClick={() => { setGame(resign(game)); setBanner("You resigned."); }} className="h-11 rounded-full border border-line px-4 text-sm text-fg">Resign</button>
        </div>
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); apply(voiceMove(game, saying, Date.now())); }}>
          <input value={saying} onChange={(event) => setSaying(event.target.value)} aria-label="Say a move" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base text-fg" />
          <button type="submit" className="h-12 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink">Move</button>
        </form>
        <p className="text-sm text-muted">Rating {stats.rating} · {stats.wins}-{stats.losses}-{stats.draws} · puzzles {stats.puzzles} · openings {stats.openings}</p>
        <div className="flex flex-wrap gap-2">
          {PUZZLES.map((puzzle) => (
            <button key={puzzle.id} type="button" onClick={() => open(startPuzzle(puzzle.id, { stats, theme: game.theme }))} className="h-11 rounded-xl border border-line px-3 text-sm text-fg">{puzzle.name}</button>
          ))}
          {OPENINGS.map((line) => (
            <button key={line.id} type="button" onClick={() => open(startOpening(line.id, { stats, theme: game.theme }))} className="h-11 rounded-xl border border-line px-3 text-sm text-fg">{line.name}</button>
          ))}
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          PGN
          <textarea value={pgnText || game.pgn} onChange={(event) => setPgnText(event.target.value)} className="min-h-24 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
        </label>
        <button
          type="button"
          onClick={() => {
            try {
              open(loadPgnGame(pgnText || game.pgn, { stats, theme: game.theme, human: game.human }));
            } catch (error) {
              setBanner(error instanceof Error ? error.message : "That PGN could not be read.");
            }
          }}
          className="h-11 rounded-xl border border-line text-sm text-fg"
        >
          Load PGN
        </button>
        {saved.length ? (
          <ul className="flex flex-col gap-2 text-sm text-muted">
            {saved.slice(0, 4).map((item) => (
              <li key={item.pgn}>
                <button type="button" className="text-left text-fg" onClick={() => { setPgnText(item.pgn); setBanner(item.note); }}>{item.note}</button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function whiteEval(game: Game) {
  if (!game.eval) return 0;
  const cp = game.eval.cp;
  const mate = game.eval.mate;
  if (mate != null) return game.turn === "b" ? (mate > 0 ? 800 : -800) : (mate < 0 ? 800 : -800);
  if (cp == null) return 0;
  return game.turn === "b" ? cp : -cp;
}

function EvalBar({ cp }: { cp: number }) {
  const white = Math.max(0.04, Math.min(0.96, 1 / (1 + 10 ** (-cp / 400))));
  return (
    <div className="relative h-auto w-3 self-stretch overflow-hidden rounded-full bg-raised" aria-label={`White evaluation ${cp}`}>
      <div className="absolute inset-x-0 bottom-0 bg-fg" style={{ height: `${Math.round(white * 100)}%` }} />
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

function squareLabel(sq: string, piece: string | null) {
  if (!piece) return `${sq} empty`;
  const names: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  return `${sq} ${piece === piece.toUpperCase() ? "white" : "black"} ${names[piece.toLowerCase()] ?? "piece"}`;
}

function Piece({ code, ink, accent }: { code: string; ink: string; accent: string }) {
  const fill = code === code.toUpperCase() ? ink : accent;
  const kind = code.toLowerCase();
  return (
    <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" aria-hidden>
      {kind === "p" ? <circle cx="20" cy="22" r="8" fill={fill} /> : null}
      {kind === "r" ? <rect x="11" y="12" width="18" height="16" rx="1" fill={fill} /> : null}
      {kind === "n" ? <polygon points="20,8 33,31 8,31" fill={fill} /> : null}
      {kind === "b" ? <polygon points="20,7 33,20 20,33 7,20" fill={fill} /> : null}
      {kind === "q" ? <><circle cx="20" cy="23" r="8" fill={fill} /><circle cx="20" cy="11" r="3.2" fill={fill} /></> : null}
      {kind === "k" ? <><rect x="16" y="8" width="8" height="24" fill={fill} /><rect x="8" y="16" width="24" height="8" fill={fill} /></> : null}
    </svg>
  );
}

function DiagramPiece({ code }: { code: string }) {
  const side = code === code.toUpperCase() ? "w" : "b";
  const src = `/chess/${side}${code.toUpperCase()}.svg`;
  return <img src={src} alt="" draggable={false} className="pointer-events-none h-[92%] w-[92%] select-none" />;
}

function StudyRoom() {
  const [lang, setLang] = useState<"en" | "sv">("en");
  const [cards, setCards] = useState<ReturnType<typeof addCard>>([]);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [show, setShow] = useState(false);
  const [equation, setEquation] = useState("2x+3=11");
  const [steps, setSteps] = useState<string[]>([]);
  const [speed, setSpeed] = useState(20);
  const [angle, setAngle] = useState(45);
  const [doc, setDoc] = useState("1. Forces\nA ball leaves the hand at an angle. How far does it travel?");
  const [history, setHistory] = useState<{ label: string }[]>([]);
  const [note, setNote] = useState("");
  const questions = quiz(lang);
  const due = dueCards(cards, Date.now());
  const flight = projectile({ speed, angleDeg: angle });
  const arc = flightArc(speed, angle);
  const reading = readDocument(doc);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Quiz">
        <div className="flex gap-2">
          <button type="button" onClick={() => setLang("en")} className="h-11 rounded-full border border-line px-4 text-sm text-fg">English</button>
          <button type="button" onClick={() => setLang("sv")} className="h-11 rounded-full border border-line px-4 text-sm text-fg">Svenska</button>
        </div>
        {questions.map((item: { id: string; q: string; choices: string[] }) => (
          <fieldset key={item.id} className="flex flex-col gap-2">
            <legend className="text-base text-fg">{item.q}</legend>
            {item.choices.map((choice: string, index: number) => (
              <button key={choice} type="button" className="h-11 rounded-xl border border-line px-3 text-left text-sm text-fg" onClick={() => {
                const result = grade(item.id, index);
                setNote(result.ok ? "Correct." : `Answer: ${result.correct}`);
                setHistory((log) => track(log, { label: `${item.id} ${result.ok ? "right" : "wrong"}` }));
              }}>{choice}</button>
            ))}
          </fieldset>
        ))}
        <p className="text-sm text-muted" role="status">{note}</p>
      </Panel>
      <Panel title="Cards">
        <form className="flex flex-col gap-2" onSubmit={(event) => {
          event.preventDefault();
          try {
            setCards((list) => addCard(list, front, back));
            setFront("");
            setBack("");
          } catch (error) {
            setNote(error instanceof Error ? error.message : "Card needs both sides.");
          }
        }}>
          <input value={front} onChange={(event) => setFront(event.target.value)} placeholder="Front" aria-label="Card front" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
          <input value={back} onChange={(event) => setBack(event.target.value)} placeholder="Back" aria-label="Card back" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
          <button type="submit" className="h-11 rounded-xl bg-accent text-sm font-medium text-accent-ink">Add card</button>
        </form>
        {due[0] ? (
          <div className="rounded-xl border border-line p-3">
            <p className="text-fg">{due[0].front}</p>
            {show ? <p className="mt-2 text-muted">{due[0].back}</p> : null}
            <div className="mt-3 flex gap-2">
              <button type="button" className="h-11 flex-1 rounded-xl border border-line text-sm text-fg" onClick={() => setShow(true)}>Show</button>
              <button type="button" className="h-11 flex-1 rounded-xl border border-line text-sm text-fg" onClick={() => { setCards((list) => reviewCard(list, due[0].id, 1)); setShow(false); }}>Again</button>
              <button type="button" className="h-11 flex-1 rounded-xl bg-accent text-sm text-accent-ink" onClick={() => { setCards((list) => reviewCard(list, due[0].id, 4)); setShow(false); }}>Good</button>
            </div>
          </div>
        ) : <p className="text-sm text-muted">{cards.length ? "Nothing due." : "No cards yet."}</p>}
      </Panel>
      <Panel title="Algebra">
        <form className="flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          try {
            const solved = solveLinear(equation);
            setSteps(solved.steps);
            setHistory((log) => track(log, { label: `x = ${solved.x}` }));
          } catch (error) {
            setSteps([error instanceof Error ? error.message : "Could not solve that."]);
          }
        }}>
          <input value={equation} onChange={(event) => setEquation(event.target.value)} aria-label="Equation" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
          <button className="h-12 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink" type="submit">Solve</button>
        </form>
        <ol className="list-decimal pl-5 text-sm leading-relaxed text-fg">{steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p className="text-sm text-muted">Ohm check: 12 V and 2 A is {ohms({ voltage: 12, current: 2 }).resistance} ohm.</p>
      </Panel>
      <Panel title="Projectile">
        <label className="text-sm text-muted">Speed {speed} m/s
          <input type="range" min={5} max={40} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="mt-2 w-full" />
        </label>
        <label className="text-sm text-muted">Angle {angle}°
          <input type="range" min={15} max={75} value={angle} onChange={(event) => setAngle(Number(event.target.value))} className="mt-2 w-full" />
        </label>
        <p className="text-sm text-fg">Range {flight.range} m · height {flight.height} m · time {flight.time} s</p>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={arc}>
              <CartesianGrid stroke="var(--color-line)" />
              <XAxis dataKey="x" stroke="var(--color-muted)" unit="m" />
              <YAxis stroke="var(--color-muted)" unit="m" />
              <Tooltip />
              <Line type="monotone" dataKey="y" stroke="var(--color-accent)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Reading">
        <textarea value={doc} onChange={(event) => setDoc(event.target.value)} className="min-h-28 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
        <p className="text-sm text-muted">{reading.words} words · about {reading.minutes} min · {reading.questions.length} questions</p>
        <ul className="text-sm text-fg">{reading.headings.map((line: string) => <li key={line}>{line}</li>)}</ul>
      </Panel>
      <Panel title="Progress">
        {history.length ? history.slice(0, 8).map((item, index) => <p key={`${item.label}-${index}`} className="text-sm text-fg">{item.label}</p>) : <p className="text-sm text-muted">Quizzes and solved equations land here.</p>}
      </Panel>
      <div className="lg:col-span-2"><StudyPlus /></div>
    </div>
  );
}

function BusinessRoom() {
  const [price, setPrice] = useState(80);
  const [cost, setCost] = useState(50);
  const [fixed, setFixed] = useState(1000);
  const [sandbox, setSandbox] = useState(stock(emptySandbox(), "lamp", 12, 50));
  const [human, setHuman] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [orderNote, setOrderNote] = useState("Sandbox only. No payment provider is called.");
  const suppliers = scoreSuppliers([
    { name: "North glass", price: 42, days: 6, quality: 4 },
    { name: "Harbor brass", price: 36, days: 14, quality: 3 },
    { name: "Local mill", price: 48, days: 3, quality: 5 },
  ]);
  const money = margin({ price, cost });
  const even = breakEven({ fixed, price, cost });
  const tax = vat({ net: price });
  const plan = planOutline({ name: "North lamp", offer: "a brass desk lamp", customer: "people who work at a small table" });
  const shop = storefront({ name: "North lamp", products: [{ name: "Desk lamp", price }] });
  const copy = marketingDraft({ name: "North lamp", offer: "a brass desk lamp" });
  const brief = researchBrief({ product: "desk lamp", region: "Sweden" });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Numbers">
        <div className="grid grid-cols-3 gap-2">
          <NumberField label="Price" value={price} onChange={setPrice} />
          <NumberField label="Cost" value={cost} onChange={setCost} />
          <NumberField label="Fixed" value={fixed} onChange={setFixed} />
        </div>
        <p className="text-sm text-fg">Margin {money.percent}% · break-even {even.units} units · VAT gross {tax.gross}</p>
      </Panel>
      <Panel title="Suppliers">
        <p className="text-sm text-muted">{brief.note}</p>
        <ul className="flex flex-col gap-2">
          {suppliers.map((item: { name: string; score: number; days: number; price: number }) => (
            <li key={item.name} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm text-fg">
              <span>{item.name}</span><span>score {item.score}</span>
            </li>
          ))}
        </ul>
        {brief.questions.map((question: string) => <p key={question} className="text-sm text-muted">{question}</p>)}
      </Panel>
      <Panel title={plan.name}>
        {plan.sections.map((section: { id: string; title: string; body: string }) => (
          <p key={section.id} className="text-sm leading-relaxed text-fg"><span className="text-muted">{section.title}. </span>{section.body}</p>
        ))}
        <p className="text-sm text-fg">{copy.headline}</p>
        <p className="text-sm text-muted">{copy.post}</p>
      </Panel>
      <Panel title="Storefront preview">
        <p className="font-display text-3xl text-fg">{shop.name}</p>
        {shop.products.map((product: { name: string; price: number }) => (
          <p key={product.name} className="text-base text-fg">{product.name} · {product.price}</p>
        ))}
        <p className="text-sm text-muted">Preview only. Nothing is published.</p>
        <p className="text-sm text-fg">Sandbox stock {sandbox.sku.lamp?.units ?? 0} · cash {sandbox.cash}</p>
        <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={human} onChange={(event) => setHuman(event.target.checked)} /> A person allows it</label>
        <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={guardian} onChange={(event) => setGuardian(event.target.checked)} /> A guardian allows it</label>
        <div className="flex gap-2">
          <button type="button" className="h-11 flex-1 rounded-xl border border-line text-sm text-fg" onClick={() => order("sandbox")}>Sandbox order</button>
          <button type="button" className="h-11 flex-1 rounded-xl bg-accent text-sm font-medium text-accent-ink" onClick={() => order("live")}>Live charge</button>
        </div>
        <p className="text-sm text-muted" role="status">{orderNote}</p>
      </Panel>
      <div className="lg:col-span-2"><BusinessPlus /></div>
    </div>
  );

  function order(settle: "sandbox" | "live") {
    const placed = placeOrder(sandbox, { sku: "lamp", units: 1, settle }, { human, guardian });
    setSandbox(placed.sandbox);
    setOrderNote(placed.ok && placed.order
      ? `${placed.order.settle}. No payment provider was contacted.`
      : placed.message || "The order did not go through.");
  }
}

function VibeRoom() {
  const [profile, setProfile] = useState({ ...DEFAULT_PROFILE });
  const [profiles, setProfiles] = useState([DEFAULT_PROFILE]);
  const [mediaText, setMediaText] = useState("play focus piano");
  const [lightText, setLightText] = useState("lights teal 40%");
  const [context, setContext] = useState<{ text: string }[]>([]);
  const [note, setNote] = useState("Working on the chess module.");
  const media = parseMedia(mediaText);
  const lights = parseLights(lightText);
  const instructions = compileInstructions(profile);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Personality">
        <label className="text-sm text-muted">Name
          <input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-fg" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Select label="Humor" value={profile.humor} options={["dry", "warm", "none"]} onChange={(humor) => setProfile({ ...profile, humor })} />
          <Select label="Tone" value={profile.tone} options={["calm", "direct", "playful"]} onChange={(tone) => setProfile({ ...profile, tone })} />
          <Select label="Length" value={profile.length} options={["short", "medium"]} onChange={(length) => setProfile({ ...profile, length })} />
          <Select label="Language" value={profile.language} options={["auto", "en", "sv"]} onChange={(language) => setProfile({ ...profile, language })} />
        </div>
        <button type="button" className="h-11 rounded-xl bg-accent text-sm font-medium text-accent-ink" onClick={() => {
          try { setProfiles(saveProfile(profiles, profile)); } catch (error) { setNote(error instanceof Error ? error.message : "Name was rejected."); }
        }}>Save profile</button>
        <p className="text-sm leading-relaxed text-muted">{instructions}</p>
        <p className="text-sm text-fg">{profiles.map((item) => item.name).join(" · ")}</p>
      </Panel>
      <Panel title="Commands">
        <label className="text-sm text-muted">Media
          <input value={mediaText} onChange={(event) => setMediaText(event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-fg" />
        </label>
        <p className="text-sm text-fg">{media ? JSON.stringify(media) : "No media command."} Payload only.</p>
        <label className="text-sm text-muted">Lights
          <input value={lightText} onChange={(event) => setLightText(event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-fg" />
        </label>
        <p className="flex items-center gap-2 text-sm text-fg">
          {lights ? <span className="inline-block size-4 rounded-full border border-line" style={{ background: lights.color }} /> : null}
          {lights ? JSON.stringify(lights) : "No light command."}
        </p>
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); setContext(rememberContext(context, note)); }}>
          <input value={note} onChange={(event) => setNote(event.target.value)} aria-label="Context note" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
          <button className="h-12 rounded-xl border border-line px-3 text-sm text-fg" type="submit">Remember</button>
        </form>
        {context.map((item) => <p key={item.text} className="text-sm text-muted">{item.text}</p>)}
      </Panel>
      <div className="lg:col-span-2"><VibePlus /></div>
    </div>
  );
}

function StudioRoom() {
  const [title, setTitle] = useState("North lamp brief");
  const [outline, setOutline] = useState("Offer\n- Brass, not plastic\n- One size\nProof\n- Show the shade");
  const [phrase, setPhrase] = useState("good morning, the price is ready");
  const [to, setTo] = useState<"sv" | "en">("sv");
  const [project, setProject] = useState(() => addTask(scaffold({ name: "North lamp", kind: "note" }), "Sketch the shade"));
  const [task, setTask] = useState("");
  const [raw, setRaw] = useState("");
  const slides = slidesFromOutline(outline);
  const poster = svgPoster({ title, subtitle: "Local draft", accent: "#c6a15b" });
  const translated = translate(phrase, to);
  const document = documentFromBrief({ title, summary: "A short product note.", points: ["One lamp", "Sandbox orders only"], next: "Ask a person before anything is charged." });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Document">
        <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Title" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
        <pre className="overflow-x-auto whitespace-pre-wrap text-sm leading-relaxed text-fg">{document}</pre>
      </Panel>
      <Panel title="Slides">
        <textarea value={outline} onChange={(event) => setOutline(event.target.value)} className="min-h-24 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
        <ol className="flex flex-col gap-2">
          {slides.map((slide: { title: string; bullets: string[] }, index: number) => (
            <li key={`${slide.title}-${index}`} className="rounded-xl border border-line p-3">
              <p className="font-display text-2xl text-fg">{slide.title}</p>
              {slide.bullets.map((bullet: string) => <p key={bullet} className="text-sm text-muted">{bullet}</p>)}
            </li>
          ))}
        </ol>
      </Panel>
      <Panel title="Poster">
        <div className="overflow-hidden rounded-xl border border-line" dangerouslySetInnerHTML={{ __html: poster.replace(/<\?xml[^>]*\?>/, "") }} />
        <p className="text-sm text-muted">Local SVG. No image provider was called.</p>
      </Panel>
      <Panel title="Translation and project">
        <div className="flex gap-2">
          <input value={phrase} onChange={(event) => setPhrase(event.target.value)} aria-label="Phrase" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
          <button type="button" className="h-12 rounded-xl border border-line px-3 text-sm text-fg" onClick={() => setTo((value) => value === "sv" ? "en" : "sv")}>{to}</button>
        </div>
        <p className="text-sm text-fg">{translated.text}</p>
        <p className="text-sm text-muted">{translated.note}</p>
        <p className="text-sm text-fg">{project.id}</p>
        {(project.tasks ?? []).map((item: { id: number; title: string; done: boolean }) => (
          <button key={item.id} type="button" onClick={() => setProject(toggleTask(project, item.id))} className="h-11 rounded-xl border border-line px-3 text-left text-sm text-fg">
            {item.done ? "Done" : "Open"} · {item.title}
          </button>
        ))}
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); if (task.trim()) { setProject(addTask(project, task.trim())); setTask(""); } }}>
          <input value={task} onChange={(event) => setTask(event.target.value)} aria-label="Task" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
          <button className="h-12 rounded-xl bg-accent px-3 text-sm text-accent-ink" type="submit">Add</button>
        </form>
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => setRaw(exportProject(project))}>Export JSON</button>
        {raw ? <textarea value={raw} onChange={(event) => setRaw(event.target.value)} className="min-h-24 rounded-xl border border-line bg-bg px-3 py-2 text-xs text-fg" /> : null}
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
          try { setProject(importProject(raw || exportProject(project))); } catch (error) { setRaw(error instanceof Error ? error.message : "Import failed."); }
        }}>Import JSON</button>
      </Panel>
      <div className="lg:col-span-2"><StudioPlus /></div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl leading-none text-fg">{title}</h2>
      {children}
    </section>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="text-sm text-muted">{label}
      <input type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-2 text-fg" />
    </label>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="text-sm text-muted">{label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-2 text-fg">
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

function flightArc(speed: number, angleDeg: number) {
  const g = 9.81;
  const angle = (angleDeg * Math.PI) / 180;
  const vx = speed * Math.cos(angle);
  const vy = speed * Math.sin(angle);
  const total = (2 * vy) / g;
  return Array.from({ length: 25 }, (_, index) => {
    const time = (total * index) / 24;
    return { x: Math.round(vx * time * 10) / 10, y: Math.max(0, Math.round((vy * time - 0.5 * g * time * time) * 10) / 10) };
  });
}
