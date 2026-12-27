import { useEffect, useState } from "react";
import { answerLesson, balanceEquation, clozeFromDocument, element, pendulum, startLesson, wave } from "../../../JARVIS-0.3.0/showcase/modules/study/tutor.mjs";
import { showHint, startEquation, studentGuide, submitEquation } from "../../../JARVIS-0.3.0/showcase/modules/study/guide.mjs";
import { analytics, projectCash, runAgent } from "../../../JARVIS-0.3.0/showcase/modules/business/lab.mjs";
import { editScenario, emptyScenario, explainScenario } from "../../../JARVIS-0.3.0/showcase/modules/business/scenario.mjs";
import { atmosphere, rgbAdapter, toneFor } from "../../../JARVIS-0.3.0/showcase/modules/vibe/atmosphere.mjs";
import { particlePrefs, sendDevice } from "../../../JARVIS-0.3.0/showcase/modules/vibe/devices.mjs";
import { emptySheet, evalSheet, exportText, organizeTranscript, requestImage, setCell } from "../../../JARVIS-0.3.0/showcase/modules/studio/make.mjs";
import { packOffice, validatePack } from "../../../JARVIS-0.3.0/showcase/modules/studio/pack.mjs";
import { addDependency, addProjectNote, addProjectTask, completeTask, createProject, emptyDesk, exportDesk, importDesk, orderedTasks } from "../../../JARVIS-0.3.0/showcase/modules/mission/flow.mjs";
import { addSource, answerFromNotes, conflicts, createStudyDeck, emptyNotebook, makeQuiz, publicQuiz, sendToStudio } from "../../../JARVIS-0.3.0/showcase/modules/knowledge/notebook.mjs";
import { dryRoutine, executeRoutine, gamingWorkspaceTemplate, studySessionTemplate, summarizeNotesTemplate } from "../../../JARVIS-0.3.0/showcase/modules/automation/routine.mjs";

const MISSION_KEY = "jarvis-mission-05";
const KNOWLEDGE_KEY = "jarvis-knowledge-05";

export function StudyPlus() {
  const [lesson, setLesson] = useState(() => startLesson("linear-en"));
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [equation, setEquation] = useState("7 − 3x = 19");
  const [guide, setGuide] = useState(() => startEquation("7 − 3x = 19"));
  const [guess, setGuess] = useState("");
  const [balanced, setBalanced] = useState("");
  const swing = pendulum({ length: 1 });
  const sound = wave({ frequency: 4, wavelength: 2 });
  const sodium = element("Na", "en");
  const student = studentGuide(guide);
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl text-fg">Lesson</h2>
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        const next = startEquation(equation);
        setGuide(next);
        setNote(studentGuide(next).hint ? "Hint is ready." : "Answer is hidden until you submit.");
      }}>
        <input value={equation} onChange={(event) => setEquation(event.target.value)} aria-label="Equation" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button className="h-12 rounded-xl border border-line px-4 text-sm text-fg" type="submit">Set</button>
      </form>
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        const marked = submitEquation(guide, guess);
        setGuide(marked.state);
        setNote(marked.ok ? "That value holds." : "Not yet. Ask for a hint.");
        setGuess("");
      }}>
        <input value={guess} onChange={(event) => setGuess(event.target.value)} aria-label="Equation answer" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button className="h-12 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink" type="submit">Check</button>
        <button className="h-12 rounded-xl border border-line px-4 text-sm text-fg" type="button" onClick={() => setGuide(showHint(guide))}>Hint</button>
      </form>
      <p className="text-sm text-muted" role="status">{student.hint ? `Hint: ${student.hint}` : "No hint yet."} {note}</p>
      <p className="text-sm text-muted">{lesson.title} · {lesson.subject}</p>
      <p className="text-base text-fg">{lesson.prompt}</p>
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        const result = answerLesson(lesson, reply);
        setLesson(result.state);
        setNote(result.ok ? "That step holds." : (result.error ?? "Not yet."));
        setReply("");
      }}>
        <input value={reply} onChange={(event) => setReply(event.target.value)} aria-label="Lesson answer" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button className="h-12 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink" type="submit">Check lesson</button>
      </form>
      <p className="text-sm text-fg">Pendulum, 1 m: {swing.period} s. Wave 4 Hz × 2 m: {sound.speed} m/s. {sodium.name} is element {sodium.z}.</p>
      <form className="flex gap-2" onSubmit={(event) => {
        event.preventDefault();
        try { setBalanced(balanceEquation(equation).text); } catch (error) { setBalanced(error instanceof Error ? error.message : "Could not balance."); }
      }}>
        <button className="h-12 rounded-xl border border-line px-4 text-sm text-fg" type="submit">Balance if chemical</button>
      </form>
      <p className="text-sm text-fg">{balanced}</p>
      <p className="text-sm text-muted">{clozeFromDocument("A mitochondrion makes most of the cell's ATP today.").length} cloze item from the sample sentence.</p>
    </section>
  );
}

