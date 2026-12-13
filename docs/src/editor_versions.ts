// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Version history (docs/139, docs/140, ADR-038, ADR-040; HF-068, OO-004): the
// name prompt, the read-only preview that swaps the canvas onto a version or a
// redline and back, and the timeline's wiring. Moved out of `main.js`
// unchanged (docs/177); it reaches the rest of the editor only through `ed`.
import { open, engineVersion } from "../pkg/casual_doc_wasm";
import type { WasmDocument } from "../pkg/casual_doc_wasm";
import { createVersionHistory } from "./version_panel";
import { defineModal, type ModalController } from "./modal";
import { t } from "./i18n";
import { authorNameFor } from "./host_identity";
import { defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

type VersionHistoryDeps = Parameters<typeof createVersionHistory>[0];

export interface VersionsPosition {
  node: string;
  offset: number;
}

export interface VersionsSelection {
  anchor: VersionsPosition;
  focus: VersionsPosition;
}

export interface VersionsPreviewHome {
  doc: WasmDocument | null;
  selection: VersionsSelection | null;
  reviewMode: string;
  readOnlyReason: string | null;
  showingChanges: boolean;
  reviewSidebarPreference: boolean | null;
}

export interface VersionsPreviewOptions {
  markup?: boolean;
  reason?: string;
}

export interface EditorVersionsEd {
  doc: WasmDocument | null;
  selection: VersionsSelection | null;
  reviewMode: string;
  readOnlyReason: string | null;
  showingChanges: boolean;
  reviewSidebarPreference: boolean | null;
  versionPreviewHome: VersionsPreviewHome | null;
  pagesEl: HTMLElement;
  scope: DocsScope;
  objectPresence: { forget(): void };
  tableRange: { clear(): void };
  reviewLayout: unknown[];
  reviewCardCache: { clear(): void };
  commentEdit: { end(): void };
  commentQuotes: { clear(): void; prime(doc: WasmDocument | null, comments: unknown): void };
  activatingRestore: boolean;
  restoredFromDraft: boolean;
  currentName: string;
  draftDocKey: string;
  revisionUnreadable: boolean;
  currentRevision: number | null;
  settings: Parameters<typeof authorNameFor>[0];
  AUTOSAVE_ALLOWED_HERE: boolean;
  HOST_CAPS: Set<string>;
  statusChannel: { publish(text: string, kind?: string): void };
  comparePanel: { closeView(): void };
  sharedRestoreRefusal: VersionHistoryDeps["restoreRefusal"];
  redlineOf: VersionHistoryDeps["redline"];
  showChange: VersionHistoryDeps["navigateTo"];
  setStatus(text: string, kind?: string): void;
  setReviewMode(mode: string, options?: { restoreFocus?: boolean }): void;
  reflectShowingChangesState(): void;
  readReviewData(doc: WasmDocument | null): { comments: unknown };
  armBackgroundMeasure(): void;
  renderAll(): Promise<unknown>;
  scheduleChromeRefresh(parts: { stats?: boolean; outline?: boolean; a11y?: boolean }): void;
  drawSelection(): void;
  updateToolbar(): void;
  sharedHistory(): ReturnType<NonNullable<VersionHistoryDeps["shared"]>>;
  openBytes(bytes: Uint8Array, name: string): Promise<unknown>;
  setDocumentState(state: string): void;
  takeDraftSnapshot(): ReturnType<NonNullable<VersionHistoryDeps["snapshot"]>>;
  confirmModal(options: Parameters<NonNullable<VersionHistoryDeps["confirm"]>>[0]): ReturnType<NonNullable<VersionHistoryDeps["confirm"]>>;
}

/** What the version name dialog shows: the text being typed, and whether it is worded for a shared room's version
 *  (`docs/175` §11) rather than a local one. */
export const versionNameSlice = defineSlice("versionName", () => ({ value: "", shared: false }));

/** The dialog's own buttons, for the component: the trimmed text, or null to dismiss. */
export const versionNameHooks = defineLocal("versionName", () => ({ finish: (_result: string | null): void => {} }));

/** "Ask the user for one line of text", for a version's name: `prompt` resolves to the trimmed text, or to `null`
 *  for every form of dismissal. The result is STAGED and read back in `onClose`, where every route out converges. */
function createVersionNamePrompt(scope: DocsScope, fallbackFocus: () => (Element & HTMLOrSVGElement) | null | undefined) {
  let resolveAsked: ((value: string | null) => void) | null = null;
  let staged: string | null = null;
  const controller: ModalController = defineModal("versionName", {
    initialFocus: () => elementOf(scope, "versionNameInput"),
    fallbackFocus,
    defaultAction: () => finish(versionNameSlice.get(scope).value.trim()),
    onClose: () => {
      const resolve = resolveAsked;
      const result = staged;
      resolveAsked = null;
      staged = null;
      versionNameSlice.set(scope, { shared: false });
      if (resolve) resolve(result);
    },
  }, scope);

  function finish(result: string | null): void {
    staged = result;
    controller.close();
  }

  versionNameHooks(scope).finish = finish;

  return {
    prompt(initial = "", shared = false) {
      return new Promise<string | null>((resolve) => {
        resolveAsked = resolve;
        staged = null;
        versionNameSlice.set(scope, { value: initial, shared });
        controller.open();
      });
    },
  };
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createVersions(ed: EditorVersionsEd) {
  // ---- Version history (docs/139, docs/140, ADR-038/ADR-040; HF-068 / OO-004) --
  //
  // Everything about the timeline — the store handle, the panel, the keyboard
  // contract, the retention disclosure and the restore state machine — is in
  // `version_panel.mjs`. What is left here is the four seams it cannot own:
  // parsing bytes, putting a document on the canvas, taking it off again, and
  // reporting. Placed AFTER `settings`, because the capture interval is read from
  // it at construction.
  //
  // The read-only enforcement is deliberately NOT a new mechanism. A preview sets
  // `readOnlyReason` and `viewing` mode, which is the editor's existing fail-closed
  // choke point: `blockMutationInViewing()` refuses every mutation route — typing,
  // paste, toolbar, tables, review decisions, the SDK and the host bridge — and
  // `editRefusalMessage` already prefers `readOnlyReason` over every other
  // sentence, so a preview refuses an edit by SAYING it is a preview.
  const versionNamePrompt = createVersionNamePrompt(ed.scope, () => ed.pagesEl);


  /**
   * Swaps the canvas onto a read-only preview — a version, or a redline (ADR-065)
   * with `markup` on — or (with `null`) back to the live document. O(preview) to
   * render, once; the live wrapper is KEPT: it holds the reader's unsaved work.
   */
  async function showVersionPreview(previewDoc: WasmDocument | null, { markup = false, reason = t("versionHistory.preview.readOnly") }: VersionsPreviewOptions = {}) {
    if (previewDoc) {
      ed.versionPreviewHome ??= { doc: ed.doc, selection: ed.selection, reviewMode: ed.reviewMode, readOnlyReason: ed.readOnlyReason, showingChanges: ed.showingChanges, reviewSidebarPreference: ed.reviewSidebarPreference };
      ed.doc = previewDoc;
      ed.readOnlyReason = reason; if (markup) ed.reviewSidebarPreference = false; // a redline's index is its own panel, not decision cards
      // A redline IS its markup; one too large for the markup layout is shown plain, and says why.
      try { ed.showingChanges = markup && ((previewDoc.setShowChanges(true) as unknown as boolean | undefined) ?? true); } catch (error) { ed.showingChanges = false; ed.setStatus(String((error as { message?: unknown } | null)?.message ?? error), "error"); }
    } else {
      if (!ed.versionPreviewHome) return;
      ({ doc: ed.doc, selection: ed.selection, readOnlyReason: ed.readOnlyReason, showingChanges: ed.showingChanges, reviewSidebarPreference: ed.reviewSidebarPreference } = ed.versionPreviewHome);
      const home = ed.versionPreviewHome;
      ed.versionPreviewHome = null;
      // LEAVING keeps the default focus restore: "Back to current" goes away with the
      // banner, and declining to move focus would drop the keyboard onto `<body>`.
      ed.setReviewMode(home.reviewMode);
    }
    ed.reflectShowingChangesState();
    // A different document: every cached answer about the last one is wrong (object
    // presence, table selection, card geometry; the measure ticker captures `doc`).
    ed.objectPresence.forget();
    ed.tableRange.clear();
    ed.reviewLayout = [];
    ed.reviewCardCache.clear();
    ed.commentEdit.end(); ed.commentQuotes.clear(); ed.commentQuotes.prime(ed.doc, ed.readReviewData(ed.doc).comments);
    if (previewDoc) {
      const start = ed.doc!.firstPosition();
      ed.selection = {
        anchor: { node: start.node, offset: start.offset },
        focus: { node: start.node, offset: start.offset },
      };
      start.free();
      ed.setReviewMode("viewing", { restoreFocus: false });
    }
    ed.armBackgroundMeasure();
    await ed.renderAll();
    // The chrome that DESCRIBES the document — the screen-reader mirror, the
    // outline and the footer counts — is rebuilt on content-changed triggers, and
    // a swap is one: without this a version preview, a Compare view and Review ▸
    // Original all painted the other document while the mirror still read the
    // live one, so Original's rejected text was invisible to a screen reader.
    ed.scheduleChromeRefresh({ stats: true, outline: true, a11y: true });
    ed.drawSelection();
    ed.updateToolbar();
  }


  /**
   * The same name dialog, worded for a version everyone in the room will see
   * (`docs/175` §11): its local wording ("kept until you delete it") is not true of a
   * version the host keeps. The four lines are put back when it closes, so the local
   * prompt is never left saying the shared one's words.
   */
  async function promptSharedName(current: Parameters<typeof versionNamePrompt.prompt>[0]) {
    return await versionNamePrompt.prompt(current, true);
  }

  const versionHistory = createVersionHistory({
    // The room's shared history, when there is a room (`docs/175` §11, HF-362).
    shared: () => ed.sharedHistory(),
    promptSharedName,
    parse: (bytes: Uint8Array) => open(bytes),
    showPreview: (previewDoc: WasmDocument | null, _row: unknown, options?: VersionsPreviewOptions) => showVersionPreview(previewDoc, options),
    // Through the ORDINARY open path, so a restored document is indistinguishable
    // from an opened one: same admission limits, dirty tracking and loss reporting.
    activateRestored: async (bytes: Uint8Array, name: string) => {
      ed.activatingRestore = true;
      try {
        await ed.openBytes(bytes, name);
      } finally {
        ed.activatingRestore = false;
      }
      // Edited/Unsaved until the host saves it (`docs/139` §8.5 step 7):
      // `openBytes` re-baselines dirty tracking onto the bytes it opened, and for a
      // restore that baseline is a lie — the file on disk is still the old one.
      // Same flag as a recovered draft, because it is the same fact.
      ed.restoredFromDraft = true;
      ed.setDocumentState("edited");
      return true;
    }, restoreRefusal: ed.sharedRestoreRefusal, // ADR-068: a shared room refuses, never forks
    snapshot: () => (ed.doc ? ed.takeDraftSnapshot() : null),
    documentInfo: () => ({
      name: ed.currentName,
      docKey: ed.draftDocKey,
      revision: ed.revisionUnreadable ? 0 : (ed.currentRevision ?? 0),
      // Only with a document, and that guard is load-bearing: `applySettings` asks
      // this for `unavailableReason` at module init, BEFORE `boot()` has awaited
      // `init()`, and `engineVersion()` on an uninstantiated wasm module throws
      // `__wbindgen_add_to_stack_pointer` of undefined and kills boot outright.
      engine: ed.doc ? engineVersion() : "",
      actor: authorNameFor(ed.settings),
      hasDocument: Boolean(ed.doc),
    }),
    settings: () => (ed.settings ?? {}) as ReturnType<NonNullable<VersionHistoryDeps["settings"]>>,
    hostAllows: () => ed.AUTOSAVE_ALLOWED_HERE,
    capabilities: () => ed.HOST_CAPS,
    publish: (text: string, kind?: string) => ed.statusChannel.publish(text, kind),
    confirm: (options: Parameters<NonNullable<VersionHistoryDeps["confirm"]>>[0]) => ed.confirmModal(options),
    promptName: (current: Parameters<typeof versionNamePrompt.prompt>[0]) => versionNamePrompt.prompt(current),
    // The timeline takes the right slot from the comment column through the
    // dock manager (`dock_manager.mjs`), the one statement of that rule.
    redline: ed.redlineOf,
    navigateTo: ed.showChange,
    beforePreview: async () => { await ed.comparePanel.closeView(); },
  });

  /**
   * Pushes the host's reviewer identity into the open document through the
   * explicit `setActiveAuthor` seam (see docs/68 "Host identity seam" and
   * docs/81 REVIEW-GAP-013) — this is the one place identity crosses from the
   * host UI into the engine. A blank name still resolves to "You" so
   * `suggestInsert`/`suggestDelete`/etc. (which require a non-empty author)
   * keep working out of the box; a blank initials field lets the engine derive
   * initials from the name instead of duplicating that logic here.
   */
  return { showVersionPreview, versionHistory };
}
