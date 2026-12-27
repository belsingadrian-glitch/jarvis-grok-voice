// @ts-nocheck
/** Project board. A status label is not an agent run. Jobs need a host id. */

const STATES = ["draft", "queued", "running", "awaiting-approval", "paused", "cancelled", "failed", "complete"];
const NEXT = {
  draft: ["queued", "cancelled"],
  queued: ["running", "paused", "cancelled", "complete"],
  running: ["awaiting-approval", "paused", "cancelled", "failed", "complete"],
  "awaiting-approval": ["running", "cancelled", "failed"],
  paused: ["queued", "cancelled"],
  failed: ["queued"],
  cancelled: [],
  complete: [],
};
const UNSAFE = new Set(["pay", "publish", "shell", "credential", "device"]);

export function emptyDesk() {
  return { version: 1, projects: [], activeId: null };
}

export function createProject(desk, name, now = Date.now()) {
  const project = {
    id: nextId(desk.projects, "p"),
    name: String(name ?? "Project").slice(0, 80),
    notes: [],
    tasks: [],
    milestones: [],
    files: [],
    activity: [],
    order: [],
  };
  const next = stamp(desk, { projects: [...desk.projects, project], activeId: project.id }, project, `Created ${project.name}`, now);
  return { ok: true, desk: next, project: findProject(next, project.id) };
}

export function addProjectNote(desk, projectId, text, now = Date.now()) {
  return edit(desk, projectId, now, (project) => {
    const note = { id: nextId(project.notes, "n"), text: String(text ?? "").slice(0, 2000), at: now };
    return { project: { ...project, notes: [...project.notes, note] }, text: "Note added" };
  });
}

export function addProjectTask(desk, projectId, title, extra = {}) {
  const now = extra.now ?? Date.now();
  return edit(desk, projectId, now, (project) => {
    const task = {
      id: nextId(project.tasks, "t"),
      title: String(title ?? "Task").slice(0, 140),
      state: "draft",
      priority: ["low", "normal", "high"].includes(extra.priority) ? extra.priority : "normal",
      due: extra.due ?? null,
      notes: extra.note ? [String(extra.note).slice(0, 500)] : [],
      dependsOn: [],
      files: [],
      jobId: null,
      agentRan: false,
      kind: extra.kind ?? "work",
    };
    const dependsOn = (extra.dependsOn ?? []).filter((id) => project.tasks.some((item) => item.id === id));
    const cycle = dependsOn.some((id) => reaches(project.tasks, id, task.id) || id === task.id);
    if (cycle) return { error: "cycle" };
    task.dependsOn = dependsOn;
    return {
      project: { ...project, tasks: [...project.tasks, task], order: [...project.order, task.id] },
      text: `Task ${task.title}`,
    };
  });
}

export function addDependency(desk, projectId, taskId, onId, now = Date.now()) {
  return edit(desk, projectId, now, (project) => {
    if (taskId === onId) return { error: "cycle" };
    const task = project.tasks.find((item) => item.id === taskId);
    const on = project.tasks.find((item) => item.id === onId);
    if (!task || !on) return { error: "missing-task" };
    if (reaches(project.tasks, onId, taskId)) return { error: "cycle" };
    const tasks = project.tasks.map((item) => item.id === taskId ? { ...item, dependsOn: [...new Set([...item.dependsOn, onId])] } : item);
    return { project: { ...project, tasks }, text: `${taskId} depends on ${onId}` };
  });
}

export function transitionTask(desk, projectId, taskId, state, now = Date.now(), patch = {}) {
  if (!STATES.includes(state)) return { ok: false, reason: "state", desk };
  return edit(desk, projectId, now, (project) => {
    const task = project.tasks.find((item) => item.id === taskId);
    if (!task) return { error: "missing-task" };
    if (!NEXT[task.state].includes(state)) return { error: "transition", from: task.state, to: state };
    if (state === "complete") {
      const open = task.dependsOn.filter((id) => project.tasks.find((item) => item.id === id)?.state !== "complete");
      if (open.length) return { error: "prerequisite", blocking: open };
    }
    const tasks = project.tasks.map((item) => item.id === taskId ? { ...item, ...patch, state, agentRan: patch.agentRan === true ? true : item.agentRan } : item);
    return { project: { ...project, tasks }, text: `${taskId} ${task.state} -> ${state}` };
  });
}

export function completeTask(desk, projectId, taskId, now = Date.now()) {
  const project = findProject(desk, projectId);
  const task = project?.tasks.find((item) => item.id === taskId);
  if (!task) return { ok: false, reason: "missing-task", desk };
  if (task.state === "draft") {
    const queued = transitionTask(desk, projectId, taskId, "queued", now);
    if (!queued.ok) return queued;
    return transitionTask(queued.desk, projectId, taskId, "complete", now);
  }
  return transitionTask(desk, projectId, taskId, "complete", now);
}

export function bindWorkshop(desk, projectId, taskId, job, now = Date.now()) {
  if (!job?.id) return { ok: false, reason: "job", desk, agentRan: false };
  const running = transitionTask(desk, projectId, taskId, "running", now, { jobId: String(job.id), agentRan: true });
  if (!running.ok && findTask(desk, projectId, taskId)?.state === "draft") {
    const queued = transitionTask(desk, projectId, taskId, "queued", now);
    if (!queued.ok) return queued;
    return transitionTask(queued.desk, projectId, taskId, "running", now, { jobId: String(job.id), agentRan: true });
  }
  return running;
}

