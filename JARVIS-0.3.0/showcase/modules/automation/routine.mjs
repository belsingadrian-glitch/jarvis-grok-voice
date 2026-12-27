// @ts-nocheck
/** Routines call one host executor. A page flag is not consent. Dry runs send nothing. */

const ACTIONS = {
  trigger: { external: false },
  append: { external: false },
  template: { external: false },
  set: { external: false },
  "study.session": { external: false },
  "notes.summarize": { external: false },
  "workspace.prepare": { external: false },
  notify: { external: true },
  device: { external: true },
  shell: { external: true },
  pay: { external: true },
  publish: { external: true },
  network: { external: true },
  credential: { external: true },
};

export function emptyRoutine(name = "Routine") {
  const id = String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "routine";
  return { version: 1, id, name, enabled: false, draft: true, nodes: [], edges: [], history: [], zone: "Europe/Stockholm" };
}

export function addStep(routine, node) {
  if (!node?.id) throw new Error("A step needs an id.");
  if (!ACTIONS[node.action] && node.type !== "condition") throw new Error(`Unsupported action ${node.action ?? node.type}.`);
  if (routine.nodes.some((item) => item.id === node.id)) throw new Error("Duplicate step.");
  return { ...routine, nodes: [...routine.nodes, { params: {}, ...node }] };
}

export function linkSteps(routine, from, to, when = null) {
  return { ...routine, edges: [...routine.edges, { from, to, when }] };
}

export function studySessionTemplate() {
  return chain("Start a study session", [
    ["start", "trigger", "trigger"],
    ["open", "action", "study.session", { topic: "{{topic}}" }],
    ["note", "action", "append", { text: "session" }],
  ]);
}

export function gamingWorkspaceTemplate() {
  return chain("Prepare a gaming workspace", [
    ["start", "trigger", "trigger"],
    ["prep", "action", "workspace.prepare", { profile: "gaming" }],
    ["note", "action", "append", { text: "workspace" }],
  ]);
}

export function summarizeNotesTemplate() {
  return chain("Summarize selected notes", [
    ["start", "trigger", "trigger"],
    ["sum", "action", "notes.summarize", { text: "{{notes}}" }],
    ["keep", "action", "append", { text: "summary" }],
  ]);
}

export function importWatchedLesson(lesson) {
  let routine = emptyRoutine(lesson?.name || "Watched lesson");
  routine = { ...routine, enabled: false, draft: true, source: "watch-learn" };
  routine = addStep(routine, { id: "start", type: "trigger", action: "trigger" });
  let previous = "start";
  for (const [index, step] of (lesson?.steps ?? []).entries()) {
    const action = ACTIONS[step.action] ? step.action : "append";
    const id = `s${index + 1}`;
    routine = addStep(routine, { id, type: "action", action, params: step.params ?? { text: step.text ?? "" } });
    routine = linkSteps(routine, previous, id);
    previous = id;
  }
  return routine;
}

export function validateRoutine(routine) {
  const errors = [];
  if (!routine.nodes.some((node) => node.type === "trigger")) errors.push("trigger");
  for (const node of routine.nodes) {
    if (node.type !== "condition" && !ACTIONS[node.action]) errors.push(`action:${node.id}`);
  }
  const seen = new Set();
  const walk = (id, depth) => {
    if (depth > 32) errors.push("depth");
    if (seen.has(id)) return;
    seen.add(id);
    for (const edge of routine.edges.filter((item) => item.from === id)) walk(edge.to, depth + 1);
  };
  const start = routine.nodes.find((node) => node.type === "trigger");
  if (start) walk(start.id, 0);
  return { ok: errors.length === 0, errors };
}

export async function dryRoutine(routine, input = {}) {
  const local = { ...input };
  delete local.approve;
  delete local.consent;
  const walked = await walk(routine, local, { execute: null, consent: () => false, dry: true });
  return { ...walked, externalActions: 0, simulated: true };
}

