// SPDX-License-Identifier: Apache-2.0

import type * as Y from "yjs";
import type { Awareness } from "y-protocols/awareness";
import type { BlockEnv } from "../../ui/index";
import { createContext, useContext } from "react";
import type { Session } from "../host";

export interface Uploaded {
  url: string;
  mime: string;
  size: number;
  name: string;
}

export interface Bridge {
  doc: Y.Doc;
  awareness: Awareness;
  env: BlockEnv;
  session: Session;
  importCsv(onCsv: (csv: string) => void): void;
  promptUrl(kind: "bookmark" | "embed", onUrl: (url: string) => void): void;
  pickFile(accept: string, onFile: (f: File) => void): void;
  /** Uploads through the app; `onProgress` gets 0..1. */
  upload(f: File, onProgress?: (p: number) => void): Promise<Uploaded>;
  openThread(threadId: string): void;
  linkClick(url: string): void;
}

export const bridge = {} as Bridge;

export function setBridge(b: Bridge) {
  Object.assign(bridge, b);
}

/** The Y.Doc an editor edits (a version preview has its own). */
export function docOf(editor: { extensionManager?: { extensions: readonly { name: string; options: unknown }[] } } | null | undefined): Y.Doc {
  const ext = editor?.extensionManager?.extensions.find((x) => x.name === "collaboration");
  return (ext?.options as { document?: Y.Doc } | undefined)?.document ?? bridge.doc;
}

export const BridgeCtx = createContext<Bridge | null>(null);
export function useBridge(): Bridge {
  return useContext(BridgeCtx) ?? bridge;
}
