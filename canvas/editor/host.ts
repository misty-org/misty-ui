// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import * as Y from "yjs";
import { Awareness } from "y-protocols/awareness";
import type { CanvasUser, Role } from "../ui/index";
import { PendingLog } from "./offline/pending";
import type { Uploaded } from "./lib/bridge";
import type { Collab, Control, ConnState, Session } from "./lib/session";
import type { ExportFormat } from "./lib/exports";
import type { ImportFormat } from "./lib/importflag";
import type { Preview } from "./lib/unfurl";

/** What an app gives the editor when it renders it in its own page, in place of a server. */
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
  /** Every other message the editor sends its host (`UI_OpenFile`, `UI_FileVersions`, …). */
  message?(id: string, values: Record<string, unknown>): void;
}

export interface EmbedOptions {
  doc: Y.Doc;
  awareness?: Awareness;
  user: { id: string; name: string; color: string; avatar?: string | null };
  role: Role;
  file: { id: string; name: string };
  /** The app's own name, where the editor names its host ("Loaded the latest version from …"). */
  hostName: string;
  host: CanvasHostApi;
  importFormats?: ImportFormat[];
  /** Whether the canvas is new (the template gallery shows). */
  isNew?: boolean;
}

/** The session for an editor rendered in an app's own page: no ticket, no server features. */
export function embedSession(o: EmbedOptions): Session {
  return {
    ticket: "",
    room: o.file.id,
    role: o.role,
    user: { id: o.user.id, name: o.user.name, color: o.user.color, avatar: o.user.avatar ?? null },
    file: o.file,
    host: { id: "embed", name: o.hostName },
    perms: { export: !!o.host.exportFile, download: !!o.host.exportFile, comment: o.role !== "view", mention: true, history: true, restore: o.role === "edit", commitMessage: true },
    history: "full",
    historySource: "host",
    historyHostName: o.hostName,
    isNew: o.isNew ?? false,
    storage: "host",
    wsUrl: "",
    ai: { enabled: false },
    import: { formats: o.importFormats ?? ["md", "html", "csv", "drawio", "excalidraw", "xlsx", "ods"] },
    links: { enabled: true, mentions: false },
    search: { enabled: true },
    unfurl: !!o.host.unfurl,
    formulas: true,
    embed: o.host,
  };
}

class Emitter<T> {
  private fns = new Set<(v: T) => void>();
  on(fn: (v: T) => void) {
    this.fns.add(fn);
    return () => void this.fns.delete(fn);
  }
  emit(v: T) {
    this.fns.forEach((f) => f(v));
  }
}

/** A Collab over a document the app keeps in sync itself: no socket, the app owns the doc. */
export function embedCollab(o: EmbedOptions): Collab {
  const doc = o.doc;
  const owned = !o.awareness;
  const awareness = o.awareness ?? new Awareness(doc);
  awareness.setLocalStateField("user", { id: o.user.id, name: o.user.name, color: o.user.color, role: o.role });
  const control = new Emitter<Control>();
  const conn = new Emitter<ConnState>();
  const denied = new Emitter<string>();
  return {
    doc,
    awareness,
    provider: null,
    parts: null,
    synced: Promise.resolve(),
    pending: new PendingLog(),
    pause: () => undefined,
    resume: () => Promise.resolve({ frames: 0, refused: false }),
    sendControl(msg) {
      if (msg.t === "commit") window.setTimeout(() => control.emit({ t: "saved", at: Date.now() }), 0);
    },
    onControl: (f) => control.on(f),
    onConn: (f) => conn.on(f),
    onDenied: (f) => denied.on(f),
    onTerminal: () => () => undefined,
    retarget: () => undefined,
    destroy() {
      if (owned) awareness.destroy();
    },
  };
}

