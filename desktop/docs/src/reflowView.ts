// SPDX-License-Identifier: Apache-2.0

import { TWIPS_PER_INCH } from "./units";

export const REFLOW_QUANTUM_PX = 16;

export const REFLOW_DEBOUNCE_MS = 150;

export const REFLOW_GUTTER_PX = 16;

export const REFLOW_MIN_CONTENT_TWIP = TWIPS_PER_INCH;

export const REFLOW_MAX_CONTENT_TWIP = 22 * TWIPS_PER_INCH;

export const REFLOW_PREF_KEY = "docReflow";

const MEAN_ADVANCE_EM = new Map<string, number>([
  ["calibri", 0.3991],
  ["carlito", 0.3991],
  ["times new roman", 0.393],
  ["liberation serif", 0.393],
  ["cambria", 0.4156],
  ["caladea", 0.4156],
  ["arial", 0.431],
  ["helvetica", 0.431],
  ["liberation sans", 0.431],
]);

export const MEAN_ADVANCE_EM_FALLBACK = 0.4;

export const FULL_WIDTH_ADVANCE_EM = 0.7;

export const READING_TARGET_CHARS = 80;
export const READING_TARGET_CHARS_CJK = 40;

export interface ReflowWidthStep {
  readonly id: string;
  readonly chars: number | null;
  readonly charsCjk: number | null;
  readonly shortKey: string;
  readonly rowKey: string;
  readonly titleKey: string;
  readonly commandKey: string;
}

export const REFLOW_WIDTH_STEPS: readonly ReflowWidthStep[] = Object.freeze([
  Object.freeze({
    id: "narrow",
    chars: 55,
    charsCjk: 28,
    shortKey: "textWidth.narrow.short",
    rowKey: "textWidth.narrow.row",
    titleKey: "textWidth.narrow.title",
    commandKey: "textWidth.narrow.command",
  }),
  Object.freeze({
    id: "reading",
    chars: READING_TARGET_CHARS,
    charsCjk: READING_TARGET_CHARS_CJK,
    shortKey: "textWidth.reading.short",
    rowKey: "textWidth.reading.row",
    titleKey: "textWidth.reading.title",
    commandKey: "textWidth.reading.command",
  }),
  Object.freeze({
    id: "fit",
    chars: null,
    charsCjk: null,
    shortKey: "textWidth.fit.short",
    rowKey: "textWidth.fit.row",
    titleKey: "textWidth.fit.title",
    commandKey: "textWidth.fit.command",
  }),
  Object.freeze({
    id: "wide",
    chars: null,
    charsCjk: null,
    shortKey: "textWidth.wide.short",
    rowKey: "textWidth.wide.row",
    titleKey: "textWidth.wide.title",
    commandKey: "textWidth.wide.command",
  }),
  Object.freeze({
    id: "full",
    chars: Infinity,
    charsCjk: Infinity,
    shortKey: "textWidth.full.short",
    rowKey: "textWidth.full.row",
    titleKey: "textWidth.full.title",
    commandKey: "textWidth.full.command",
  }),
]);

export const REFLOW_WIDTH_DEFAULT = "wide";

export const REFLOW_WIDTH_PREF_KEY = "docReflowWidth";

export function reflowWidthStep(id: string | null | undefined): ReflowWidthStep {
  return (
    REFLOW_WIDTH_STEPS.find((step) => step.id === id) ??
    REFLOW_WIDTH_STEPS.find((step) => step.id === REFLOW_WIDTH_DEFAULT)!
  );
}

export function meanAdvanceEm(face: string | null | undefined): number {
  const key = String(face ?? "")
    .trim()
    .toLowerCase();
  return MEAN_ADVANCE_EM.get(key) ?? MEAN_ADVANCE_EM_FALLBACK;
}

export function charTargetTwip(chars: number | null, fontSizePt: number, advanceEm: number): number {
  if (chars === null || !(chars > 0) || !(fontSizePt > 0) || !(advanceEm > 0)) return Infinity;
  if (!Number.isFinite(chars)) return Infinity;
  return Math.round(chars * advanceEm * fontSizePt * 20);
}

export interface ReflowCapDoc {
  face?: string | null;
  fontSizePt?: number;
  docMeasureTwip?: number | null;
  docPageTwip?: number | null;
}

