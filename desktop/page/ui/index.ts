// SPDX-License-Identifier: Apache-2.0

export type Role = "view" | "comment" | "edit";
export type Tone = "gray" | "blue" | "green" | "amber" | "red" | "purple" | "pink";

export * from "./people";

export interface CanvasUser {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  detail?: string;
  deactivated?: boolean;
  lastSeen?: number;
}

export interface SheetRange {
  sheetId: string;
  sheet: string;
  r0: string;
  r1: string;
  c0: string;
  c1: string;
}

export interface BlockEnv {
  role: Role;
  me: CanvasUser;
  users: CanvasUser[];
  person?: (id: string) => CanvasUser | null;
  compact: boolean;
  toast: (message: string, action?: { label: string; run: () => void }) => void;
  upload?: (file: File) => Promise<{ url: string }>;
  resolveAsset?: (src: string) => string;
  undoManager?: import("yjs").UndoManager;
  icons?: IconApi;
  /**
   * Optional, editors only: blocks placed on the page after this database (such as a linked chart).
   */
  dbActions?: {
    chart(dbId: string): void;
  };
}

export interface IconCheck {
  format: "svg" | "png";
  width: number;
  height: number;
  bytes: number;
  removed: { what: string; count: number }[];
  dataUrl: string;
}

export class IconError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface IconApi {
  check(file: Blob): Promise<IconCheck>;
  add(file: Blob, name: string, keywords: string[]): Promise<{ id: string }>;
  replace(id: string, file: Blob): Promise<void>;
  rename(id: string, name: string, keywords: string[]): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface DiagramExportReport {
  format: "drawio" | "mermaid";
  counts: { shapes: number; connectors: number; containers: number; needLook: number };
  items: { level: "warn" | "gray" | "ok"; code: string; title: string; detail?: string; count: number; examples: string[] }[];
}

export const USER_PALETTE = ["#2a5ad7", "#7a45f0", "#e5602a", "#0e9a78", "#d63f78", "#b7791f", "#0b7fa6", "#6b7280"];

