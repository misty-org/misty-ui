// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Links: the popover at the selection that every route opens first (⌘K, Insert
// ▸ Link, the link card's Edit, the context menu; `docs/184` D-13, audit
// DIALOGS-11), and the Insert / edit link dialog behind its "More options…"
// (a web address or a place in this document, its text and ScreenTip, Apply and
// Remove). Moved out of `main.js` (docs/177); it reaches the rest of the editor
// only through the context `ed`.
import { defineModal } from "./modal";
import { t } from "./i18n";
import { popoverPosition } from "./popover_position";
import { matchPlaces, resolveLinkInput, stepActiveOption } from "./link_popover_model";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";

export interface LinkDialogPosition {
  node: string;
  offset: number;
}

export interface LinkDialogSelection {
  anchor: LinkDialogPosition;
  focus: LinkDialogPosition;
}

/** An existing hyperlink, or one carried over from the popover to the dialog. */
export interface LinkDialogLink {
  kind: string;
  anchor?: string | null;
  url?: string | null;
  tooltip?: string | null;
}

export interface LinkDialogArgs {
  node: string;
  start: number;
  end: number;
  link?: LinkDialogLink | null;
  text?: string;
  editing?: boolean;
}

export interface EditorLinkDialogEd {
  doc: WasmDocument | null;
  selection: LinkDialogSelection | null;
  pagesEl: HTMLElement;
  viewportEl?: HTMLElement | null;
  bookmarkManager: { entries?: () => { name: string }[] } | null | undefined;
  blockMutationInViewing(): boolean;
  blockUntrackedInSuggesting(): boolean;
  drawSelection(): void;
  runToolbarEdit(apply: () => EditResult): Promise<unknown>;
  pasteRichRunsJson(json: string): Promise<unknown>;
  setStatus(message: string, kind?: string): void;
  focusEditorSurface?: () => void;
}

interface LinkDialogContext {
  node: string;
  start: number;
  end: number;
  editing: boolean;
  originalText: string;
}

interface LinkPopoverContext {
  node: string;
  start: number;
  end: number;
  link: LinkDialogLink | null;
  originalText: string;
}

interface LinkWriteRange {
  node: string;
  start: number;
  end: number;
  originalText: string;
}

/** What the Insert / edit link dialog renders. `title` and `placesPlaceholder` are null until it first opens, when
 *  the markup's own words show; `urlInvalid` is null while the field carries no `aria-invalid`. */
export const linkDialogSlice = defineSlice("linkDialog", () => ({
  title: null as string | null,
  mode: "url" as "url" | "place",
  text: "",
  url: "",
  tooltip: "",
  place: "",
  places: [] as readonly string[],
  placesPlaceholder: null as string | null,
  placeDisabled: false,
  placeEmptyHidden: true,
  note: "",
  noteError: false,
  removeHidden: true,
  urlInvalid: null as boolean | null,
}));

/** What the link popover renders. `invalid` is null while the Link field carries no `aria-invalid`. */
export const linkPopoverSlice = defineSlice("linkPopover", () => ({
  shown: false,
  text: "",
  url: "",
  removeHidden: true,
  places: [] as readonly string[],
  placesHidden: true,
  expanded: false,
  activePlace: -1,
  applyDisabled: false,
  invalid: null as boolean | null,
  error: "",
}));

export type LinkDialogField = "text" | "url" | "tooltip";

/** A key press as the surfaces hand it over (React's event, so stopping it stops the popover's own handler too). */
export interface LinkKeyPress {
  readonly key: string;
  readonly target: EventTarget | null;
  preventDefault(): void;
  stopPropagation(): void;
}

