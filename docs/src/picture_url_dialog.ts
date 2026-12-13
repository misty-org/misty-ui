// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Insert ▸ Picture from URL: the dialog (`picture_url.mjs` is the fetch).
//
// The interaction is Google Docs' Image ▸ By URL and ONLYOFFICE's Image ▸ From
// URL, which agree: one address field, an Insert button, and the picture lands
// at the insertion point. Two things are added because neither of them is a
// nicety once the download is real. PROGRESS, because a 15 MB photo over a slow
// link is many seconds of nothing otherwise; and CANCEL that really cancels —
// Cancel, Escape, the close button and the backdrop all abort the request
// through one `AbortController`, because every route out of a modal converges
// on `onClose` (the same staging `name_dialog.mjs` explains).
//
// A refusal keeps the dialog open with the reason under the field, so the
// person can fix a typo instead of retyping the address. Success closes it and
// inserts through `insertImageFromBlob`, the path a picked file takes — one
// list of formats, one decode, one undoable `insertImage`, the picture left
// selected (OL-03).
import { defineModal, modalIsOpen } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import { hostConfig } from "./capabilities";
import { t } from "./i18n";
import {
  PictureUrlError,
  fetchPictureFromUrl,
  resolveRemoteImagePolicy,
  validatePictureUrl,
} from "./picture_url";
import type { FetchedPicture, RemoteImagePolicy } from "./picture_url";

/** One literal catalogue key per refusal code, so every key is visible to the
 *  string tooling (a template-built key is not). */
export const PICTURE_URL_ERROR_KEYS: Readonly<Record<string, string>> = Object.freeze({
  invalid: "pictureUrl.error.invalid",
  credentials: "pictureUrl.error.credentials",
  denied: "pictureUrl.error.denied",
  network: "pictureUrl.error.network",
  http: "pictureUrl.error.http",
  notImage: "pictureUrl.error.notImage",
  unsupported: "pictureUrl.error.unsupported",
  tooLarge: "pictureUrl.error.tooLarge",
  empty: "pictureUrl.error.empty",
  aborted: "pictureUrl.error.aborted",
});

/** What the dialog renders: the address typed, the line under it, and the download's progress (`null` while its
 *  size is unknown). */
export const pictureUrlSlice = defineSlice("pictureUrl", () => ({
  url: "",
  status: "",
  statusKind: "",
  busy: false,
  progress: 0 as number | null,
}));

/** The dialog's own actions, for its component. */
export const pictureUrlActions = defineLocal("pictureUrl", () => ({
  submit: () => {},
  cancel: () => {},
}));

/**
 * Wires the dialog and returns `{ open }`.
 *
 * @param {object} ed the editor context (`docs/177`): `doc`, `selection`,
 *        `reviewMode`, `blockMutationInViewing()`, `blockUntrackedInSuggesting()`,
 *        `insertImageFromBlob(blob)`, `setStatus(text, kind)`, `pagesEl`.
 * @param {object} [io] seams: `fetchImpl` (the network), `policy` (overrides the
 *        host's `?remoteImages=`).
 */
export interface PictureUrlDialogEditor {
  doc: unknown;
  selection: unknown;
  reviewMode?: unknown;
  blockMutationInViewing(): boolean;
  blockUntrackedInSuggesting(): boolean;
  insertImageFromBlob(blob: Blob): unknown;
  setStatus(text: string, kind?: string): void;
  pagesEl: HTMLElement | null;
}

export interface PictureUrlDialogIo {
  fetchImpl?: typeof fetch;
  policy?: RemoteImagePolicy;
}

export interface PictureUrlDialog {
  open(): void;
}

export function createPictureUrlDialog(ed: PictureUrlDialogEditor, io: PictureUrlDialogIo = {}): PictureUrlDialog {
  const scope = currentScope();
  const input = () => elementOf<HTMLInputElement>(scope, "pictureUrlInput");
  const policy = io.policy ?? resolveRemoteImagePolicy(hostConfig().remoteImages);
  /** The download in flight, or null. */
  let inFlight: AbortController | null = null;

  const controller = defineModal("pictureUrl", {
    initialFocus: input,
    fallbackFocus: () => ed.pagesEl,
    defaultAction: () => void submit(),
    onClose: () => {
      inFlight?.abort();
      inFlight = null;
      setBusy(false);
    },
  }, scope);

  function say(text: string, kind = ""): void {
    pictureUrlSlice.set(scope, { status: text, statusKind: kind });
  }

  function setBusy(busy: boolean): void {
    commit(() => pictureUrlSlice.set(scope, busy ? { busy, progress: null } : { busy }));
  }

  function sentenceFor(err: unknown): string {
    const code = err instanceof PictureUrlError ? err.code : "network";
    const detail = (err as { detail?: { status?: number } } | null | undefined)?.detail;
    return t(PICTURE_URL_ERROR_KEYS[code] ?? PICTURE_URL_ERROR_KEYS.network, { status: String(detail?.status ?? "") });
  }

  async function submit(): Promise<void> {
    if (inFlight) return;
    const checked = validatePictureUrl(pictureUrlSlice.get(scope).url);
    if (!checked.ok) {
      say(t(PICTURE_URL_ERROR_KEYS[checked.code]), "error");
      input()?.focus();
      return;
    }
    const abort = new AbortController();
    inFlight = abort;
    setBusy(true);
    say(t("pictureUrl.downloading"));
    let fetched: FetchedPicture;
    try {
      fetched = await fetchPictureFromUrl(checked.url, {
        policy,
        fetchImpl: io.fetchImpl,
        signal: abort.signal,
        onProgress: (received, total) => {
          if (total) pictureUrlSlice.set(scope, { progress: Math.min(1, received / total) });
          say(t("pictureUrl.received", { size: formatSize(received) }));
        },
      });
    } catch (err) {
      if (inFlight !== abort) return; // closed meanwhile: nobody to tell
      inFlight = null;
      setBusy(false);
      say(sentenceFor(err), "error");
      input()?.focus();
      return;
    }
    if (inFlight !== abort) return;
    inFlight = null;
    controller.close("inserted");
    await ed.insertImageFromBlob(new Blob([fetched.bytes as Uint8Array<ArrayBuffer>], { type: fetched.mime }));
  }

  Object.assign(pictureUrlActions(scope), { submit: () => void submit(), cancel: () => controller.close("cancel") });

  return {
    /** Opens the dialog for the insertion point. Refuses, saying why, in
     *  Viewing, in Suggesting (a picture insert cannot be tracked yet), and when
     *  the host's policy forbids downloads — before asking for an address the
     *  editor would then refuse. O(1). */
    open() {
      if (!ed.doc || !ed.selection || modalIsOpen()) return;
      if (ed.blockMutationInViewing()) return;
      if (ed.blockUntrackedInSuggesting()) return;
      if (policy.mode === "deny") {
        ed.setStatus(t(PICTURE_URL_ERROR_KEYS.denied), "error");
        return;
      }
      setBusy(false);
      say("");
      pictureUrlSlice.set(scope, { progress: 0 });
      controller.open();
    },
  };
}

/** "1.2 MB" / "340 KB" — sizes as a file manager writes them. */
function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return t("pictureUrl.sizeMb", { size: (bytes / (1024 * 1024)).toFixed(1) });
  return t("pictureUrl.sizeKb", { size: String(Math.max(1, Math.round(bytes / 1024))) });
}
