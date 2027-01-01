// SPDX-License-Identifier: Apache-2.0

export type ClipboardRun = {
  text?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  underlineStyle?: string;
  underlineColor?: string;
  strike?: boolean;
  sizeHalfPoints?: number;
  color?: string;
  highlight?: string;
  vertAlign?: string;
  font?: string;
  href?: string;
  paragraphBreak?: boolean;
};

type RunFormat = Omit<ClipboardRun, "text" | "paragraphBreak">;

export type ClipboardOutlineEntry = {
  heading?: number;
  list?: { ordered: boolean; level: number };
  cell?: { table: string; row: number; col: number };
};

export type StructuredParagraph = {
  kind: "paragraph";
  runs: ClipboardRun[];
  list?: { ordered: boolean; level: number };
  heading?: number;
};

export type StructuredCell = { blocks: StructuredBlock[] };

export type StructuredTable = {
  kind: "table";
  rows: StructuredCell[][];
};

export type StructuredBlock = StructuredParagraph | StructuredTable;

export type ExternalFragment = { blocks: StructuredBlock[] };

const MARKER_PREFIX = "misty-docs-clipboard-runs:";

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function styleAttr(run: ClipboardRun): string {
  const decls: string[] = [];
  if (run.color) decls.push(`color:${run.color}`);
  if (run.sizeHalfPoints) decls.push(`font-size:${run.sizeHalfPoints / 2}pt`);
  if (run.font) decls.push(`font-family:${run.font.replaceAll('"', "'")}`);
  if (run.highlight && run.highlight !== "none") {
    decls.push(`background-color:${run.highlight}`);
  }
  if (run.underline && (run.underlineStyle || run.underlineColor)) {
    decls.push("text-decoration-line:underline");
    const cssStyle = ({
      single: "solid",
      double: "double",
      thick: "solid",
      dotted: "dotted",
      dashed: "dashed",
      dotDash: "dashed",
      wavy: "wavy",
      words: "solid",
    } as Record<string, string>)[run.underlineStyle || "single"];
    decls.push(`text-decoration-style:${cssStyle || "solid"}`);
    if (run.underlineStyle === "thick") decls.push("text-decoration-thickness:3px");
    if (run.underlineColor) decls.push(`text-decoration-color:${run.underlineColor}`);
  }
  return decls.length ? ` style="${decls.join(";")}"` : "";
}

export function runsToHtml(runs: ClipboardRun[], outline: ClipboardOutlineEntry[] | null = null): string {
  const paragraphs: ClipboardRun[][] = [[]];
  for (const run of runs) {
    if (run.paragraphBreak) {
      paragraphs.push([]);
    } else {
      (paragraphs.at(-1) as ClipboardRun[]).push(run);
    }
  }
  const bodies = paragraphs.map((runsInParagraph) => runsInParagraph.map(runToHtml).join("") || "<br>");
  if (!Array.isArray(outline) || outline.length !== bodies.length) {
    return bodies.map((body) => `<p>${body}</p>`).join("");
  }
  return structuredHtml(bodies, outline);
}

const MAX_LIST_LEVEL = 8;

function structuredHtml(bodies: string[], outline: ClipboardOutlineEntry[]): string {
  let html = "";
  const lists: string[] = [];
  const closeListsTo = (depth: number) => {
    while (lists.length > depth) html += `</li></${lists.pop()}>`;
  };
  for (let i = 0; i < bodies.length; i++) {
    const entry: ClipboardOutlineEntry = outline[i] ?? {};
    if (entry.cell) {
      closeListsTo(0);
      const table = entry.cell.table;
      const rows = new Map<number, Map<number, string[]>>();
      let j = i;
      for (; j < bodies.length && outline[j]?.cell?.table === table; j++) {
        const { row, col } = outline[j].cell as NonNullable<ClipboardOutlineEntry["cell"]>;
        if (!rows.has(row)) rows.set(row, new Map());
        const cells = rows.get(row) as Map<number, string[]>;
        if (!cells.has(col)) cells.set(col, []);
        (cells.get(col) as string[]).push(blockHtml(bodies[j], outline[j]));
      }
      html += "<table><tbody>";
      for (const cells of rows.values()) {
        html += "<tr>";
        for (const content of cells.values()) html += `<td>${content.join("")}</td>`;
        html += "</tr>";
      }
      html += "</tbody></table>";
      i = j - 1;
      continue;
    }
    if (entry.list) {
      const tag = entry.list.ordered ? "ol" : "ul";
      const depth = Math.min(MAX_LIST_LEVEL, Math.max(0, Number(entry.list.level) || 0)) + 1;
      closeListsTo(depth);
      if (lists.length === depth && lists[depth - 1] !== tag) closeListsTo(depth - 1);
      if (lists.length === depth) html += "</li>";
      while (lists.length < depth) {
        lists.push(lists.length === depth - 1 ? tag : "ul");
        html += `<${lists.at(-1)}>`;
        if (lists.length < depth) html += "<li>";
      }
      html += `<li>${bodies[i]}`;
      continue;
    }
    closeListsTo(0);
    html += blockHtml(bodies[i], entry);
  }
  closeListsTo(0);
  return html;
}

