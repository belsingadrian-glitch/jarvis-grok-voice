// @ts-nocheck
/** A local workflow interpreter. Sensitive actions stop unless the host sets auth.approve. Nothing is sent. */

const SENSITIVE = new Set(["pay", "publish", "credential", "shell", "network", "device"]);

export function emptyWorkflow(name = "Workflow") {
  const id = String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workflow";
  return { id, name, nodes: [], edges: [], history: [] };
}

export function addNode(workflow, node) {
  if (!node?.id) throw new Error("A node needs an id.");
  if (workflow.nodes.some((item) => item.id === node.id)) throw new Error("Duplicate node.");
  return { ...workflow, nodes: [...workflow.nodes, node] };
}

export function linkNodes(workflow, from, to, when = null) {
  return { ...workflow, edges: [...workflow.edges, { from, to, when }] };
}

export function morningTemplate() {
  let workflow = emptyWorkflow("Morning focus");
  workflow = addNode(workflow, { id: "start", type: "trigger", action: "trigger" });
  workflow = addNode(workflow, { id: "note", type: "action", action: "template", params: { text: "Focus: {{topic}}" } });
  workflow = addNode(workflow, { id: "keep", type: "action", action: "append", params: { text: "queued" } });
  workflow = linkNodes(workflow, "start", "note");
  return linkNodes(workflow, "note", "keep");
}

export function studyTemplate() {
  let workflow = emptyWorkflow("Study check");
  workflow = addNode(workflow, { id: "start", type: "trigger", action: "trigger" });
  workflow = addNode(workflow, { id: "gate", type: "condition", when: { key: "score", op: "gte", value: 1 } });
  workflow = addNode(workflow, { id: "pass", type: "action", action: "append", params: { text: "pass" } });
  workflow = addNode(workflow, { id: "again", type: "action", action: "append", params: { text: "again" } });
  workflow = linkNodes(workflow, "start", "gate");
  workflow = linkNodes(workflow, "gate", "pass", "yes");
  return linkNodes(workflow, "gate", "again", "no");
}

export function dryRun(workflow, input = {}, auth = {}) {
  const start = workflow.nodes.find((node) => node.type === "trigger");
  if (!start) return { ok: false, reason: "trigger", steps: [], simulated: true };
  const steps = [];
  let context = { ...input, log: [...(input.log ?? [])] };
  let current = start;
  const seen = new Set();
  for (let guard = 0; guard < 32 && current; guard += 1) {
    if (seen.has(current.id)) break;
    seen.add(current.id);
    if (current.type === "condition") {
      const pass = testWhen(current.when, context);
      steps.push({ id: current.id, type: "condition", pass });
      const edge = workflow.edges.find((item) => item.from === current.id && item.when === (pass ? "yes" : "no"))
        ?? workflow.edges.find((item) => item.from === current.id && !item.when);
      current = edge ? workflow.nodes.find((node) => node.id === edge.to) : null;
      continue;
    }
    const action = current.action || "trigger";
    if (SENSITIVE.has(action) && !auth.approve) {
      steps.push({ id: current.id, action, ok: false, reason: "approval" });
      return { ok: false, reason: "approval", steps, context, simulated: true };
    }
    if (action === "trigger") steps.push({ id: current.id, action, ok: true });
    else if (action === "set") {
      context = { ...context, [current.params?.key]: current.params?.value };
      steps.push({ id: current.id, action, ok: true });
    } else if (action === "append") {
      context = { ...context, log: [...context.log, String(current.params?.text ?? "")] };
      steps.push({ id: current.id, action, ok: true });
    } else if (action === "template") {
      context = { ...context, text: fill(current.params?.text ?? "", context) };
      steps.push({ id: current.id, action, ok: true });
    } else if (SENSITIVE.has(action)) {
      steps.push({ id: current.id, action, ok: true, simulated: true, note: "Approved flag only. Nothing was sent." });
    } else {
      steps.push({ id: current.id, action, ok: false, reason: "unsupported" });
      return { ok: false, reason: "unsupported", steps, context, simulated: true };
    }
    const edge = workflow.edges.find((item) => item.from === current.id && item.when !== "yes" && item.when !== "no")
      ?? workflow.edges.find((item) => item.from === current.id);
    current = edge ? workflow.nodes.find((node) => node.id === edge.to) : null;
  }
  const run = { at: Date.now(), ok: true, steps };
  return { ok: true, steps, context, simulated: true, workflow: { ...workflow, history: [run, ...workflow.history].slice(0, 20) } };
}

export function cancelRun(run) {
  return { ...run, ok: false, cancelled: true, reason: "cancelled" };
}

function testWhen(when, context) {
  if (!when) return true;
  const value = context[when.key];
  if (when.op === "eq") return value === when.value;
  if (when.op === "contains") return String(value ?? "").toLowerCase().includes(String(when.value).toLowerCase());
  if (when.op === "gt") return Number(value) > Number(when.value);
  if (when.op === "gte") return Number(value) >= Number(when.value);
  return false;
}

function fill(template, context) {
  return String(template).replace(/\{\{(\w+)\}\}/g, (_, key) => String(context[key] ?? ""));
}
