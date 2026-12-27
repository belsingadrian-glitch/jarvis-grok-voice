// @ts-nocheck
/** Real office containers and a small PDF. A renamed text file does not pass. */

import { fnv, xmlEscape } from "../shared/text.mjs";

const CRC = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function zipStore(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const data = typeof file.data === "string" ? new TextEncoder().encode(file.data) : file.data;
    const crc = crc32(data);
    const local = bytes([
      ...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
      ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0),
    ]);
    parts.push(local, name, data);
    central.push(bytes([
      ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
      ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0), ...u32(0), ...u32(offset),
    ]), name);
    offset += local.length + name.length + data.length;
  }
  const centralStart = offset;
  const centralBytes = concat(central);
  const end = bytes([
    ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length),
    ...u32(centralBytes.length), ...u32(centralStart), ...u16(0),
  ]);
  return concat([...parts, centralBytes, end]);
}

export function listZip(input) {
  const data = input instanceof Uint8Array ? input : Uint8Array.from(input);
  const names = [];
  let i = 0;
  while (i + 30 <= data.length) {
    const sig = data[i] | (data[i + 1] << 8) | (data[i + 2] << 16) | (data[i + 3] << 24);
    if (sig !== 0x04034b50) break;
    const nameLen = data[i + 26] | (data[i + 27] << 8);
    const extra = data[i + 28] | (data[i + 29] << 8);
    const size = data[i + 18] | (data[i + 19] << 8) | (data[i + 20] << 16) | (data[i + 21] << 24);
    names.push(new TextDecoder().decode(data.slice(i + 30, i + 30 + nameLen)));
    i += 30 + nameLen + extra + size;
  }
  return names;
}

export function packOffice(kind, doc) {
  const title = String(doc.title ?? "Untitled");
  const body = String(doc.body ?? "");
  if (kind === "md") return { format: "md", bytes: text(body), names: [] };
  if (kind === "html") {
    const html = `<!DOCTYPE html><html><head><title>${xmlEscape(title)}</title></head><body><h1>${xmlEscape(title)}</h1><p>${xmlEscape(body)}</p></body></html>`;
    return { format: "html", bytes: text(html), names: [] };
  }
  if (kind === "svg") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#101614"/><text x="32" y="72" fill="#efe7d6">${xmlEscape(title)}</text></svg>`;
    return { format: "svg", bytes: text(svg), names: [] };
  }
  if (kind === "pdf") return { format: "pdf", bytes: text(simplePdf(title, body)), names: [] };
  if (kind === "docx") return zipped("docx", docxFiles(title, body));
  if (kind === "pptx") return zipped("pptx", pptxFiles(title, body));
  if (kind === "xlsx") return zipped("xlsx", xlsxFiles(doc.rows ?? [[title], [body]]));
  throw new Error("Use md, html, svg, pdf, docx, pptx or xlsx.");
}

export function validatePack(packed) {
  if (packed.format === "pdf") return { ok: starts(packed.bytes, "%PDF-"), names: [] };
  if (packed.format === "html") return { ok: includes(packed.bytes, "<html"), names: [] };
  if (packed.format === "svg") return { ok: includes(packed.bytes, "<svg"), names: [] };
  if (packed.format === "md") return { ok: packed.bytes.length > 0, names: [] };
  const names = listZip(packed.bytes);
  const need = packed.format === "docx"
    ? ["[Content_Types].xml", "word/document.xml"]
    : packed.format === "pptx"
      ? ["[Content_Types].xml", "ppt/slides/slide1.xml"]
      : ["[Content_Types].xml", "xl/worksheets/sheet1.xml"];
  return { ok: names.includes(need[0]) && names.includes(need[1]) && packed.bytes[0] === 0x50 && packed.bytes[1] === 0x4b, names };
}

export function emptyDocument(title = "Untitled") {
  return { version: 1, title, body: "", versions: [], autosave: null };
}

export function rememberVersion(doc, packed, now = Date.now()) {
  const hash = fnv(packed.bytes);
  const version = { id: (doc.versions?.length ?? 0) + 1, hash, bytes: packed.bytes.length, format: packed.format, at: now };
  return { ...doc, versions: [version, ...(doc.versions ?? [])].slice(0, 20), autosave: { hash, format: packed.format, at: now } };
}

export function reopenCheck(doc, packed) {
  const structure = validatePack(packed);
  const hash = fnv(packed.bytes);
  return { ok: structure.ok, known: doc.autosave?.hash === hash, hash, names: structure.names };
}

export function timestampTranscript(text, { startMs = 0, perLine = 2000 } = {}) {
  const lines = String(text ?? "").split(/\n/).map((line) => line.trim()).filter(Boolean);
  return {
    audio: false,
    note: "Transcript only. No audio file was opened.",
    cues: lines.map((line, index) => ({ startMs: startMs + index * perLine, endMs: startMs + (index + 1) * perLine, text: line })),
  };
}

export function translateSentence(text, to, provider) {
  const sentence = String(text ?? "").trim();
  if (!provider?.translate) {
    return { ok: false, reason: "offline", cloud: false, note: "A word list is not a translation of a full sentence." };
  }
  return { ok: true, cloud: true, processing: "cloud", text: provider.translate(sentence, to) };
}

function zipped(format, files) {
  return { format, bytes: zipStore(files), names: files.map((file) => file.name) };
}

function docxFiles(title, body) {
  return [
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
    { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: "word/document.xml", data: `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${xmlEscape(title)}</w:t></w:r></w:p><w:p><w:r><w:t>${xmlEscape(body)}</w:t></w:r></w:p></w:body></w:document>` },
  ];
}

function pptxFiles(title, body) {
  return [
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/></Types>` },
    { name: "ppt/slides/slide1.xml", data: `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${xmlEscape(title)} ${xmlEscape(body)}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>` },
  ];
}

function xlsxFiles(rows) {
  const sheet = rows.map((row, index) => `<row r="${index + 1}">${row.map((cell, cellIndex) => `<c r="${String.fromCharCode(65 + cellIndex)}${index + 1}" t="inlineStr"><is><t>${xmlEscape(cell)}</t></is></c>`).join("")}</row>`).join("");
  return [
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>` },
    { name: "xl/worksheets/sheet1.xml", data: `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheet}</sheetData></worksheet>` },
  ];
}

function simplePdf(title, body) {
  const line = `${title} ${body}`.replace(/[()\\]/g, " ");
  const stream = `BT /F1 18 Tf 48 720 Td (${line}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj\n",
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n`,
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let pdf = "%PDF-1.4\n";
  const xref = [0];
  for (const object of objects) {
    xref.push(pdf.length);
    pdf += object;
  }
  const start = pdf.length;
  pdf += `xref\n0 ${xref.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (const offset of xref.slice(1)) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer << /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return pdf;
}

function crc32(data) {
  let c = 0xffffffff;
  for (const byte of data) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function u16(n) { return [n & 255, (n >>> 8) & 255]; }
function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
function bytes(list) { return Uint8Array.from(list); }
function text(value) { return new TextEncoder().encode(value); }
function starts(data, prefix) { return new TextDecoder().decode(data.slice(0, prefix.length)) === prefix; }
function includes(data, needle) { return new TextDecoder().decode(data).includes(needle); }

function concat(parts) {
  const list = parts.flatMap((part) => part instanceof Uint8Array ? [part] : [part]);
  const size = list.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of list) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
