// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import * as Y from "yjs";
import { Awareness } from "y-protocols/awareness";
import type { CanvasUser, Role } from "../ui/index";
import type { Uploaded } from "./lib/bridge";
import type { ImportFormat } from "./lib/importflag";
import type { Preview } from "./lib/unfurl";

export type ExportFormat = "md" | "html" | "mistycanvas" | "json" | "docx" | "pdf";

/** What an app gives the editor it renders in its own page. */
export interface CanvasHostApi {
  /** Stores a file and returns the reference the document keeps. */
  upload(file: File, onProgress?: (p: number) => void): Promise<Uploaded>;
  /** Downloads the canvas in a format; absent turns exports off. */
  exportFile?(format: ExportFormat, title: string): void;
  /** The people who may be mentioned or assigned (`""` lists everyone). */
  members?(query: string): Promise<CanvasUser[] | null>;
  /** From a stored reference to a URL this viewer can show. */
  resolveAsset?(src: string): string | null;
  /** Link-card previews. */
  unfurl?(url: string): Promise<Preview | null>;
  /** A link was clicked in the canvas. */
  linkClick?(url: string): void;
  /** Answers the editor's `/v1/…` server calls (history, links, imports, icons, board exports), or null to leave one unanswered. */
  api?(url: URL, init: RequestInit | undefined): Promise<Response> | null;
  /** Every other message the editor sends its host (`App_LoadingStatus`, `UI_OpenFile`). */
  message?(id: string, values: Record<string, unknown>): void;
}

export interface EmbedOptions {
  doc: Y.Doc;
  awareness?: Awareness;
  user: { id: string; name: string; color: string; avatar?: string | null };
  role: Role;
  file: { id: string; name: string };
  /** The app's own name, where the editor names its host ("Stored in …"). */
  hostName: string;
  host: CanvasHostApi;
  importFormats?: ImportFormat[];
  /** Whether edits are still waiting to be saved. The app saves, so only it knows; absent shows no saving status. */
  unsaved?: boolean;
}

/** Who has which canvas open, and the app around it. */
export interface Session {
  role: Role;
  user: EmbedOptions["user"];
  file: EmbedOptions["file"];
  hostName: string;
  host: CanvasHostApi;
  importFormats: ImportFormat[];
}

export function embedSession(o: EmbedOptions): Session {
  return { role: o.role, user: o.user, file: o.file, hostName: o.hostName, host: o.host, importFormats: o.importFormats ?? ["md", "html", "csv", "drawio", "excalidraw", "xlsx", "ods"] };
}

/** The document and who is in it. The app keeps the document in sync and owns it. */
export interface Collab {
  doc: Y.Doc;
  awareness: Awareness;
  destroy(): void;
}

export function embedCollab(o: EmbedOptions): Collab {
  const doc = o.doc;
  const owned = !o.awareness;
  const awareness = o.awareness ?? new Awareness(doc);
  awareness.setLocalStateField("user", { id: o.user.id, name: o.user.name, color: o.user.color, role: o.role });
  return {
    doc,
    awareness,
    destroy() {
      if (owned) awareness.destroy();
    },
  };
}