export async function executeRoutine(routine, input = {}, host = {}) {
  if (routine.draft || routine.enabled === false) return { ok: false, reason: "draft", externalActions: 0, steps: [] };
  if (typeof host.execute !== "function") return { ok: false, reason: "executor-unavailable", externalActions: 0, steps: [] };
  const local = { ...input };
  delete local.approve;
  delete local.consent;
  return walk(routine, local, { ...host, dry: false });
}

export function schedulePreview({ hour = 8, minute = 0, timeZone = "Europe/Stockholm", from = Date.now(), days = 3, missed = "skip", lastRunKey = null, now = Date.now() } = {}) {
  const runs = [];
  const skipped = [];
  const seen = new Map();
  const start = Number(from);
  for (let t = start; t < start + (days + 1) * 86400000; t += 60 * 1000) {
    const parts = zoned(t, timeZone);
    if (parts.hour !== hour || parts.minute !== minute) continue;
    const key = `${parts.date}T${pad(hour)}:${pad(minute)}`;
    const bucket = seen.get(key) ?? [];
    bucket.push(t);
    seen.set(key, bucket);
  }
  for (const [key, instants] of seen) {
    if (runs.length >= days) break;
    const status = [];
    if (instants.length > 1) status.push("ambiguous");
    if (key === lastRunKey) status.push("duplicate-suppressed");
    const when = instants[0];
    if (when < now) {
      status.push(missed === "run-once" ? "catch-up" : "missed-skip");
      if (missed !== "run-once") {
        skipped.push({ key, when, status });
        continue;
      }
    }
    runs.push({ key, when, local: zoned(when, timeZone).label, status, timeZone });
  }
  const spring = missingCivil(hour, minute, timeZone, start, days);
  return { timeZone, missed, runs, skipped, missingCivil: spring };
}

export function restartGuard(history, key) {
  if ((history ?? []).some((item) => item.key === key && item.ok)) return { ok: false, reason: "duplicate" };
  return { ok: true };
}

export function parseAutomationCommand(text) {
  const raw = String(text ?? "").trim().toLowerCase();
  if (/^(?:dry run|torrkör|torrkor|simulera)$/.test(raw)) return { type: "dry" };
  if (/^(?:stop|stoppa|avbryt|cancel)$/.test(raw)) return { type: "cancel" };
  if (raw.includes("study") || raw.includes("plugg")) return { type: "template", id: "study" };
  if (raw.includes("gaming") || raw.includes("spel")) return { type: "template", id: "gaming" };
  if (raw.includes("summar") || raw.includes("sammanfat")) return { type: "template", id: "notes" };
  return null;
}

function chain(name, rows) {
  let routine = emptyRoutine(name);
  routine = { ...routine, enabled: true, draft: false };
  let previous = null;
  for (const [id, type, action, params] of rows) {
    routine = addStep(routine, { id, type, action, params: params ?? {} });
    if (previous) routine = linkSteps(routine, previous, id);
    previous = id;
  }
  return routine;
}