export function BusinessPlus() {
  const [scenario, setScenario] = useState(() => emptyScenario("North"));
  const report = explainScenario(scenario);
  const forecast = projectCash({ start: 200, monthlyRevenue: 80, monthlyCost: 45, months: 4, growth: 0.05 });
  const agent = runAgent("planner", { name: "North", offer: "brass lamps" });
  const stats = analytics([{ sku: "lamp", units: 3, total: 150 }]);
  return (
    <section className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl text-fg">Simulation</h2>
      <p className="text-sm text-muted">Virtual funds. Checkout is {report.checkout}. Nothing is charged.</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {(["price", "unitCost", "units", "returnsRate", "advertising", "fixed"] as const).map((key) => (
          <label key={key} className="text-xs text-muted">{key}
            <input aria-label={key} value={scenario[key]} onChange={(event) => setScenario(editScenario(scenario, { [key]: event.target.value }))} className="mt-1 h-11 w-full rounded-xl border border-line bg-bg px-2 text-sm text-fg" />
          </label>
        ))}
      </div>
      <p className="text-sm text-fg">Margin {report.margin}. Markup {report.markup}. Profit {report.profit}{report.negative ? " (negative)" : ""}{report.zeroSales ? " · zero sales" : ""}.</p>
      <p className="text-sm text-muted">{report.formulas[0]} {report.formulas[1]}</p>
      <p className="text-sm text-muted">Older four-month sample ends at {forecast.end}. {agent.sections?.[0]?.body} Sandbox revenue {stats.revenue}.</p>
    </section>
  );
}

export function VibePlus() {
  const [scene, setScene] = useState(() => atmosphere("focus"));
  const [count, setCount] = useState(25000);
  const [reduced, setReduced] = useState(false);
  const [lamp, setLamp] = useState("No lamp is connected. Nothing was sent.");
  const prefs = particlePrefs(scene.id, { count, reducedMotion: reduced });
  const adapter = rgbAdapter("wled", scene.lights);
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl text-fg">Atmosphere</h2>
      <div className="flex flex-wrap gap-2">
        {["focus", "relax", "night", "ember"].map((id) => (
          <button key={id} type="button" onClick={() => setScene(atmosphere(id))} className="h-11 rounded-full border border-line px-4 text-sm text-fg">{id}</button>
        ))}
      </div>
      <label className="text-sm text-muted">Particle count
        <input aria-label="Particle count" value={count} onChange={(event) => setCount(Number(event.target.value) || 0)} className="ml-2 h-11 w-28 rounded-xl border border-line bg-bg px-2 text-fg" />
      </label>
      <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={reduced} onChange={(event) => setReduced(event.target.checked)} /> Reduced motion</label>
      <p className="text-sm text-fg">Motion {prefs.motion}. Count kept at {prefs.suggestedCount}. Tone {scene.style.id}.</p>
      <div className="flex gap-2">{scene.particles.palette.map((color: string) => <span key={color} className="size-8 rounded-full border border-line" style={{ background: color }} />)}</div>
      <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
        const result = sendDevice("wled", { deviceId: "desk-lamp", color: scene.lights.color }, {});
        setLamp(result.changed ? "Sent." : "Disconnected. The payload was not sent.");
      }}>Try the lamp</button>
      <p className="text-sm text-muted">{lamp} Payload only: {adapter ? JSON.stringify(adapter.body) : "none"}. Tone {toneFor("Can you keep this short?")}.</p>
    </section>
  );
}

