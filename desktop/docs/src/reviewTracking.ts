// SPDX-License-Identifier: Apache-2.0

import type { EditResult } from "../pkg/misty_docs_wasm";

export interface ReviewTrackingDoc {
  setParagraphTracking(enabled: boolean, date?: string | null): void;
  readonly trackRevisions: boolean;
  setTrackRevisions(enabled: boolean, node: string, offset: number): EditResult;
}

export interface ReviewTrackingApply {
  doc: ReviewTrackingDoc | null | undefined;
  mode: string;
  byUser: boolean;
  caret?: { node: string; offset: number } | null;
  runEdit: (edit: () => EditResult, options: { keepSelection: boolean }) => unknown;
}

export interface ReviewTracking {
  openMode: (mode: string, documentTracks: boolean) => string;
  apply: (at: ReviewTrackingApply) => void;
  follow: (documentTracks: boolean | undefined, mode: string, switchTo?: ((mode: string) => unknown) | null) => string | null;
}

export function createReviewTracking(): ReviewTracking {
  let seen: boolean | null = null;
  return {
    openMode(mode, documentTracks) {
      seen = documentTracks === true;
      return mode === "editing" && seen ? "suggesting" : mode;
    },

    apply({ doc, mode, byUser, caret, runEdit }) {
      if (!doc) return;
      doc.setParagraphTracking(mode === "suggesting", undefined);
      if (!byUser || mode === "viewing") return;
      const wanted = mode === "suggesting";
      if (doc.trackRevisions === wanted) return;
      void runEdit(() => doc.setTrackRevisions(wanted, caret?.node ?? "", caret?.offset ?? 0), { keepSelection: true });
    },

    follow(documentTracks, mode, switchTo = null) {
      const now = documentTracks === true;
      if (now === seen) return null;
      seen = now;
      if (mode === "viewing") return null;
      const wanted = now ? "suggesting" : "editing";
      if (wanted === mode) return null;
      switchTo?.(wanted);
      return wanted;
    },
  };
}