export function reflowCapTwip(
  stepId: string | null | undefined,
  { face, fontSizePt, docMeasureTwip, docPageTwip }: ReflowCapDoc = {},
): number {
  const step = reflowWidthStep(stepId);
  if (step.id === "fit") return docMeasureTwip != null && docMeasureTwip > 0 ? docMeasureTwip : Infinity;
  if (step.id === "wide") return docPageTwip != null && docPageTwip > 0 ? docPageTwip : Infinity;
  const advanceEm = meanAdvanceEm(face);
  const chars = advanceEm >= FULL_WIDTH_ADVANCE_EM ? step.charsCjk : step.chars;
  return charTargetTwip(chars, fontSizePt !== undefined && fontSizePt > 0 ? fontSizePt : 11, advanceEm);
}

export function quantiseReflowWidth(px: number, quantum: number = REFLOW_QUANTUM_PX): number {
  if (!Number.isFinite(px) || px <= 0 || !(quantum > 0)) return 0;
  return Math.floor(px / quantum) * quantum;
}

export interface ReflowMeasureOptions {
  quantum?: number;
  gutterPx?: number;
  minContentTwip?: number;
  capTwip?: number;
  maxContentTwip?: number;
}

export interface ReflowMeasure {
  totalPx: number;
  availablePx: number;
  contentWidthTwip: number;
  gutterTwip: number;
  capped: boolean;
}

export function reflowMeasure(
  clientWidthPx: number,
  cssPerTwip: number,
  options: ReflowMeasureOptions = {},
): ReflowMeasure | null {
  const quantum = options.quantum ?? REFLOW_QUANTUM_PX;
  const gutterPx = options.gutterPx ?? REFLOW_GUTTER_PX;
  const minContentTwip = options.minContentTwip ?? REFLOW_MIN_CONTENT_TWIP;
  const capTwip = options.capTwip ?? Infinity;
  const maxContentTwip = options.maxContentTwip ?? REFLOW_MAX_CONTENT_TWIP;
  const availablePx = quantiseReflowWidth(clientWidthPx, quantum);
  if (availablePx <= 0 || !(cssPerTwip > 0)) return null;
  const gutterTwip = Math.max(0, Math.round(gutterPx / cssPerTwip));
  const availableTwip = Math.floor(availablePx / cssPerTwip) - 2 * gutterTwip;
  if (availableTwip < minContentTwip) {
    return {
      totalPx: availablePx,
      availablePx,
      contentWidthTwip: minContentTwip,
      gutterTwip: 0,
      capped: false,
    };
  }
  const contentWidthTwip = Math.min(availableTwip, capTwip, maxContentTwip);
  const capped = contentWidthTwip < availableTwip;
  return {
    totalPx: capped ? (contentWidthTwip + 2 * gutterTwip) * cssPerTwip : availablePx,
    availablePx,
    contentWidthTwip,
    gutterTwip,
    capped,
  };
}

export interface ReflowAvailability {
  available: boolean;
  reason: string;
}

export function reflowAvailability(
  editingUnavailableReason: string | null | undefined,
  withheldSentence: string,
): ReflowAvailability {
  const windowed = String(editingUnavailableReason ?? "") !== "";
  return { available: !windowed, reason: windowed ? withheldSentence : "" };
}

export interface WidthFeedDeps {
  onSettled: (bucketPx: number) => void;
  debounceMs?: number;
  quantum?: number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface WidthFeed {
  adopt(px: number): void;
  observe(px: number): boolean;
  cancel: () => void;
  current: () => number;
  pending: () => boolean;
}

export function createWidthFeed({
  onSettled,
  debounceMs = REFLOW_DEBOUNCE_MS,
  quantum = REFLOW_QUANTUM_PX,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}: WidthFeedDeps): WidthFeed {
  let applied = -1;
  let timer: unknown = null;

  function cancel() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }

  return {
    adopt(px: number) {
      cancel();
      applied = quantiseReflowWidth(px, quantum);
    },
    observe(px: number) {
      const bucket = quantiseReflowWidth(px, quantum);
      if (bucket === applied) {
        cancel();
        return false;
      }
      cancel();
      timer = setTimer(() => {
        timer = null;
        onSettled(bucket);
      }, debounceMs);
      return true;
    },
    cancel,
    current: () => applied,
    pending: () => timer !== null,
  };
}
