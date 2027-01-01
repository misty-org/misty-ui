// SPDX-License-Identifier: Apache-2.0

import type { Tone } from "../ui/index";

export type FieldType =
  | "title"
  | "text"
  | "status"
  | "select"
  | "tags"
  | "person"
  | "date"
  | "number"
  | "checkbox"
  | "url"
  | "progress"
  | "formula"
  | "relation"
  | "rollup";

export const ADV_TYPES: FieldType[] = ["formula", "relation", "rollup"];
export const COMPUTED_TYPES: FieldType[] = ["formula", "rollup"];

export const FIELD_TYPES: FieldType[] = ["title", "text", "status", "select", "tags", "person", "date", "number", "checkbox", "url", "progress"];

export interface DbOption {
  v: string;
  c: Tone;
}

export interface DbField {
  id: string;
  name: string;
  type: FieldType;
  options?: DbOption[];
  description?: string;
  formula?: string;
  rel?: RelDef;
  roll?: RollDef;
}

export interface RelDef {
  db: string;
  two?: boolean;
  back?: string;
  goneAt?: string;
}

export type RollFn = "count" | "sum" | "percent" | "earliest" | "latest";

export interface RollDef {
  rel: string;
  f?: string;
  fn: RollFn;
}

export type ViewKind = "table" | "board" | "calendar" | "gallery" | "timeline" | "workload";
export const VIEW_KINDS: ViewKind[] = ["table", "board", "calendar", "gallery", "timeline", "workload"];

export interface ViewPrefs {
  filter?: FilterRule | null;
  sort?: SortRule | null;
  q?: string;
  cal?: string;
  sorts?: SortRule[];
  filters?: FilterRule[];
  widths?: Record<string, number>;
  group?: string;
  date?: string;
  cover?: string;
  fields?: string[];
  hidden?: string[];
  /** Timeline and Workload settings (timeline/logic.ts `TimelinePrefs`). */
  tl?: import("./timeline/logic").TimelinePrefs;
}

export interface SortRule {
  f: string;
  dir: 1 | -1;
}

export type FilterOp = "contains" | "is" | "empty" | "eq" | "ne" | "lt" | "le" | "gt" | "ge" | "between" | "before" | "after" | "next" | "past";

export interface FilterRule {
  f: string;
  vals?: string[];
  op?: FilterOp;
  v?: string | number | null;
  v2?: string | number | null;
}

export type CellValue = string | number | boolean | string[] | null;

export interface DbRow {
  id: string;
  v: Record<string, CellValue>;
}

export interface DbSnapshot {
  id: string;
  name: string;
  icon: string;
  tone: Tone;
  fields: DbField[];
  rows: DbRow[];
  notes: Record<string, string>;
  view: ViewKind;
  views: Record<string, ViewPrefs>;
}
