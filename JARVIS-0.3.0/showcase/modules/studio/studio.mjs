// @ts-nocheck
/** Documents, slides, local SVG art, a phrase dictionary and project files. */

const DICT = [
  ["hello", "hej"],
  ["thanks", "tack"],
  ["please", "snälla"],
  ["good morning", "god morgon"],
  ["the report", "rapporten"],
  ["price", "pris"],
  ["customer", "kund"],
  ["stock", "lager"],
  ["move", "drag"],
  ["checkmate", "schackmatt"],
  ["light", "ljus"],
  ["pause", "paus"],
];

export function documentFromBrief(brief) {
  const title = String(brief.title ?? "Untitled").slice(0, 80);
  const points = (brief.points ?? []).map((point) => `- ${point}`);
  return [`# ${title}`, "", brief.summary ?? "", "", "## Points", ...points, "", "## Next", brief.next ?? "Review before sending."].join("\n");
}

export function slidesFromOutline(outline) {
  const lines = String(outline ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
  const slides = [];
  let current = null;
  for (const line of lines) {
    if (!line.startsWith("- ") && !line.startsWith("* ")) {
      if (current) slides.push(current);
      current = { title: line.replace(/^#+\s/, ""), bullets: [] };
    } else if (current) current.bullets.push(line.replace(/^[-*]\s/, ""));
    else slides.push({ title: line, bullets: [] });
  }
  if (current) slides.push(current);
  return slides;
}

export function svgPoster({ title, subtitle, accent = "#c6a15b" }) {
  const safe = (value) => String(value ?? "").replace(/[<>&]/g, "");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#101614"/>
  <circle cx="980" cy="120" r="160" fill="${accent}" fill-opacity="0.18"/>
  <text x="80" y="280" fill="#efe7d6" font-family="Georgia, serif" font-size="72">${safe(title)}</text>
  <text x="80" y="360" fill="#b3a894" font-family="sans-serif" font-size="32">${safe(subtitle)}</text>
</svg>`;
}

export function translate(text, to = "sv") {
  let out = String(text ?? "");
  const pairs = to === "en" ? DICT.map(([en, sv]) => [sv, en]) : DICT;
  const used = [];
  for (const [from, into] of pairs.sort((a, b) => b[0].length - a[0].length)) {
    const pattern = new RegExp(`\\b${from}\\b`, "gi");
    if (pattern.test(out)) {
      used.push(from);
      out = out.replace(pattern, into);
    }
  }
  return { text: out, covered: used, note: used.length ? "Dictionary only. A brain can finish the rest." : "No dictionary hits." };
}

export function scaffold({ name, kind = "note" }) {
  const id = String(name ?? "project").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
  if (kind === "code") {
    return { id, files: [{ path: `${id}/index.mjs`, contents: `export const name = ${JSON.stringify(name)};\nexport function run() {\n  return name;\n}\n` }] };
  }
  return { id, files: [{ path: `${id}/README.md`, contents: `# ${name}\n\n` }] };
}

export function addTask(project, title) {
  const tasks = project.tasks ?? [];
  return { ...project, tasks: [...tasks, { id: tasks.length + 1, title: String(title).slice(0, 140), done: false }] };
}

export function toggleTask(project, id) {
  return { ...project, tasks: (project.tasks ?? []).map((task) => task.id === id ? { ...task, done: !task.done } : task) };
}

export function exportProject(project) {
  return JSON.stringify(project, null, 2);
}

export function importProject(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== "object" || !data.id) throw new Error("A project needs an id.");
  return { tasks: [], files: [], ...data };
}
