import { button, el, scope } from "./kit.js";
import { dryRoutine, executeRoutine, gamingWorkspaceTemplate, parseAutomationCommand, studySessionTemplate, summarizeNotesTemplate } from "../modules/automation/routine.mjs";

export const id = "automation";
export const title = { en: "Automation", sv: "Automatisering" };
const templates = { study: studySessionTemplate, gaming: gamingWorkspaceTemplate, notes: summarizeNotesTemplate };
let stop = () => {};

export function mount(root, ctx = {}) {
  root.replaceChildren();
  scope(root, `.jarvis-automation button{min-height:44px}`);
  const out = el("p", ctx.lang === "sv" ? "Torrkörning skickar inget." : "A dry run sends nothing.");
  let current = studySessionTemplate();
  root.append(el("h2", title[ctx.lang] ?? title.en), out);
  for (const [name, factory] of Object.entries(templates)) {
    root.append(button(name, () => { current = factory(); out.textContent = current.name; }));
  }
  root.append(button(ctx.lang === "sv" ? "Torrkör" : "Dry run", async () => {
    const run = await dryRoutine(current, { topic: "fysik", notes: "Pendeln" });
    out.textContent = `${run.ok ? "ok" : run.reason} · external ${run.externalActions}`;
  }), button(ctx.lang === "sv" ? "Kör" : "Run", async () => {
    const run = await executeRoutine(current, {}, ctx.host ?? {});
    out.textContent = run.reason === "executor-unavailable" ? "Executor unavailable. Nothing ran." : (run.reason ?? "ok");
  }), button(ctx.lang === "sv" ? "Stoppa" : "Stop", () => { out.textContent = "cancelled"; }));
  const onKey = (event) => { if (event.key === "Escape") out.textContent = "cancelled"; };
  root.addEventListener("keydown", onKey);
  stop = () => root.removeEventListener("keydown", onKey);
  root.classList.add("jarvis-automation");
}

export function leave() { stop(); }

export function command(text) { return parseAutomationCommand(text); }