export function StudioPlus() {
  const [sheet, setSheet] = useState(() => setCell(setCell(emptySheet(), "A1", "4"), "A2", "=A1+6"));
  const [imageNote, setImageNote] = useState("No image provider is connected.");
  const [fileNote, setFileNote] = useState("No file exported yet.");
  const values = evalSheet(sheet) as Record<string, number | string>;
  const transcript = organizeTranscript("Ada: The shade is brass.\nKeep the cord short.");
  return (
    <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl text-fg">Sheet and transcript</h2>
      <p className="text-sm text-fg">A1 {values.A1} · A2 {values.A2}</p>
      <p className="text-sm text-muted">{exportText("# Note\n\nLocal export.", "txt").contents.trim()}</p>
      <p className="text-sm text-fg">{transcript.turns.map((turn: { speaker: string | null; text: string }) => `${turn.speaker ?? "Line"}: ${turn.text}`).join(" ")}</p>
      <p className="text-sm text-muted">Transcript only. No audio file was opened.</p>
      <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
        const packed = packOffice("docx", { title: "Note", body: "Local export." });
        const check = validatePack(packed);
        const blob = new Blob([packed.bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "note.docx";
        link.click();
        URL.revokeObjectURL(url);
        setFileNote(check.ok ? "DOCX structure checked. Download started." : "The file failed the structure check.");
      }}>Download DOCX</button>
      <p className="text-sm text-muted">{fileNote}</p>
      <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
        void requestImage("brass lamp").then((result: { ok: boolean }) => {
          setImageNote(result.ok ? "Host image returned." : "No image call was invented.");
        });
      }}>Ask for an image</button>
      <p className="text-sm text-muted">{imageNote}</p>
    </section>
  );
}

type Desk = ReturnType<typeof emptyDesk>;
type Task = { id: string; title: string; state: string; dependsOn: string[]; agentRan: boolean };

export function MissionRoom() {
  const [desk, setDesk] = useState<any>(() => emptyDesk());
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("Fysikprov");
  const [note, setNote] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(MISSION_KEY);
      if (raw) setDesk(importDesk(raw));
    } catch { /* ignore a bad save */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(MISSION_KEY, exportDesk(desk));
  }, [desk, ready]);
  const project = desk.projects.find((item: { id: string }) => item.id === desk.activeId) ?? null;
  const tasks = project ? orderedTasks(project) as Task[] : [];
  function openProject() {
    const created = createProject(desk, name.trim() || "Project");
    setDesk(created.desk);
    setStatus(`Created ${created.project.name}`);
  }
  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_18rem]">
      <div className="flex flex-col gap-2">
        <h2 className="font-display text-2xl text-fg">{project?.name ?? "No project"}</h2>
        {tasks.map((task) => (
          <div key={task.id} className="rounded-xl border border-line bg-surface p-3">
            <p className="text-sm text-fg">{task.title}</p>
            <p className="text-xs text-muted">{task.state}{task.dependsOn.length ? ` · after ${task.dependsOn.join(", ")}` : ""} · agent {task.agentRan ? "ran" : "not run"}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="h-10 rounded-lg border border-line px-2 text-xs text-fg" onClick={() => {
                const result = completeTask(desk, project.id, task.id);
                setStatus(result.ok ? `${task.title} complete` : result.reason);
                if (result.ok) setDesk(result.desk);
              }}>Complete</button>
              <button type="button" className="h-10 rounded-lg border border-line px-2 text-xs text-fg" onClick={() => {
                const other = tasks.find((item) => item.id !== task.id);
                if (!other) return;
                const result = addDependency(desk, project.id, task.id, other.id);
                setStatus(result.ok ? `${task.id} depends on ${other.id}` : "That link loops.");
                if (result.ok) setDesk(result.desk);
              }}>Link previous</button>
            </div>
          </div>
        ))}
        {project?.activity?.[0] ? <p className="text-sm text-muted">Latest: {project.activity[0].text}</p> : null}
      </div>
      <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); openProject(); }}>
        <input value={name} onChange={(event) => setName(event.target.value)} aria-label="Project name" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button className="h-12 rounded-xl bg-accent text-sm font-medium text-accent-ink" type="submit">Create project</button>
        <input value={note} onChange={(event) => setNote(event.target.value)} aria-label="Note" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
          if (!project) return;
          const result = addProjectNote(desk, project.id, note || "Note");
          setDesk(result.desk);
          setNote("");
          setStatus("Note saved");
        }}>Attach note</button>
        <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label="Task" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
        <button type="button" className="h-12 rounded-xl border border-line text-sm text-fg" onClick={() => {
          if (!project || !title.trim()) return;
          const result = addProjectTask(desk, project.id, title.trim());
          setDesk(result.desk);
          setTitle("");
          setStatus("Task added");
        }}>Add task</button>
        <p className="text-sm text-muted" role="status">{status}</p>
      </form>
    </section>
  );
}