function blockHtml(body: string, entry: ClipboardOutlineEntry | undefined): string {
  const level = Number(entry?.heading);
  if (level >= 1) {
    const tag = `h${Math.min(6, Math.floor(level))}`;
    return `<${tag}>${body}</${tag}>`;
  }
  return `<p>${body}</p>`;
}

function runToHtml(run: ClipboardRun): string {
  let html = escapeHtml(run.text as string).replaceAll("\n", "<br>");
  if (run.bold) html = `<b>${html}</b>`;
  if (run.italic) html = `<i>${html}</i>`;
  if (run.underline && !run.underlineStyle && !run.underlineColor) html = `<u>${html}</u>`;
  if (run.strike) html = `<s>${html}</s>`;
  if (run.vertAlign === "super") html = `<sup>${html}</sup>`;
  if (run.vertAlign === "sub") html = `<sub>${html}</sub>`;
  const style = styleAttr(run);
  if (style) html = `<span${style}>${html}</span>`;
  if (run.href) html = `<a href="${escapeHtml(run.href)}">${html}</a>`;
  return html;
}

const BLOCK_TAGS = new Set(["P", "DIV", "LI", "H1", "H2", "H3", "H4", "H5", "H6"]);
const SKIP_TAGS = new Set(["SCRIPT", "STYLE"]);

const SAFE_LINK_SCHEMES = new Set(["http:", "https:", "mailto:"]);

function safeLinkTarget(href: string | null): string | null {
  if (!href) return null;
  // eslint-disable-next-line no-control-regex
  const cleaned = href.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return null;
  const colon = cleaned.indexOf(":");
  const slash = cleaned.indexOf("/");
  const hasScheme = colon > 0 && (slash === -1 || colon < slash);
  if (!hasScheme) return cleaned;
  const scheme = cleaned.slice(0, colon + 1).toLowerCase();
  return SAFE_LINK_SCHEMES.has(scheme) ? cleaned : null;
}

export function htmlToRuns(root: Node): ClipboardRun[] {
  const runs: ClipboardRun[] = [];
  let sawContent = false;
  let pendingBreak = false;

  function pushText(text: string | null, format: RunFormat) {
    if (!text) return;
    if (pendingBreak) {
      runs.push({ paragraphBreak: true });
      pendingBreak = false;
    }
    sawContent = true;
    runs.push({ text, ...format });
  }

  function walk(node: Node, format: RunFormat) {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        pushText(child.textContent, format);
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const element = child as Element;
      const tag = element.tagName;
      if (SKIP_TAGS.has(tag)) continue;
      if (tag === "BR") {
        pushText("\n", format);
        continue;
      }
      if (BLOCK_TAGS.has(tag) && sawContent) {
        pendingBreak = true;
      }
      const next: RunFormat = { ...format };
      if (tag === "B" || tag === "STRONG") next.bold = true;
      if (tag === "I" || tag === "EM") next.italic = true;
      if (tag === "U") next.underline = true;
      if (tag === "S" || tag === "STRIKE" || tag === "DEL") next.strike = true;
      if (tag === "SUP") next.vertAlign = "super";
      if (tag === "SUB") next.vertAlign = "sub";
      if (tag === "A") {
        const href = safeLinkTarget(element.getAttribute("href"));
        if (href) next.href = href;
      }
      applyInlineStyle(next, element.getAttribute("style"));
      walk(element, next);
    }
  }

  walk(root, {});
  return runs;
}

const LIST_TAGS = new Set(["UL", "OL"]);

const HEADING_TAGS = new Map<string, number>([["H1", 1], ["H2", 2], ["H3", 3], ["H4", 4], ["H5", 5], ["H6", 6]]);

const STRUCTURE_SELECTOR = "table, ul, ol, h1, h2, h3, h4, h5, h6";

