// SPDX-License-Identifier: Apache-2.0

export interface BlankStyleMetric {
  readonly sizePt: number;
  readonly beforePt: number;
  readonly afterPt: number;
  readonly bold: boolean;
  readonly italic: boolean;
}

export type BlankStyleId = "Normal" | "Title" | "Subtitle" | "Heading1" | "Heading2" | "Heading3";

export type TemplateParagraph = readonly [string | null, string?];

export interface DocumentTemplate {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly description: string;
  readonly body: readonly TemplateParagraph[];
}

export interface TemplateThumbnailBlock extends BlankStyleMetric {
  readonly style: string;
  readonly text: string;
}

export interface TemplateThumbnail {
  readonly widthPt: number;
  readonly heightPt: number;
  readonly marginPt: number;
  readonly blocks: readonly TemplateThumbnailBlock[];
}

export type ZipPart = readonly [string, string];

export const UNTITLED_DOCUMENT_NAME = "Untitled document.docx";

const BLANK_DOCX_XMLNS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

export const BLANK_PAGE = Object.freeze({ widthPt: 612, heightPt: 792, marginPt: 72 });

export const BLANK_STYLE_METRICS: Readonly<Record<BlankStyleId, BlankStyleMetric>> = Object.freeze({
  Normal: Object.freeze({ sizePt: 11, beforePt: 0, afterPt: 8, bold: false, italic: false }),
  Title: Object.freeze({ sizePt: 28, beforePt: 0, afterPt: 4, bold: false, italic: false }),
  Subtitle: Object.freeze({ sizePt: 14, beforePt: 0, afterPt: 8, bold: false, italic: true }),
  Heading1: Object.freeze({ sizePt: 16, beforePt: 18, afterPt: 4, bold: true, italic: false }),
  Heading2: Object.freeze({ sizePt: 13, beforePt: 16, afterPt: 4, bold: true, italic: false }),
  Heading3: Object.freeze({ sizePt: 12, beforePt: 14, afterPt: 4, bold: true, italic: false }),
});

const halfPoints = (pt: number): number => Math.round(pt * 2);
const twips = (pt: number): number => Math.round(pt * 20);
const runSize = (pt: number): string => `<w:sz w:val="${halfPoints(pt)}"/><w:szCs w:val="${halfPoints(pt)}"/>`;

