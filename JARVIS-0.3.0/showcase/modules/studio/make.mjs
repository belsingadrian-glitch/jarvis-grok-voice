// @ts-nocheck
/** Documents, sheets, files and host-gated media. No provider is called unless the host injects one. */

export const TEMPLATES = {
  note: { id: "note", title: "Note", body: "# {{title}}\n\n{{body}}\n" },
  brief: { id: "brief", title: "Brief", body: "# {{title}}\n\nAudience: {{audience}}\n\n{{body}}\n" },
  slides: { id: "slides", title: "Slides", body: "{{title}}\n- {{body}}\n" },
  code: { id: "code", title: "Script", body: "export const title = {{jsonTitle}};\nexport function run() {\n  return title;\n}\n" },
};

export function fromTemplate(id, vars = {}) {
  const template = TEMPLATES[id] ?? TEMPLATES.note;
  const title = String(vars.title ?? "Untitled");
  const filled = template.body
    .replaceAll("{{title}}", title)
    .replaceAll("{{body}}", String(vars.body ?? ""))
    .replaceAll("{{audience}}", String(vars.audience ?? "A reader"))
    .replaceAll("{{jsonTitle}}", JSON.stringify(title));
  return { id: template.id, title, text: filled };
}

export function exportText(text, format = "md") {
  const body = String(text ?? "");
  if (format === "txt") return { format, contents: body.replace(/^#+\s/gm, "") };
  if (format === "html") {
    const escaped = escapeHtml(body);
    const html = escaped.split(/\n\n+/).map((block) => `<p>${block.replace(/\n/g, "<br>")}</p>`).join("\n");
    return { format, contents: `<!DOCTYPE html><html><body>${html}</body></html>` };
  }
  return { format: "md", contents: body };
}

export function emptySheet() {
  return { cells: {} };
}

export function setCell(sheet, addr, raw) {
  const key = String(addr ?? "").toUpperCase();
  if (!/^[A-Z]+[1-9][0-9]*$/.test(key)) throw new Error("Use a cell like A1.");
  return { cells: { ...sheet.cells, [key]: String(raw) } };
}

export function evalSheet(sheet) {
  const cache = new Map();
  const stack = new Set();
  const value = (addr) => {
    const key = String(addr).toUpperCase();
    if (cache.has(key)) return cache.get(key);
    if (stack.has(key)) throw new Error(`Circular reference at ${key}.`);
    stack.add(key);
    const raw = sheet.cells[key];
    let next = 0;
    if (raw == null || raw === "") next = 0;
    else if (String(raw).startsWith("=")) next = formula(String(raw).slice(1));
    else if (String(raw).trim() !== "" && !Number.isNaN(Number(raw))) next = Number(raw);
    else next = raw;
    cache.set(key, next);
    stack.delete(key);
    return next;
  };
  const formula = (body) => {
    const sum = body.match(/^SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)$/i);
    if (sum) {
      if (sum[1].toUpperCase() !== sum[3].toUpperCase()) throw new Error("SUM supports one column.");
      let total = 0;
      for (let row = Number(sum[2]); row <= Number(sum[4]); row += 1) total += Number(value(`${sum[1]}${row}`)) || 0;
      return total;
    }
    const binary = body.match(/^([A-Z]+\d+)\s*([+\-*/])\s*([A-Z]+\d+)$/i);
    if (binary) {
      const left = Number(value(binary[1]));
      const right = Number(value(binary[3]));
      if (binary[2] === "+") return left + right;
      if (binary[2] === "-") return left - right;
      if (binary[2] === "*") return left * right;
      if (right === 0) throw new Error("Divide by zero.");
      return left / right;
    }
    if (/^[A-Z]+\d+$/i.test(body)) return value(body);
    if (!Number.isNaN(Number(body))) return Number(body);
    throw new Error("Unsupported formula.");
  };
  const out = {};
  for (const key of Object.keys(sheet.cells)) out[key] = value(key);
  return out;
}

export function sheetToCsv(sheet) {
  const values = evalSheet(sheet);
  const keys = Object.keys(values);
  return ["cell,value", ...keys.map((key) => `${key},${csv(values[key])}`)].join("\n");
}

export function organizeFiles(files) {
  const groups = {};
  for (const file of files ?? []) {
    const ext = String(file.path ?? "").split(".").pop()?.toLowerCase() || "other";
    groups[ext] = [...(groups[ext] ?? []), file];
  }
  return groups;
}

export function rememberProject(project, event) {
  const history = [{ ...event, at: event.at ?? Date.now() }, ...(project.history ?? [])].slice(0, 40);
  return { ...project, history };
}

export function organizeTranscript(text) {
  const lines = String(text ?? "").split(/\n/).map((line) => line.trim()).filter(Boolean);
  const turns = lines.map((line) => {
    const match = line.match(/^([^:]{1,40}):\s+(.+)$/);
    return match ? { speaker: match[1], text: match[2] } : { speaker: null, text: line };
  });
  const words = turns.reduce((sum, turn) => sum + turn.text.split(/\s+/).filter(Boolean).length, 0);
  return {
    turns,
    words,
    preview: turns[0]?.text ?? "",
    note: "This organizes a transcript. It does not open the microphone.",
  };
}

export async function requestImage(prompt, deps = {}) {
  const text = String(prompt ?? "").trim().slice(0, 500);
  if (!text) return { ok: false, reason: "empty" };
  if (typeof deps.generateImage !== "function") {
    return {
      ok: false,
      reason: "unsupported",
      note: "No image provider is connected. This module will not invent a Grok, Gemini or Ollama image call.",
    };
  }
  const image = await deps.generateImage({ prompt: text });
  return { ok: true, via: "host", image };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>]/g, (char) => ({ "&": "&", "<": "<", ">": ">" }[char]));
}

function csv(value) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
