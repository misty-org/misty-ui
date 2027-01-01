// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";

export interface ReviewAuthored {
  author?: unknown;
  initials?: unknown;
}

export interface ReviewRevisionLabelled extends ReviewAuthored {
  kind?: string;
  date?: unknown;
}

export interface ReviewCommentLabelled extends ReviewAuthored {
  resolved?: boolean;
  date?: unknown;
}

export interface ReviewCardItem {
  type: string;
  data: ReviewAuthored & {
    text?: unknown;
    parentParaId?: unknown;
    resolved?: boolean;
    kind?: string;
  };
}

export interface ReviewFormattingChange {
  property?: unknown;
  before?: unknown;
  after?: unknown;
}

export function reviewAuthorDisplay(item: ReviewAuthored | null | undefined): string {
  return (
    String(item?.author ?? "").trim() || String(item?.initials ?? "").trim() || "You"
  );
}

export function formatReviewDate(value: unknown): string {
  if (!value) return "";
  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.valueOf())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function reviewChangeTypeLabel(kind: string | null | undefined): string {
  switch (kind) {
    case "insertion": return "Insertion";
    case "deletion": return "Deletion";
    case "replacement": return "Replacement";
    case "formatting": return "Formatting change";
    case "move": return "Move";
    case "move_from": return "Move (source)";
    case "move_to": return "Move (destination)";
    case "paragraph_mark_insertion": return "Paragraph break added";
    case "paragraph_mark_deletion": return "Paragraph break deleted";
    case "paragraph_format": return "Paragraph formatting";
    default: return "Change";
  }
}

export function reviewRevisionTooltip(revision: ReviewRevisionLabelled): string {
  return [
    reviewAuthorDisplay(revision),
    reviewChangeTypeLabel(revision.kind),
    formatReviewDate(revision.date),
  ].filter(Boolean).join(" · ");
}

export function reviewCommentTooltip(comment: ReviewCommentLabelled): string {
  return [
    reviewAuthorDisplay(comment),
    comment.resolved ? "Resolved" : "Comment",
    formatReviewDate(comment.date),
  ].filter(Boolean).join(" · ");
}

export function reviewCardAriaLabel(item: ReviewCardItem): string {
  const author = reviewAuthorDisplay(item.data) || "You";
  const snippet = String(item.data.text || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const suffix = snippet ? `: ${snippet}` : "";
  if (item.type === "comment") {
    const kind = item.data.parentParaId
      ? "Reply"
      : item.data.resolved
        ? "Resolved comment"
        : "Comment";
    return `${kind} by ${author}${suffix}`;
  }
  const kind = (reviewChangeTypeLabel(item.data.kind) || "change").toLowerCase();
  return `Suggested ${kind} by ${author}${suffix}`;
}

export function reviewFormattingValue(property: string, value: unknown): string {
  if (value == null) return "inherited";
  if (property === "alignment") {
    return ({ start: "Left", end: "Right", center: "Centered", justify: "Justified" } as Record<string, string>)[String(value)] ?? String(value);
  }
  if (typeof value === "boolean") return value ? "on" : "off";
  if (["characterSpacingTwips","positionHalfPoints","kerningHalfPoints"].includes(property) && Number.isFinite(Number(value))) return `${Number(value) / (property === "characterSpacingTwips" ? 20 : 2)} pt`;
  if (property === "characterScalePercent") return `${value}%`;
  if (property === "emphasis") return t(value === "none" ? "lineNumbersMenu.none" : `fontAdvanced.${value === "under_dot" ? "underDot" : value}`);
  if (property === "ligatures") {
    if (value === "none") return t("lineNumbersMenu.none");
    return ["standard","contextual","historical","discretional"].filter(group => value === "all" || String(value).toLowerCase().includes(group)).map(group => t(`fontAdvanced.${group}`)).join(", ");
  }
  if (property === "sizeHalfPoints" && Number.isFinite(Number(value))) {
    return `${Number(value) / 2} pt`;
  }
  if (typeof value === "object") {
    const scalar = Object.values(value as object).find((candidate) =>
      ["string", "number", "boolean"].includes(typeof candidate));
    return scalar == null ? "custom" : String(scalar);
  }
  return String(value);
}

export function reviewFormattingDescription(changes: readonly (ReviewFormattingChange | null | undefined)[] | null | undefined): string {
  const labels: Record<string, string> = {
    bold: "Bold",
    italic: "Italic",
    underline: "Underline",
    strike: "Strikethrough",
    rtl: "Text direction: right-to-left",
    font: "Font",
    sizeHalfPoints: "Font size",
    color: "Text color",
    highlight: "Highlight",
    verticalAlignment: "Vertical alignment",
    style: "Style",
    alignment: "Alignment",
    numbering: "List",
    indentation: "Indent",
    spacing: "Spacing",
    keepNext: "Keep with next",
    keepLines: "Keep lines together",
    pageBreakBefore: "Page break before",
    widowControl: "Widow/orphan control",
    outlineLevel: "Outline level",
    contextualSpacing: "Contextual spacing",
    borders: "Borders",
    shading: "Shading",
    tabs: "Tab stops",
    bidi: "Right-to-left",
  };
  const characterLabels: Record<string, string> = {allCaps:'allCaps',smallCaps:'smallCaps',doubleStrike:'doubleStrike',shadow:'shadow',emboss:'emboss',imprint:'imprint',emphasis:'emphasis',border:'border',characterSpacingTwips:'spacing',characterScalePercent:'scale',positionHalfPoints:'position',kerningHalfPoints:'kerning',ligatures:'ligatures'};
  return (changes ?? []).map((change) => {
    const property = String(change?.property || "");
    const label = property === "outline" ? t("ui.outline.label") : property === "language" ? t("language.property") : characterLabels[property] ? t(`fontAdvanced.${characterLabels[property]}`) : labels[property] || property || "Formatting";
    return `${label}: ${reviewFormattingValue(property, change?.before)} → ${reviewFormattingValue(property, change?.after)}`;
  }).join("\n");
}

const REVIEW_AUTHOR_PALETTE = [
  "#1a73e8",
  "#188038",
  "#d93025",
  "#9334e6",
  "#e37400",
  "#0b8043",
  "#a50e0e",
  "#8430ce",
  "#b06000",
  "#12805c",
];

const REVIEW_AUTHOR_FALLBACK_COLOR = "#5f6368";

export function reviewAuthorKey(item: ReviewAuthored | null | undefined): string {
  const name = String(item?.author ?? "").trim();
  if (name) return name.toLowerCase();
  const initials = String(item?.initials ?? "").trim();
  if (initials) return initials.toLowerCase();
  return "";
}

export function reviewAuthorColor(key: string): string {
  if (!key) return REVIEW_AUTHOR_FALLBACK_COLOR;
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return REVIEW_AUTHOR_PALETTE[hash % REVIEW_AUTHOR_PALETTE.length];
}
