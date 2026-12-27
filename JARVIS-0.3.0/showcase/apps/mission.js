import { button, el, field, keys, scope } from "./kit.js";
import { addProjectTask, completeTask, createProject, emptyDesk, importDesk, exportDesk, parseMissionCommand, reorderTask } from "../modules/mission/flow.mjs";

export const id = "mission";
export const title = { en: "Mission", sv: "Uppdrag" };

let stopKeys = () => {};
let desk = emptyDesk();

export function mount(root, ctx = {}) {
  desk = ctx.saved ? importDesk(ctx.saved) : emptyDesk();
  root.replaceChildren();
  scope(root, `.jarvis-mission button{min-height:44px}`);
  const status = el("p", "", "jarvis-status");
  const list = el("div", "", "jarvis-list");
  const name = { value: "Fysikprov" };
  const task = { value: "" };
  root.append(
    el("h2", title[ctx.lang] ?? title.en),
    field("Project", name.value, (value) => { name.value = value; }),
    button(ctx.lang === "sv" ? "Nytt projekt" : "New project", () => {
      desk = createProject(desk, name.value).desk;
      paint();
      ctx.save?.(exportDesk(desk));
    }),
    field(ctx.lang === "sv" ? "Uppgift" : "Task", "", (value) => { task.value = value; }),
    button(ctx.lang === "sv" ? "Lägg till" : "Add task", () => add(task.value)),
    list,
    status,
  );
  stopKeys = keys(root, {
    Enter: () => add(task.value),
    ArrowUp: () => move("up"),
    ArrowDown: () => move("down"),
  });
  paint();

  function add(titleText) {
    if (!desk.activeId) desk = createProject(desk, name.value).desk;
    const result = addProjectTask(desk, desk.activeId, titleText || "Task");
    if (!result.ok) { status.textContent = result.reason; return; }
    desk = result.desk;
    paint();
    ctx.save?.(exportDesk(desk));
  }
  function move(direction) {
    const project = desk.projects.find((item) => item.id === desk.activeId);
    const taskId = project?.order?.[0];
    if (!taskId) return;
    const result = reorderTask(desk, desk.activeId, taskId, direction);
    if (result.ok) desk = result.desk;
    paint();
  }
  function paint() {
    list.replaceChildren();
    const project = desk.projects.find((item) => item.id === desk.activeId);
    status.textContent = project ? project.activity[0]?.text ?? "" : (ctx.lang === "sv" ? "Inget projekt." : "No project yet.");
    for (const item of project?.tasks ?? []) {
      const row = el("div", `${item.title} · ${item.state}`);
      row.append(button(ctx.lang === "sv" ? "Klar" : "Done", () => {
        const result = completeTask(desk, desk.activeId, item.id);
        status.textContent = result.ok ? item.title : result.reason;
        if (result.ok) desk = result.desk;
        paint();
        ctx.save?.(exportDesk(desk));
      }));
      list.append(row);
    }
  }
}

export function leave() {
  stopKeys();
  stopKeys = () => {};
}

export function command(text) {
  return parseMissionCommand(text);
}
