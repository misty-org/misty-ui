// What the app gives a page, and what a page tells the app.
import type { Editor } from "@tiptap/core";
import { createContext, useContext, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import type { Uploaded } from "../canvas/editor/lib/bridge";
import type { Preview } from "../canvas/editor/lib/unfurl";
import type { CanvasUser, Role } from "../canvas/ui/index";
import type { EmojiChoice, EmojiSection } from "../src/index";

export type NewKind = "page" | "docs" | "sheets" | "slides" | "whiteboard";

/** Something in the Library, as this person may see it now. */
export interface PageItem {
  id: string;
  title: string;
  icon: ReactNode;
  /** Shown beside it in the "@" list, e.g. the notebook it is in. */
  detail?: string;
}

export interface PageVersion {
  id: string;
  at: number;
  /** Who saved it. */
  by?: string;
  /** Actor classification for version history badges. */
  actorKind?: "you" | "agent" | "agents" | "external";
  actorAgentLabel?: string;
  actorConversationId?: string;
  actorBotId?: string;
  actorRunId?: string;
  name?: string;
  current?: boolean;
}

export interface PageHost {
  /** Stores a file and returns the reference the page keeps. */
  upload(file: File, onProgress?: (part: number) => void): Promise<Uploaded>;
  /** The people who may be mentioned or assigned (`""` lists everyone). */
  members?(query: string): Promise<CanvasUser[] | null>;
  /** From a stored reference to a URL this person can show. */
  resolveAsset?(src: string): string | null;
  unfurl?(url: string): Promise<Preview | null>;
  linkClick(url: string): void;
  /** Answers the board's `/v1/…` calls (icons, diagram files). */
  api?(url: URL, init: RequestInit | undefined): Promise<Response> | null;
  /** The Library, for "@" and for what a link to a page shows. `undefined` while it loads, `null`
   *  for something this person can't open. */
  items: {
    subscribe(change: () => void): () => void;
    list(): readonly PageItem[];
    get(id: string): PageItem | null | undefined;
  };
  /** A page, doc, sheet, slides or whiteboard shown inside this page. */
  File: ComponentType<{ id: string; editable: boolean }>;
  open(id: string, block?: string): void;
  /** Makes something new next to this page and returns its id. */
  create?(kind: NewKind): Promise<string | null>;
  copyLink?(block: string): void;
  emoji: { sections: EmojiSection[]; search(query: string): EmojiChoice[] };
  /** A TeX formula as HTML. */
  math?(tex: string): Promise<string>;
}

/** What the app can ask of an open page. */
export interface PageApi {
  editor: Editor;
  find(replace?: boolean): void;
  /** Scrolls to a block; false when it is no longer there. */
  showBlock(id: string): boolean;
  showThread(id: string): void;
  /** Starts a comment on what is picked. */
  comment(): void;
}

export interface PageContext {
  host: PageHost;
  role: Role;
  editable: boolean;
}
export const PageCtx = createContext<PageContext | null>(null);
export const usePage = () => useContext(PageCtx)!;

export function useItem(id: string): PageItem | null | undefined {
  const { items } = usePage().host;
  return useSyncExternalStore(items.subscribe, () => items.get(id));
}