/** The two surfaces' handlers, installed by `createLinkDialog`, for `ui/LinkDialog.tsx` and `ui/LinkPopover.tsx`. */
export const linkActions = defineLocal("linkActions", () => ({
  dialogSubmit: null as (() => void) | null,
  dialogMode: null as ((mode: "url" | "place") => void) | null,
  dialogPlace: null as ((value: string) => void) | null,
  dialogField: null as ((field: LinkDialogField, value: string) => void) | null,
  dialogRemove: null as (() => void) | null,
  dialogCancel: null as (() => void) | null,
  dialogKeyDown: null as ((event: LinkKeyPress) => void) | null,
  popSubmit: null as (() => void) | null,
  popText: null as ((value: string) => void) | null,
  popUrl: null as ((value: string) => void) | null,
  popUrlKeyDown: null as ((event: LinkKeyPress) => void) | null,
  popChoose: null as ((name: string) => void) | null,
  popRemove: null as (() => void) | null,
  popMore: null as (() => void) | null,
  popKeyDown: null as ((event: LinkKeyPress) => void) | null,
}));

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createLinkDialog(ed: EditorLinkDialogEd) {
  const scope = currentScope();
  const actions = linkActions(scope);
  const dialog = () => linkDialogSlice.get(scope);
  const setDialog = (patch: Partial<ReturnType<typeof dialog>>) => linkDialogSlice.set(scope, patch);
  const popState = () => linkPopoverSlice.get(scope);
  const setPop = (patch: Partial<ReturnType<typeof popState>>) => linkPopoverSlice.set(scope, patch);
  const linkUrlInput = () => elementOf<HTMLInputElement>(scope, "linkUrlInput");
  const linkPlaceSelect = () => elementOf<HTMLSelectElement>(scope, "linkPlaceSelect");
  // ---- Insert / edit link dialog ---------------------------------------------
  // A Word/Docs-style hyperlink dialog: a "Text to display" field, a Web-address /
  // Place-in-this-document target picker (the picker is populated from the
  // document's bookmarks so a user never hand-types "#name"), and an optional
  // ScreenTip. It replaces the old window.prompt UI and applies through the very
  // same gated engine ops (`setHyperlink`/`removeHyperlink`, one undoable action,
  // fail-closed in Viewing/Suggesting). Changing the display text re-applies the
  // link via the rich-run paste op so text + link stay one undoable action.
  const LINK_DIALOG_HINT = "";
  /** The range a currently-open link dialog targets. `null` when it is closed. */
  let linkDialogCtx: LinkDialogContext | null = null;
  let linkDialogMode = "url";

  function setLinkDialogNote(message: string, isError: boolean) {
    setDialog({ note: message || LINK_DIALOG_HINT, noteError: !!isError && !!message });
  }

  /** Switches the target picker between an external "Web address" field and the
   *  document's "Place in this document" bookmark dropdown. */
  function setLinkDialogMode(mode: string) {
    linkDialogMode = mode === "place" ? "place" : "url";
    setDialog({ mode: linkDialogMode === "place" ? "place" : "url" });
  }

  /** Fills the place dropdown from the document's bookmarks (headings are not
   *  offered: the engine's link target is a bookmark anchor or URL, and
   *  auto-bookmarking a heading would be a second, separate undoable op). Returns
   *  the bookmark count; `selectedAnchor` pre-selects an existing internal link. */
  function populateLinkPlaces(selectedAnchor: string | null | undefined) {
    const entries = ed.bookmarkManager?.entries?.() ?? [];
    const names = entries.map(({ name }) => name);
    setDialog({
      places: names,
      placesPlaceholder: entries.length ? "Choose a bookmark…" : "No bookmarks in this document",
      place: selectedAnchor && names.includes(selectedAnchor) ? `#${selectedAnchor}` : "",
      placeDisabled: entries.length === 0,
      placeEmptyHidden: entries.length !== 0,
    });
    return entries.length;
  }

  const linkModal = defineModal("link", {
    initialFocus: () => (linkDialogMode === "place" ? linkPlaceSelect() : linkUrlInput()),
    fallbackFocus: () => ed.pagesEl,
    onOpen: () => {
      if (linkDialogMode !== "place") linkUrlInput()?.select();
    },
    onClose: () => {
      linkDialogCtx = null;
    },
  }, scope);

  /** Opens the dialog over `[node, start)..[node, end)`. `link` (optional) is an
   *  existing hyperlink to edit — it prefills the URL / bookmark / ScreenTip and
   *  shows Remove; a fresh insert leaves them empty. `text` is the current display
   *  text. Fails closed in Viewing/Suggesting (the same gate the apply path
   *  enforces) so the dialog never opens onto a dead Apply. */
  function openLinkModal({ node, start, end, link = null, text = "", editing = !!link }: LinkDialogArgs) {
    if (!ed.doc) return;
    if (ed.blockMutationInViewing() || ed.blockUntrackedInSuggesting()) return;
    linkDialogCtx = { node, start, end, editing: !!link, originalText: text };

    commit(() => {
      const internal = link?.kind === "internal";
      const hasPlaces = populateLinkPlaces(internal ? link.anchor : null);
      setDialog({
        text,
        tooltip: link?.tooltip || "",
        url: internal ? "" : (link?.url || ""),
      });
      setLinkDialogMode(internal && hasPlaces ? "place" : "url");
      setLinkDialogNote("", false);
      setDialog({ title: editing ? "Edit link" : "Insert link", removeHidden: !editing, urlInvalid: null });
    });

    linkModal.open();
  }

  function closeLinkDialog() {
    linkModal.close();
  }

  /** The target string the active mode resolves to: a trimmed URL, or the picked
   *  bookmark's `#anchor` value. */
  function linkDialogTarget(): string | null {
    if (linkDialogMode === "place") return dialog().place.trim();
    // The same rules as the popover's field (audit DIALOGS-14): a bare domain
    // gains https://, an email gains mailto:, and what is no address at all is
    // refused here, with the field marked, rather than written as a dead link.
    const typed = dialog().url.trim();
    if (!typed) return "";
    const resolved = resolveLinkInput(typed, { bookmarks: bookmarkNames() });
    // The full dialog is the power surface, as Word's is: it writes any scheme
    // verbatim (a document may need a custom app link), and the follow paths
    // refuse what may not be opened (`link_targets.mjs`). It still refuses text
    // that is no address at all.
    if (!resolved.ok && resolved.why === "scheme") return typed;
    setDialog({ urlInvalid: !resolved.ok });
    if (!resolved.ok) {
      setLinkDialogNote(t(`linkPopover.${resolved.why}`), true);
      return null;
    }
    return resolved.target;
  }

  /** Applies the dialog as one undoable, gated action. An empty target is
   *  rejected inline (never creates an empty link). When the display text is
   *  unchanged the link is set via `setHyperlink` (carrying the ScreenTip); when
   *  the user edits the text, the text + link are re-applied together via the
   *  rich-run paste op (one undoable action — the ScreenTip is only persisted
   *  when the text is left unchanged, since that op carries no tooltip). */
  async function applyLinkDialog() {
    if (!ed.doc || !linkDialogCtx) return;
    const { node, start, end, originalText } = linkDialogCtx;
    const target = linkDialogTarget();
    if (target === null) {
      linkUrlInput()?.focus();
      return;
    }
    if (!target) {
      setLinkDialogNote(
        linkDialogMode === "place"
          ? "Choose a bookmark to link to."
          : "Enter a web address, or link to a place in this document.",
        true,
      );
      (linkDialogMode === "place" ? linkPlaceSelect() : linkUrlInput())?.focus();
      return;
    }
    await writeLink({ node, start, end, originalText }, target, dialog().tooltip.trim(), dialog().text);
    closeLinkDialog();
  }

  /** Writes a link over `[node, start)..[node, end)` as ONE undoable, gated
   *  action, for both surfaces (the popover and the dialog). Unchanged text sets
   *  the link in place with its ScreenTip; changed text, or a link inserted at a
   *  caret, re-applies text and link together through the rich-run paste op. */
  async function writeLink(
    { node, start, end, originalText }: LinkWriteRange,
    target: string,
    tooltip: string,
    typedText: string,
  ) {
    // At a caret there is no text to link: the address is the text, as in Docs.
    const displayText = start === end && !typedText ? target.replace(/^mailto:/, "") : typedText;
    const textChanged = displayText.length > 0 && displayText !== originalText;
    // Point the model selection at the target range so the shared, gated apply
    // paths (which read the live selection) act on exactly this link.
    ed.selection = { anchor: { node, offset: start }, focus: { node, offset: end } };
    ed.drawSelection();

    if (!textChanged) {
      await ed.runToolbarEdit(() => ed.doc!.setHyperlink(node, start, end, target, tooltip || null));
    } else {
      // Rebuild the range as a single run carrying the first run's formatting plus
      // the new text and href; pasteRichRuns batches InsertText+FormatText+
      // SetHyperlink into one undoable action.
      let base: Record<string, unknown> = {};
      try {
        base = ((JSON.parse(ed.doc!.copyRichRuns(node, start, node, end)) as Record<string, unknown>[] | null) || [])
          .find((run) => !run.paragraphBreak) || {};
      } catch { /* fall back to an unformatted run */ }
      const run = { ...base, text: displayText, href: target, paragraphBreak: false };
      await ed.pasteRichRunsJson(JSON.stringify([run]));
      if (tooltip) ed.setStatus("Link added. Its ScreenTip needs the display text left unchanged.");
    }
  }

  /** Removes the link over the dialog's range (`removeHyperlink`, one gated
   *  undoable action) — the Remove button, shown only when editing. */
  async function removeLinkDialog() {
    if (!ed.doc || !linkDialogCtx) return;
    const { node, start, end } = linkDialogCtx;
    ed.selection = { anchor: { node, offset: start }, focus: { node, offset: end } };
    ed.drawSelection();
    await ed.runToolbarEdit(() => ed.doc!.removeHyperlink(node, start, end));
    closeLinkDialog();
    ed.setStatus("Link removed");
  }

  actions.dialogSubmit = () => void applyLinkDialog();
  actions.dialogMode = (mode) => {
    commit(() => setLinkDialogMode(mode));
    (mode === "place" ? linkPlaceSelect() : linkUrlInput())?.focus();
  };
  // Picking a place is a target choice; clear any stale "enter a URL" error.
  actions.dialogPlace = (value) => {
    setDialog({ place: value });
    setLinkDialogNote("", false);
  };
  actions.dialogField = (field, value) => {
    setDialog(field === "text" ? { text: value } : field === "url" ? { url: value } : { tooltip: value });
    if (dialog().noteError) setLinkDialogNote("", false);
    setDialog({ urlInvalid: null });
  };
  actions.dialogRemove = () => void removeLinkDialog();
  actions.dialogCancel = () => closeLinkDialog();
  actions.dialogKeyDown = (event) => {
    if (event.key === "Enter" && event.target === linkPlaceSelect()) {
      // Enter on the native select would not submit the form; apply explicitly.
      event.preventDefault();
      void applyLinkDialog();
    }
  };

  // ---- Link popover -----------------------------------------------------------
  // The default link surface (`docs/184` D-13, audit DIALOGS-11), Google Docs'
  // shape: anchored under the selection, no scrim, Text and one Link field, the
  // document's bookmarks listed under the field as you type, Apply. Esc, a click
  // outside and Apply all close it and give the caret back to the document.
  // The dialog above is its "More options…", opened in its place with what was
  // typed carried over, for the ScreenTip and the explicit bookmark picker.
  const pop = () => elementOf(scope, "linkPopover");
  const popText = () => elementOf<HTMLInputElement>(scope, "linkPopoverText");
  const popUrl = () => elementOf<HTMLInputElement>(scope, "linkPopoverUrl");
  const popPlaces = () => elementOf(scope, "linkPopoverPlaces");
  /** What the open popover targets; `null` while it is closed. */
  let popCtx: LinkPopoverContext | null = null;
  /** The bookmark row the keyboard is on, or -1. The field keeps DOM focus and
   *  names this row through `aria-activedescendant` (the APG combobox with a
   *  listbox popup), so typing and arrowing never fight over focus. */
  let activePlace = -1;

  function bookmarkNames(): string[] {
    return ed.bookmarkManager?.entries?.().map((entry) => entry.name) ?? [];
  }

  /** The rectangle to hang the popover from: the selection's painted
   *  highlight, else the caret, else the top of the page area. */
  function anchorRect() {
    const boxes = [...ed.pagesEl.querySelectorAll(".overlay .highlight, .overlay .caret")]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 || r.height > 0);
    if (!boxes.length) return ed.pagesEl.getBoundingClientRect();
    const top = Math.min(...boxes.map((r) => r.top));
    const bottom = Math.max(...boxes.map((r) => r.bottom));
    const left = Math.min(...boxes.map((r) => r.left));
    const right = Math.max(...boxes.map((r) => r.right));
    return { top, bottom, left, right, width: right - left, height: bottom - top };
  }

  function placePopover() {
    const el = pop();
    if (!el) return;
    const at = popoverPosition(
      anchorRect(),
      { width: el.offsetWidth, height: el.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
    );
    el.style.left = `${at.left}px`;
    el.style.top = `${at.top}px`;
  }

  /** Validates the Link field. Apply is disabled while it holds nothing that
   *  can be linked; the reason is shown, and the field marked invalid, only once
   *  the reader has typed something (an empty field is not yet an error). */
  function validatePopover() {
    const url = popState().url;
    const resolved = resolveLinkInput(url, { bookmarks: bookmarkNames() });
    const typed = url.trim().length > 0;
    setPop({
      applyDisabled: !resolved.ok,
      invalid: typed && !resolved.ok,
      error: typed && !resolved.ok && resolved.why !== "empty" ? t(`linkPopover.${resolved.why}`) : "",
    });
    return resolved;
  }

  /** The bookmarks matching what is typed, shown while the field reads as a
   *  search (a leading #, or a word with no dot or colon in it). */
  function renderPlaces() {
    const query = popState().url.trim();
    const searching = query.startsWith("#") || (query.length > 0 && !/[.:@/]/.test(query));
    const names = searching ? matchPlaces(bookmarkNames(), query) : [];
    setPop({ places: names, placesHidden: names.length === 0, expanded: names.length > 0 });
    setActivePlace(-1);
  }

  /** Puts the keyboard on bookmark row `index` (-1: on none). */
  function setActivePlace(index: number) {
    const rows = popState().places;
    activePlace = index >= 0 && index < rows.length ? index : -1;
    setPop({ activePlace });
  }

  function hidePlaces() {
    setPop({ placesHidden: true, expanded: false });
    setActivePlace(-1);
  }

  function choosePlace(name: string | undefined) {
    setPop({ url: `#${name}` });
    hidePlaces();
    validatePopover();
    popUrl()?.focus();
  }

  function openLinkPopover({ node, start, end, link = null, text = "" }: LinkDialogArgs) {
    if (!ed.doc) return;
    if (ed.blockMutationInViewing() || ed.blockUntrackedInSuggesting()) return;
    popCtx = { node, start, end, link, originalText: text };
    const selToolbar = elementOf(scope, "selToolbar");
    if (selToolbar) selToolbar.hidden = true; // one floating surface at a time
    commit(() => {
      setPop({
        text,
        url: link ? (link.kind === "internal" ? `#${link.anchor}` : link.url || "") : "",
        removeHidden: !link,
        shown: true,
      });
      renderPlaces();
      validatePopover();
    });
    placePopover();
    // With text already chosen the address is what is missing; at a caret the
    // text is, as in Docs.
    const first = start === end && !text ? popText() : popUrl();
    first?.focus({ preventScroll: true });
    first?.select();
  }

  function closeLinkPopover({ restoreFocus = true }: { restoreFocus?: boolean } = {}) {
    if (!popState().shown) return;
    setPop({ shown: false });
    hidePlaces();
    popCtx = null;
    if (restoreFocus) ed.focusEditorSurface?.();
  }

  async function applyLinkPopover() {
    if (!ed.doc || !popCtx) return;
    const resolved = validatePopover();
    if (!resolved.ok) {
      if (resolved.why === "empty") setPop({ error: t("linkPopover.empty") });
      popUrl()?.focus();
      return;
    }
    const ctx = popCtx;
    const typedText = popState().text;
    closeLinkPopover({ restoreFocus: false });
    await writeLink(ctx, resolved.target, ctx.link?.tooltip ?? "", typedText);
    ed.focusEditorSurface?.();
  }

  actions.popSubmit = () => void applyLinkPopover();
  actions.popText = (value) => setPop({ text: value });
  actions.popUrl = (value) => {
    setPop({ url: value });
    renderPlaces();
    validatePopover();
  };
  // The bookmark list from the keyboard (SKILL §10; WAI-ARIA APG combobox):
  // Up and Down move through the rows while focus stays in the field, Enter
  // or Tab takes the row the keyboard is on, and Esc closes the list before
  // it closes the popover.
  actions.popUrlKeyDown = (event) => {
    const { placesHidden, places } = popState();
    if (placesHidden) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      commit(() => setActivePlace(stepActiveOption(activePlace, places.length, event.key)));
      if (activePlace >= 0) popPlaces()?.children[activePlace]?.scrollIntoView?.({ block: "nearest" });
    } else if ((event.key === "Enter" || event.key === "Tab") && activePlace >= 0) {
      if (event.key === "Enter") event.preventDefault();
      choosePlace(places[activePlace]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      hidePlaces();
    }
  };
  actions.popChoose = (name) => choosePlace(name);
  actions.popRemove = async () => {
    if (!ed.doc || !popCtx) return;
    const { node, start, end } = popCtx;
    closeLinkPopover({ restoreFocus: false });
    ed.selection = { anchor: { node, offset: start }, focus: { node, offset: end } };
    ed.drawSelection();
    await ed.runToolbarEdit(() => ed.doc!.removeHyperlink(node, start, end));
    ed.focusEditorSurface?.();
  };
  // More options: the dialog takes the popover's place, with what was typed.
  actions.popMore = () => {
    if (!popCtx) return;
    const { node, start, end, link } = popCtx;
    const typed = popState().url.trim();
    const resolved = resolveLinkInput(typed, { bookmarks: bookmarkNames() });
    const carried: LinkDialogLink | null = resolved.ok
      ? resolved.kind === "place"
        ? { kind: "internal", anchor: resolved.target.slice(1), tooltip: link?.tooltip }
        : { kind: "external", url: resolved.target, tooltip: link?.tooltip }
      : typed
        ? { kind: "external", url: typed, tooltip: link?.tooltip }
        : link;
    const text = popState().text;
    closeLinkPopover({ restoreFocus: false });
    // A fresh insert carried over is still an insert: no Remove, "Insert link".
    openLinkModal({ node, start, end, link: carried, text, editing: !!link });
  };
  actions.popKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeLinkPopover();
    }
  };
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (popState().shown && !pop()?.contains(event.target as Node | null)) closeLinkPopover({ restoreFocus: false });
    },
    { signal: scope.signal },
  );
  ed.viewportEl?.addEventListener("scroll", () => popState().shown && placePopover(), { passive: true });
  window.addEventListener("resize", () => popState().shown && placePopover(), { signal: scope.signal });

  /** Every route to a link opens the popover first; without its markup (an
   *  embed that strips it) the dialog still works on its own. */
  function openLinkDialog(args: LinkDialogArgs) {
    if (pop()) openLinkPopover(args);
    else openLinkModal(args);
  }

  return { openLinkDialog, openLinkModal };
}