function blankHeadingStyle(id: BlankStyleId, name: string, level: number): string {
  const metrics = BLANK_STYLE_METRICS[id];
  return (
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/>` +
    `<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>` +
    `<w:pPr><w:keepNext/><w:keepLines/>` +
    `<w:spacing w:before="${twips(metrics.beforePt)}" w:after="${twips(metrics.afterPt)}"/>` +
    `<w:outlineLvl w:val="${level}"/></w:pPr>` +
    `<w:rPr><w:b/>${runSize(metrics.sizePt)}</w:rPr></w:style>`
  );
}

export const BLANK_DOCX_PARTS: ZipPart[] = [
  [
    "[Content_Types].xml",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      "</Types>",
  ],
  [
    "_rels/.rels",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>",
  ],
  [
    "word/_rels/document.xml.rels",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      "</Relationships>",
  ],
  [
    "word/document.xml",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<w:document ${BLANK_DOCX_XMLNS}><w:body><w:p/>` +
      `<w:sectPr><w:pgSz w:w="${twips(BLANK_PAGE.widthPt)}" w:h="${twips(BLANK_PAGE.heightPt)}"/>` +
      `<w:pgMar w:top="${twips(BLANK_PAGE.marginPt)}" w:right="${twips(BLANK_PAGE.marginPt)}" ` +
      `w:bottom="${twips(BLANK_PAGE.marginPt)}" w:left="${twips(BLANK_PAGE.marginPt)}" ` +
      'w:header="720" w:footer="720" w:gutter="0"/>' +
      '<w:cols w:space="720"/></w:sectPr></w:body></w:document>',
  ],
  [
    "word/styles.xml",
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<w:styles ${BLANK_DOCX_XMLNS}>` +
      `<w:docDefaults><w:rPrDefault><w:rPr>${runSize(BLANK_STYLE_METRICS.Normal.sizePt)}` +
      "</w:rPr></w:rPrDefault>" +
      `<w:pPrDefault><w:pPr><w:spacing w:after="${twips(BLANK_STYLE_METRICS.Normal.afterPt)}" ` +
      'w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
      `<w:pPr><w:spacing w:after="${twips(BLANK_STYLE_METRICS.Title.afterPt)}"/><w:contextualSpacing/></w:pPr>` +
      `<w:rPr>${runSize(BLANK_STYLE_METRICS.Title.sizePt)}</w:rPr></w:style>` +
      '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
      `<w:pPr><w:spacing w:after="${twips(BLANK_STYLE_METRICS.Subtitle.afterPt)}"/></w:pPr>` +
      `<w:rPr><w:i/>${runSize(BLANK_STYLE_METRICS.Subtitle.sizePt)}</w:rPr></w:style>` +
      blankHeadingStyle("Heading1", "heading 1", 0) +
      blankHeadingStyle("Heading2", "heading 2", 1) +
      blankHeadingStyle("Heading3", "heading 3", 2) +
      "</w:styles>",
  ],
];

const CRC: { table: Uint32Array | null } = { table: null };
function crc32(bytes: Uint8Array): number {
  if (!CRC.table) {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    CRC.table = table;
  }
  const crcTable = CRC.table;
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function zipStore(parts: Iterable<ZipPart>): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: { nameBytes: Uint8Array; crc: number; size: number; offset: number }[] = [];
  let offset = 0;
  const u16 = (v: number): number[] => [v & 0xff, (v >>> 8) & 0xff];
  const u32 = (v: number): number[] => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];

  for (const [name, text] of parts) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(text);
    const crc = crc32(data);
    const header = [
      ...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0),
      ...u32(crc), ...u32(data.length), ...u32(data.length),
      ...u16(nameBytes.length), ...u16(0),
    ];
    chunks.push(Uint8Array.from(header), nameBytes, data);
    central.push({ nameBytes, crc, size: data.length, offset });
    offset += header.length + nameBytes.length + data.length;
  }

  const directoryStart = offset;
  for (const entry of central) {
    const record = [
      ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0),
      ...u32(entry.crc), ...u32(entry.size), ...u32(entry.size),
      ...u16(entry.nameBytes.length), ...u16(0), ...u16(0),
      ...u16(0), ...u16(0), ...u32(0),
      ...u32(entry.offset),
    ];
    chunks.push(Uint8Array.from(record), entry.nameBytes);
    offset += record.length + entry.nameBytes.length;
  }
  chunks.push(
    Uint8Array.from([
      ...u32(0x06054b50), ...u16(0), ...u16(0),
      ...u16(central.length), ...u16(central.length),
      ...u32(offset - directoryStart), ...u32(directoryStart), ...u16(0),
    ]),
  );

  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

function xmlText(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function templateParagraph([style, text]: TemplateParagraph): string {
  const properties = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : "";
  const run = text ? `<w:r><w:t xml:space="preserve">${xmlText(text)}</w:t></w:r>` : "";
  return `<w:p>${properties}${run}</w:p>`;
}

export const DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = Object.freeze<readonly DocumentTemplate[]>([
  Object.freeze<DocumentTemplate>({
    id: "blank",
    label: "Blank document",
    icon: "draft",
    description: "An empty page.",
    body: [[null, ""]],
  }),
  Object.freeze<DocumentTemplate>({
    id: "letter",
    label: "Letter",
    icon: "mail",
    description: "Sender, date, salutation and sign-off.",
    body: [
      [null, "Your name"],
      [null, "Street address"],
      [null, "City, postcode"],
      [null, ""],
      [null, "1 January 2026"],
      [null, ""],
      [null, "Dear …,"],
      [null, ""],
      [null, "Write your letter here."],
      [null, ""],
      [null, "Yours sincerely,"],
      [null, ""],
      [null, "Your name"],
    ],
  }),
  Object.freeze<DocumentTemplate>({
    id: "report",
    label: "Report",
    icon: "lab_profile",
    description: "Title, summary and numbered sections.",
    body: [
      ["Title", "Report title"],
      ["Subtitle", "Subtitle or author"],
      ["Heading1", "Summary"],
      [null, "One paragraph on what this report concludes."],
      ["Heading1", "Background"],
      [null, "What prompted it."],
      ["Heading1", "Findings"],
      ["Heading2", "First finding"],
      [null, "Evidence."],
      ["Heading1", "Recommendation"],
      [null, "What should happen next."],
    ],
  }),
  Object.freeze<DocumentTemplate>({
    id: "notes",
    label: "Meeting notes",
    icon: "event_note",
    description: "Attendees, discussion and actions.",
    body: [
      ["Title", "Meeting notes"],
      ["Subtitle", "Date · attendees"],
      ["Heading1", "Agenda"],
      [null, "What the meeting is for."],
      ["Heading1", "Discussion"],
      [null, "What was said."],
      ["Heading1", "Actions"],
      [null, "Who does what, by when."],
    ],
  }),
]);

export function templateThumbnail(id: string): TemplateThumbnail {
  const template =
    DOCUMENT_TEMPLATES.find((candidate) => candidate.id === id) ?? DOCUMENT_TEMPLATES[0];
  const blocks = template.body.map(([style, text]) => {
    const metrics = BLANK_STYLE_METRICS[style as BlankStyleId] ?? BLANK_STYLE_METRICS.Normal;
    return Object.freeze({ style: style ?? "Normal", text: text ?? "", ...metrics });
  });
  return Object.freeze({ ...BLANK_PAGE, blocks: Object.freeze(blocks) });
}

export function templateBytes(id: string): Uint8Array {
  const template =
    DOCUMENT_TEMPLATES.find((candidate) => candidate.id === id) ?? DOCUMENT_TEMPLATES[0];
  const body = template.body.map(templateParagraph).join("");
  const parts = BLANK_DOCX_PARTS.map(([name, text]): ZipPart =>
    name === "word/document.xml" ? [name, text.replace("<w:body><w:p/>", `<w:body>${body}`)] : [name, text],
  );
  return zipStore(parts);
}

export function templateName(id: string): string {
  const template = DOCUMENT_TEMPLATES.find((candidate) => candidate.id === id);
  return template && template.id !== "blank"
    ? `${template.label}.docx`
    : UNTITLED_DOCUMENT_NAME;
}
