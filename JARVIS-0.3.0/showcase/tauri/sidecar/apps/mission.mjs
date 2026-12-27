import { addProjectNote, addProjectTask, completeTask, createProject, emptyDesk, exportDesk, importDesk } from "../../../modules/mission/flow.mjs";

export async function handle(args = {}, host = {}) {
  if (host.signal?.aborted) return { ok: false, reason: "cancelled" };
  let desk = emptyDesk();
  try {
    const saved = await host.storage?.get?.("mission");
    if (saved) desk = importDesk(saved);
  } catch {
    return { ok: false, reason: "storage" };
  }
  if (args.op === "project") desk = createProject(desk, args.name).desk;
  const projectId = desk.activeId;
  if (args.op === "note" && projectId) desk = addProjectNote(desk, projectId, args.text).desk;
  if (args.op === "task" && projectId) {
    const added = addProjectTask(desk, projectId, args.title, { dependsOn: args.dependsOn ?? [] });
    if (!added.ok) return { ok: false, reason: added.reason, desk };
    desk = added.desk;
  }
  if (args.op === "complete" && projectId) {
    const done = completeTask(desk, projectId, args.taskId);
    if (!done.ok) return { ok: false, reason: done.reason, desk };
    desk = done.desk;
  }
  if (host.storage?.set) await host.storage.set("mission", exportDesk(desk));
  return { ok: true, desk };
}
