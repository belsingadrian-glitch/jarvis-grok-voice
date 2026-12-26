// @ts-nocheck
/** Local project board. Agent status is a record, not a launched process. */

export function emptyBoard(name = "Mission") {
  return { name, tasks: [], milestones: [], notes: [], files: [], deps: [], activity: [] };
}

export function addTask(board, title, column = "backlog") {
  const task = { id: board.tasks.length + 1, title: String(title).slice(0, 140), column: normalize(column), status: "open", agent: "idle" };
  return touch(board, { tasks: [...board.tasks, task] }, `Added ${task.title}`);
}

export function moveTask(board, id, column) {
  const next = normalize(column);
  return touch(board, { tasks: board.tasks.map((task) => task.id === id ? { ...task, column: next } : task) }, `Moved ${id} to ${next}`);
}

export function setAgent(board, id, agent) {
  const status = ["idle", "working", "blocked", "done"].includes(agent) ? agent : "idle";
  return touch(board, { tasks: board.tasks.map((task) => task.id === id ? { ...task, agent: status } : task) }, `Agent ${id} is ${status}`);
}

export function addMilestone(board, title, due = null) {
  const milestone = { id: board.milestones.length + 1, title: String(title).slice(0, 140), due, done: false };
  return touch(board, { milestones: [...board.milestones, milestone] }, `Milestone ${milestone.title}`);
}

export function depend(board, taskId, onId) {
  if (taskId === onId) return { ok: false, reason: "cycle", board };
  const deps = [...board.deps, { task: taskId, on: onId }];
  if (reaches(deps, onId, taskId)) return { ok: false, reason: "cycle", board };
  return { ok: true, board: touch({ ...board, deps }, {}, `${taskId} depends on ${onId}`) };
}

export function addNote(board, text) {
  const note = { id: board.notes.length + 1, text: String(text).slice(0, 500) };
  return touch(board, { notes: [...board.notes, note] }, "Note");
}

export function attachFile(board, path, taskId = null) {
  const file = { path: String(path).slice(0, 180), taskId };
  return touch(board, { files: [...board.files, file] }, `File ${file.path}`);
}

export function boardProgress(board) {
  const total = board.tasks.length;
  const done = board.tasks.filter((task) => task.column === "done").length;
  return { total, done, remaining: total - done, ratio: total ? Math.round((done / total) * 100) : 0 };
}

export function exportBoard(board) {
  return JSON.stringify(board);
}

export function importBoard(json) {
  const data = JSON.parse(json);
  if (!data || !Array.isArray(data.tasks)) throw new Error("A board needs tasks.");
  return { notes: [], files: [], deps: [], activity: [], milestones: [], name: "Mission", ...data };
}

function normalize(column) {
  return ["backlog", "doing", "done"].includes(column) ? column : "backlog";
}

function touch(board, patch, text) {
  const activity = [{ text, at: Date.now() }, ...(board.activity ?? [])].slice(0, 50);
  return { ...board, ...patch, activity };
}

function reaches(deps, from, target, seen = new Set()) {
  if (from === target) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  for (const edge of deps) {
    if (edge.task === from && reaches(deps, edge.on, target, seen)) return true;
  }
  return false;
}