export function htmlToStructured(root: Node): ExternalFragment | null {
  const blocks: StructuredBlock[] = [];
  collectStructuredBlocks(root, blocks);
  const hasStructure = blocks.some(
    (b) => b.kind === "table" || (b.kind === "paragraph" && (b.list || b.heading)),
  );
  if (!hasStructure) return null;
  const kept = blocks.filter(
    (b) => b.kind === "table" || b.list || (b.runs && b.runs.length),
  );
  if (!kept.length) return null;
  return { blocks: kept };
}

function collectStructuredBlocks(root: Node, out: StructuredBlock[]) {
  for (const node of root.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent as string).trim()) {
        for (const b of runsToParagraphBlocks([{ text: node.textContent as string }])) {
          out.push(b);
        }
      }
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const element = node as Element;
    const tag = element.tagName;
    if (SKIP_TAGS.has(tag)) continue;
    if (tag === "TABLE") {
      out.push(parseStructuredTable(element));
      continue;
    }
    if (LIST_TAGS.has(tag)) {
      collectListItems(element, tag === "OL", 0, out);
      continue;
    }
    if (HEADING_TAGS.has(tag)) {
      const runs = htmlToRuns(element).filter((run) => !run.paragraphBreak && run.text);
      if (runs.length) out.push({ kind: "paragraph", runs, heading: HEADING_TAGS.get(tag) });
      continue;
    }
    if (element.querySelector && element.querySelector(STRUCTURE_SELECTOR)) {
      collectStructuredBlocks(element, out);
      continue;
    }
    for (const b of runsToParagraphBlocks(htmlToRuns(element))) out.push(b);
  }
}

function runsToParagraphBlocks(runs: ClipboardRun[]): StructuredParagraph[] {
  const blocks: StructuredParagraph[] = [];
  let current: ClipboardRun[] = [];
  for (const run of runs) {
    if (run.paragraphBreak) {
      blocks.push({ kind: "paragraph", runs: current });
      current = [];
    } else if (run.text) {
      current.push(run);
    }
  }
  blocks.push({ kind: "paragraph", runs: current });
  return blocks.filter((b) => b.runs.length);
}

function parseStructuredTable(tableEl: Element): StructuredTable {
  const rows: StructuredCell[][] = [];
  const trs = [...tableEl.querySelectorAll("tr")].filter(
    (tr) => tr.closest("table") === tableEl,
  );
  for (const tr of trs) {
    const cells: StructuredCell[] = [];
    for (const cellEl of tr.children) {
      if (cellEl.tagName !== "TD" && cellEl.tagName !== "TH") continue;
      let cellBlocks: StructuredBlock[] = [];
      if (cellEl.querySelector && cellEl.querySelector(STRUCTURE_SELECTOR)) {
        collectStructuredBlocks(cellEl, cellBlocks);
      } else {
        cellBlocks = runsToParagraphBlocks(htmlToRuns(cellEl));
      }
      cells.push({ blocks: cellBlocks });
    }
    if (cells.length) rows.push(cells);
  }
  return { kind: "table", rows };
}

function collectListItems(listEl: Element, ordered: boolean, level: number, out: StructuredBlock[]) {
  for (const li of listEl.children) {
    if (li.tagName !== "LI") continue;
    const clone = li.cloneNode(true) as Element;
    clone.querySelectorAll("ul, ol").forEach((n) => n.remove());
    const runs = htmlToRuns(clone).filter((run) => !run.paragraphBreak && run.text);
    out.push({ kind: "paragraph", runs, list: { ordered, level } });
    for (const nested of li.children) {
      if (LIST_TAGS.has(nested.tagName)) {
        collectListItems(nested, nested.tagName === "OL", level + 1, out);
      }
    }
  }
}

const MIN_SIZE_HALF_POINTS = 2;
const MAX_SIZE_HALF_POINTS = 3276;