async function walk(routine, input, host) {
  const start = routine.nodes.find((node) => node.type === "trigger");
  if (!start) return { ok: false, reason: "trigger", steps: [], externalActions: 0 };
  const steps = [];
  let context = { ...input, log: [...(input.log ?? [])] };
  let current = start;
  const seen = new Set();
  let externalActions = 0;
  for (let guard = 0; guard < 32 && current; guard += 1) {
    if (host.signal?.aborted) {
      steps.push({ id: current.id, ok: false, reason: "cancelled" });
      return { ok: false, reason: "cancelled", steps, context, externalActions, simulated: Boolean(host.dry) };
    }
    if (seen.has(current.id)) break;
    seen.add(current.id);
    if (current.type === "condition") {
      const pass = testWhen(current.when, context);
      steps.push({ id: current.id, type: "condition", pass, ok: true });
      const edge = routine.edges.find((item) => item.from === current.id && item.when === (pass ? "yes" : "no"))
        ?? routine.edges.find((item) => item.from === current.id && !item.when);
      current = edge ? routine.nodes.find((node) => node.id === edge.to) : null;
      continue;
    }
    const spec = ACTIONS[current.action] ?? { external: true };
    if (spec.external) {
      const allowed = typeof host.consent === "function" && host.consent(current.action) === true;
      if (host.dry || !allowed) {
        steps.push({ id: current.id, action: current.action, ok: false, reason: "approval", sent: false });
        return { ok: false, reason: "approval", steps, context, externalActions: 0, simulated: Boolean(host.dry) };
      }
      const result = await host.execute(current.action, current.params ?? {}, { signal: host.signal });
      if (result?.ok === false) {
        steps.push({ id: current.id, action: current.action, ok: false, reason: result.reason ?? "failed", sent: false });
        return { ok: false, reason: result.reason ?? "failed", steps, context, externalActions, simulated: false };
      }
      externalActions += 1;
      steps.push({ id: current.id, action: current.action, ok: true, sent: true });
    } else if (current.action === "trigger") steps.push({ id: current.id, action: current.action, ok: true, sent: false });
    else if (current.action === "append") {
      context = { ...context, log: [...context.log, fill(current.params?.text ?? "", context)] };
      steps.push({ id: current.id, action: current.action, ok: true, sent: false });
    } else if (current.action === "template" || current.action === "notes.summarize" || current.action === "study.session" || current.action === "workspace.prepare") {
      context = { ...context, text: fill(current.params?.text ?? current.params?.topic ?? current.params?.profile ?? "", context) };
      steps.push({ id: current.id, action: current.action, ok: true, sent: false });
    } else if (current.action === "set") {
      context = { ...context, [current.params?.key]: current.params?.value };
      steps.push({ id: current.id, action: current.action, ok: true, sent: false });
    } else {
      steps.push({ id: current.id, action: current.action, ok: false, reason: "unsupported" });
      return { ok: false, reason: "unsupported", steps, context, externalActions: 0 };
    }
    const edge = routine.edges.find((item) => item.from === current.id && item.when !== "yes" && item.when !== "no")
      ?? routine.edges.find((item) => item.from === current.id);
    current = edge ? routine.nodes.find((node) => node.id === edge.to) : null;
  }
  const key = input.runKey ?? null;
  const run = { at: Date.now(), ok: true, key, steps };
  return {
    ok: true,
    steps,
    context,
    externalActions,
    simulated: Boolean(host.dry),
    routine: { ...routine, history: [run, ...routine.history].slice(0, 30) },
  };
}

function testWhen(when, context) {
  if (!when) return true;
  const value = context[when.key];
  if (when.op === "eq") return value === when.value;
  if (when.op === "gte") return Number(value) >= Number(when.value);
  if (when.op === "gt") return Number(value) > Number(when.value);
  return false;
}

function fill(template, context) {
  return String(template).replace(/\{\{(\w+)\}\}/g, (_, key) => String(context[key] ?? ""));
}

function zoned(time, timeZone) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(time)).map((part) => [part.type, part.value]));
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    label: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`,
  };
}

function missingCivil(hour, minute, timeZone, start, days) {
  const missing = [];
  const cursor = zoned(start, timeZone);
  const day = new Date(`${cursor.date}T12:00:00Z`);
  for (let i = 0; i < days; i += 1) {
    const stamp = new Date(day.getTime() + i * 86400000);
    const date = zoned(stamp.getTime(), timeZone).date;
    const hits = [];
    for (let t = stamp.getTime() - 18 * 3600000; t < stamp.getTime() + 18 * 3600000; t += 60000) {
      const parts = zoned(t, timeZone);
      if (parts.date === date && parts.hour === hour && parts.minute === minute) hits.push(t);
    }
    if (!hits.length) missing.push(`${date}T${pad(hour)}:${pad(minute)}`);
  }
  return missing;
}

function pad(value) {
  return String(value).padStart(2, "0");
}