export function KnowledgeRoom() {
  const [book, setBook] = useState<any>(() => emptyNotebook("Lab"));
  const [ready, setReady] = useState(false);
  const [body, setBody] = useState("Förändring av hastighet kallas acceleration.");
  const [query, setQuery] = useState("förändring");
  const [selected, setSelected] = useState<string[]>([]);
  const [out, setOut] = useState("No evidence yet.");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KNOWLEDGE_KEY);
      if (raw) setBook(JSON.parse(raw));
    } catch { /* ignore */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KNOWLEDGE_KEY, JSON.stringify(book));
  }, [book, ready]);
  const answer = answerFromNotes(book, query);
  const clash = conflicts(book);
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <form className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4" onSubmit={(event) => {
        event.preventDefault();
        const added = addSource(book, { title: body.slice(0, 32) || "Note", body, path: `pasted-${book.sources.length + 1}.txt`, revision: 1 });
        setOut(added.ok ? "Saved as data. It was not run." : (added.reason ?? "Could not save."));
        if (added.ok) {
          setBook(added.book);
          setSelected([added.source.id]);
        }
      }}>
        <h2 className="font-display text-2xl text-fg">Notebook</h2>
        <textarea value={body} onChange={(event) => setBody(event.target.value)} aria-label="Document" className="min-h-24 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
        <button className="h-12 rounded-xl bg-accent text-sm font-medium text-accent-ink" type="submit">Save note</button>
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search" className="h-12 rounded-xl border border-line bg-bg px-3 text-fg" />
        <p className="text-sm text-fg">{answer.found ? answer.excerpts[0].passage : answer.answer}</p>
        <p className="text-sm text-muted">{clash.length ? `Conflict on ${clash[0].key}: ${clash[0].left.value} vs ${clash[0].right.value}` : "No conflicting claims."}</p>
        <p className="text-sm text-muted" role="status">{out}</p>
      </form>
      <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
        <h2 className="font-display text-2xl text-fg">Selected only</h2>
        {book.sources.map((source: { id: string; title: string }) => (
          <label key={source.id} className="flex items-center gap-2 text-sm text-fg">
            <input type="checkbox" checked={selected.includes(source.id)} onChange={() => setSelected((current) => current.includes(source.id) ? current.filter((id) => id !== source.id) : [...current, source.id])} />
            {source.title}
          </label>
        ))}
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => setOut(`${createStudyDeck(book, selected).cards.length} cards from the selection.`)}>Create study deck</button>
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
          const quiz = publicQuiz(makeQuiz(book, selected));
          setOut(quiz.questions[0]?.prompt ?? "No quiz from that selection.");
        }}>Make quiz</button>
        <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
          const packet = sendToStudio(book, selected);
          setOut(`${packet.processing}: ${packet.title}`);
        }}>Send to Studio</button>
      </div>
    </section>
  );
}

export function AutomationRoom() {
  const [name, setName] = useState("study");
  const [line, setLine] = useState("A dry run sends nothing.");
  const routine = name === "gaming" ? gamingWorkspaceTemplate() : name === "notes" ? summarizeNotesTemplate() : studySessionTemplate();
  return (
    <section className="flex max-w-xl flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <h2 className="font-display text-2xl text-fg">{routine.name}</h2>
      <p className="text-sm text-muted">Dry run only until a host executor is connected. A checkbox on this page is not permission.</p>
      <div className="flex flex-wrap gap-2">
        {["study", "gaming", "notes"].map((id) => (
          <button key={id} type="button" onClick={() => setName(id)} className="h-11 rounded-full border border-line px-4 text-sm text-fg">{id}</button>
        ))}
      </div>
      <button type="button" className="h-12 rounded-xl bg-accent text-sm font-medium text-accent-ink" onClick={() => {
        void dryRoutine(routine, { topic: "fysik", notes: "Pendeln", approve: true }).then((run) => {
          setLine(`${run.ok ? "Dry run ok" : run.reason}. External actions ${run.externalActions}. ${run.context?.text ?? ""}`);
        });
      }}>Dry run</button>
      <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => {
        void executeRoutine(routine, { approve: true }, {}).then((run) => {
          setLine(run.reason === "executor-unavailable" ? "Executor unavailable. Nothing ran." : (run.reason ?? "ok"));
        });
      }}>Run</button>
      <button type="button" className="h-11 rounded-xl border border-line text-sm text-fg" onClick={() => setLine("Cancelled. No step was sent.")}>Stop</button>
      <p className="text-sm text-fg" role="status">{line}</p>
    </section>
  );
}