function applyInlineStyle(format: RunFormat, style: string | null) {
  if (!style) return;
  const decls = parseDeclarations(style);

  const weight = decls["font-weight"];
  if (weight) {
    format.bold = weight === "bold" || weight === "bolder" || Number(weight) >= 600;
  }
  const fontStyle = decls["font-style"];
  if (fontStyle) {
    format.italic = fontStyle.startsWith("italic") || fontStyle.startsWith("oblique");
  }
  const decoration = decls["text-decoration-line"] || decls["text-decoration"];
  if (decoration) {
    if (/\bunderline\b/.test(decoration)) {
      format.underline = true;
      const cssStyle = decls["text-decoration-style"] || decoration;
      if (/\bdouble\b/.test(cssStyle)) format.underlineStyle = "double";
      else if (/\bdotted\b/.test(cssStyle)) format.underlineStyle = "dotted";
      else if (/\bdashed\b/.test(cssStyle)) format.underlineStyle = "dashed";
      else if (/\bwavy\b/.test(cssStyle)) format.underlineStyle = "wavy";
      else if (decls["text-decoration-thickness"] && decls["text-decoration-thickness"] !== "auto") {
        format.underlineStyle = "thick";
      }
      const underlineColor = parseCssColor(decls["text-decoration-color"]);
      if (underlineColor) format.underlineColor = underlineColor;
    }
    if (/\bline-through\b/.test(decoration)) format.strike = true;
  }
  const vAlign = decls["vertical-align"];
  if (vAlign === "super") format.vertAlign = "super";
  if (vAlign === "sub") format.vertAlign = "sub";

  const size = parseFontSize(decls["font-size"]);
  if (size !== undefined) format.sizeHalfPoints = size;

  const family = parseFontFamily(style);
  if (family) format.font = family;

  const color = parseCssColor(decls.color);
  if (color) format.color = color;
  const highlight = nearestHighlightName(parseCssColor(decls["background-color"]));
  if (highlight) format.highlight = highlight;
}

const HIGHLIGHT_PALETTE: [string, number, number, number][] = [
  ["yellow", 0xff, 0xff, 0x00],
  ["green", 0x00, 0xff, 0x00],
  ["cyan", 0x00, 0xff, 0xff],
  ["magenta", 0xff, 0x00, 0xff],
  ["red", 0xff, 0x00, 0x00],
  ["blue", 0x00, 0x00, 0xff],
];

function nearestHighlightName(hex: string | undefined): string | null {
  if (!hex) return null;
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(hex);
  if (!m) return null;
  const [r, g, b] = m.slice(1, 4).map((h) => parseInt(h, 16));
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max < 128 || max - min < 64) return null;
  let best: string | null = null;
  let bestDist = Infinity;
  for (const [name, pr, pg, pb] of HIGHLIGHT_PALETTE) {
    const dist = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = name;
    }
  }
  return best;
}

function parseDeclarations(style: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const decl of style.split(";")) {
    const idx = decl.indexOf(":");
    if (idx === -1) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const value = decl.slice(idx + 1).trim().toLowerCase();
    if (prop && value) map[prop] = value;
  }
  return map;
}

const GENERIC_FAMILIES = new Set([
  "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif",
  "ui-sans-serif", "ui-monospace", "ui-rounded", "emoji", "math", "fangsong",
  "inherit", "initial", "unset", "revert", "-apple-system", "blinkmacsystemfont",
]);

function parseFontFamily(style: string): string | undefined {
  const match = /(?:^|;)\s*font-family\s*:\s*([^;]+)/i.exec(style);
  if (!match) return undefined;
  for (const raw of match[1].split(",")) {
    const name = raw.trim().replace(/\s*!important$/i, "").replace(/^["']|["']$/g, "").trim();
    if (name && name.length <= 64 && !GENERIC_FAMILIES.has(name.toLowerCase())) return name;
  }
  return undefined;
}

function parseFontSize(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = /^([\d.]+)\s*(pt|px)$/.exec(value);
  if (!match) return undefined;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  const pt = match[2] === "px" ? num * 0.75 : num;
  const halfPoints = Math.round(pt * 2);
  if (halfPoints < MIN_SIZE_HALF_POINTS) return MIN_SIZE_HALF_POINTS;
  if (halfPoints > MAX_SIZE_HALF_POINTS) return MAX_SIZE_HALF_POINTS;
  return halfPoints;
}

function parseCssColor(value: string | undefined): string | undefined {
  if (!value || value === "transparent") return undefined;
  const hex6 = /^#([0-9a-f]{6})$/.exec(value);
  if (hex6) return `#${hex6[1]}`;
  const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
  if (hex3) return `#${hex3[1]}${hex3[1]}${hex3[2]}${hex3[2]}${hex3[3]}${hex3[3]}`;
  const rgb = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/.exec(value);
  if (!rgb) return undefined;
  const [r, g, b] = rgb.slice(1, 4).map(Number);
  if ([r, g, b].some((n) => n > 255)) return undefined;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUtf8(base64: string): string {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function embedMarker(runsJson: string): string {
  return `<!--${MARKER_PREFIX}${utf8ToBase64(runsJson)}-->`;
}

export function extractMarker(html: string): string | null {
  const pattern = new RegExp(`^\\s*<!--${MARKER_PREFIX}([A-Za-z0-9+/=]+)-->`);
  const match = pattern.exec(html);
  if (!match) return null;
  try {
    return base64ToUtf8(match[1]);
  } catch {
    return null;
  }
}