export function retitle(desk, projectId, taskId, label, now = Date.now()) {
  return edit(desk, projectId, now, (project) => ({
    project: { ...project, tasks: project.tasks.map((item) => item.id === taskId ? { ...item, title: String(label).slice(0, 140) } : item) },
    text: `Renamed ${taskId}`,
  }));
}

export function retryTask(desk, projectId, taskId, now = Date.now()) {
  const task = findTask(desk, projectId, taskId);
  if (!task) return { ok: false, reason: "missing-task", desk };
  if (UNSAFE.has(task.kind)) return { ok: false, reason: "unsafe", desk };
  if (task.state !== "failed") return { ok: false, reason: "transition", desk };
  return transitionTask(desk, projectId, taskId, "queued", now, { agentRan: false, jobId: null });
}

export function reorderTask(desk, projectId, taskId, direction, now = Date.now()) {
  return edit(desk, projectId, now, (project) => {
    const order = [...project.order];
    const index = order.indexOf(taskId);
    const next = index + (direction === "up" || direction < 0 ? -1 : 1);
    if (index < 0 || next < 0 || next >= order.length) return { error: "order" };
    [order[index], order[next]] = [order[next], order[index]];
    return { project: { ...project, order }, text: `Reordered ${taskId}` };
  });
}

export function attachRef(desk, projectId, path, taskId = null, now = Date.now()) {
  return edit(desk, projectId, now, (project) => {
    const file = { id: nextId(project.files, "f"), path: String(path ?? "").slice(0, 240), taskId };
    const tasks = taskId ? project.tasks.map((item) => item.id === taskId ? { ...item, files: [...item.files, file.id] } : item) : project.tasks;
    return { project: { ...project, files: [...project.files, file], tasks }, text: `File ${file.path}` };
  });
}

export function readRef(project, fileId, reader) {
  const file = project.files.find((item) => item.id === fileId);
  if (!file) return { ok: false, reason: "missing", path: null };
  let body = null;
  try {
    body = reader(file.path);
  } catch {
    body = null;
  }
  if (body == null) return { ok: false, reason: "missing", path: file.path };
  return { ok: true, path: file.path, body };
}

export function filterTasks(project, query = {}) {
  return orderedTasks(project).filter((task) => {
    if (query.state && task.state !== query.state) return false;
    if (query.priority && task.priority !== query.priority) return false;
    if (query.text && !task.title.toLowerCase().includes(String(query.text).toLowerCase())) return false;
    return true;
  });
}

export function orderedTasks(project) {
  const rank = new Map(project.order.map((id, index) => [id, index]));
  return [...project.tasks].sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

export function exportDesk(desk) {
  return JSON.stringify(desk);
}

export function importDesk(json) {
  const data = JSON.parse(json);
  if (!data || !Array.isArray(data.projects)) throw new Error("A desk needs projects.");
  return { version: 1, activeId: null, ...data };
}

export function parseMissionCommand(text) {
  const raw = String(text ?? "").trim();
  const task = raw.match(/^(?:add task|new task|lägg till|ny uppgift)\s+(.+)/i);
  if (task) return { type: "task", title: task[1].trim() };
  const project = raw.match(/^(?:new project|nytt projekt)\s+(.+)/i);
  if (project) return { type: "project", name: project[1].trim() };
  if (/^(?:klart|complete|mark done)\b/i.test(raw)) return { type: "complete" };
  return null;
}

function edit(desk, projectId, now, change) {
  const project = findProject(desk, projectId);
  if (!project) return { ok: false, reason: "missing-project", desk };
  const result = change(project);
  if (result.error) return { ok: false, reason: result.error, blocking: result.blocking, from: result.from, to: result.to, desk };
  const projects = desk.projects.map((item) => item.id === projectId ? result.project : item);
  return { ok: true, desk: stamp({ ...desk, projects }, result.project, result.project, result.text, now), project: findProject({ ...desk, projects }, projectId) };
}

function stamp(desk, patch, project, text, now) {
  const activity = [{ text, at: now }, ...(project.activity ?? [])].slice(0, 80);
  const projects = (patch.projects ?? desk.projects).map((item) => item.id === project.id ? { ...item, activity } : item);
  return { ...desk, ...patch, projects };
}

function findProject(desk, id) {
  return desk.projects.find((item) => item.id === id) ?? null;
}

function findTask(desk, projectId, taskId) {
  return findProject(desk, projectId)?.tasks.find((item) => item.id === taskId) ?? null;
}

function nextId(list, prefix) {
  const n = list.reduce((max, item) => Math.max(max, Number(String(item.id).slice(prefix.length)) || 0), 0) + 1;
  return `${prefix}${n}`;
}

function reaches(tasks, from, target, seen = new Set()) {
  if (from === target) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  seen.add(from);
  const task = tasks.find((item) => item.id === from);
  if (!task) return false;
  for (const id of task.dependsOn ?? []) {
    if (reaches(tasks, id, target, seen)) return true;
  }
  return false;
}
