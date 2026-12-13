// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Find and replace: the panel's controls, the match scan over the engine's
// paragraph text, Replace / Replace all, and the Find session that refines as
// you type (TA-03, TA-04). Moved out of `main.js` unchanged (docs/177); it
// reaches the rest of the editor only through the context `ed`.
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import { matchWithinScope, positionComparator } from "./find_scope";
import { createFindSession } from "./find_session";
import { byteOffsetToStringIndex, isWholeWordAt } from "./text_rules";
import { compileFindPattern, expandReplacement, regexMatches } from "./find_regex";
import { t } from "./i18n";

export interface FindPosition {
  node: string;
  offset: number;
}

export interface FindSelection {
  anchor: FindPosition;
  focus: FindPosition;
}

export interface FindMatch {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
  text?: string;
  index?: number;
}

export interface FindScope {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
}

export interface EditorFindEd {
  readonly doc: WasmDocument | null;
  selection: FindSelection | null;
  readonly documentEpoch: number;
  readonly currentRevision: number;
  caretIsImplicit(): boolean;
  place(flat: Int32Array | number[], kind: string): unknown;
  paintOverlayLayer(): void;
  hasRange(): boolean | null;
  drawSelection(): void;
  scrollFindMatchIntoView(): void;
  blockUntrackedInSuggesting(): boolean;
  runEdit(edit: () => EditResult): Promise<unknown>;
  focusEditorSurface(): void;
}

/** What the Find and replace panel renders: whether it shows, its two fields, its four options, and the status
 *  line beside the query with whether it reads as a miss (`aria-invalid` on the query field). */
export const findSlice = defineSlice("find", () => ({
  shown: false,
  find: "",
  replace: "",
  matchCase: false,
  wholeWord: false,
  inSelection: false,
  regex: false,
  status: "",
  miss: false,
  invalid: false,
}));

export type FindOption = "matchCase" | "wholeWord" | "inSelection" | "regex";

/** The panel's handlers, installed by `createFind`, for `ui/FindPanel.tsx`. */
export const findActions = defineLocal("findActions", () => ({
  findInput: null as ((value: string) => void) | null,
  replaceInput: null as ((value: string) => void) | null,
  findFocus: null as (() => void) | null,
  option: null as ((option: FindOption, checked: boolean) => void) | null,
  findKeyDown: null as ((event: KeyboardEvent) => void) | null,
  replaceKeyDown: null as ((event: KeyboardEvent) => void) | null,
  prev: null as (() => void) | null,
  next: null as (() => void) | null,
  replaceOne: null as (() => void) | null,
  replaceAll: null as (() => void) | null,
  close: null as (() => void) | null,
}));

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createFind(ed: EditorFindEd) {
  const scope = currentScope();
  const findBtn = elementOf<HTMLButtonElement>(scope, "findBtn")!;
  const state = () => findSlice.get(scope);
  const set = (patch: Partial<ReturnType<typeof state>>) => findSlice.set(scope, patch);
  const findInput = {
    get value() { return state().find; },
    set value(value: string) { set({ find: value }); },
  };
  const replaceInput = { get value() { return state().replace; } };
  const findCase = { get checked() { return state().matchCase; } };
  const findWholeWord = { get checked() { return state().wholeWord; } };
  const findSelection = { get checked() { return state().inSelection; } };
  // `docs/153` shell.find-regex: the pattern runs in the page over the engine's
  // paragraph text (`find_regex.mjs`); the literal path below is unchanged.
  const findRegex = { get checked() { return state().regex; } };
  let findScope: FindScope | null = null;
  /** The searchable text, parsed once per document state: a scan is
   *  O(document) and typing a pattern rescans on every keystroke. */
  let searchable: { key: string | null; paragraphs: Array<[string, string]> } = { key: null, paragraphs: [] };
  /** The last pattern the scan compiled, for Replace to expand groups with. */
  let lastPattern: RegExp | null = null;
  /** Why the current pattern does not compile, or null. */
  let patternError: string | null = null;
  const findSession = createFindSession({
    getDoc: () => ed.doc,
    getSelection: () => ed.selection,
    isImplicit: () => ed.caretIsImplicit(),
    place: (flat: Int32Array | number[], kind: string) => ed.place(flat, kind),
    revisionKey: () => `${ed.documentEpoch}:${ed.currentRevision}`,
    active: () => state().shown,
    repaint: () => ed.paintOverlayLayer(),
    // The highlight only: the status line keeps what the last action said ("Replaced 4").
    rescan: () => findSession.show(scanAllMatches(findInput.value, findCase.checked, findWholeWord.checked)),
  });

  // ---- Find / replace ---------------------------------------------------------
  const FIND_SCAN_CAP = 5000;

  function setFindStatus(text: string, miss = false) {
    // No match is an error state of the field, in colour and to assistive
    // technology (audit CRITIC-07), not only a word beside it.
    set({ status: text, miss, invalid: miss });
  }

  const findParagraphTextCache = new Map<string, string>();

  function paragraphTextForFind(node: string): string {
    if (!findParagraphTextCache.has(node)) {
      const length = ed.doc!.paragraphLength(node);
      findParagraphTextCache.set(node, ed.doc!.copyText(node, 0, node, length));
    }
    return findParagraphTextCache.get(node)!;
  }

  /** Whether an engine match stands alone as a word — the "Whole word" option.
   *  The paragraph text comes from the engine; the boundary rule itself is
   *  `isWholeWordAt`, which is pure and unit-tested. */
  function isWholeWordMatch(match: FindMatch): boolean {
    const text = paragraphTextForFind(match.startNode);
    return isWholeWordAt(
      text,
      byteOffsetToStringIndex(text, match.startOffset),
      byteOffsetToStringIndex(text, match.endOffset),
    );
  }

  function clearFindParagraphCache() {
    findParagraphTextCache.clear();
  }

  // Capture the current selection as an ordered scope for "find in selection".
  // selectionEdge(...false) is the document-order start, (...true) the end. We
  // copy the values out and free the WASM handles immediately. Returns null when
  // there is no non-empty range to scope to.
  function captureFindScope(): FindScope | null {
    if (!ed.selection || !ed.hasRange()) return null;
    const { anchor, focus } = ed.selection;
    const s = ed.doc!.selectionEdge(anchor.node, anchor.offset, focus.node, focus.offset, false);
    const e = ed.doc!.selectionEdge(anchor.node, anchor.offset, focus.node, focus.offset, true);
    const scope = {
      startNode: s.node,
      startOffset: s.offset,
      endNode: e.node,
      endOffset: e.offset,
    };
    s.free();
    e.free();
    return scope;
  }

  // True iff position (aNode:aOff) <= position (bNode:bOff) in document order.
  // Same node compares offsets with no WASM call; otherwise selectionEdge(...false)
  // returns whichever endpoint is earlier, and since the two nodes differ the
  // returned node uniquely identifies which one that is.

  // A find match spans a single paragraph, so match.startNode === match.endNode.
  // Accept iff [match.startOffset .. match.endOffset] on that node lies within the
  // ordered scope [scopeStart .. scopeEnd]. Boundary-node matches (the common
  // single-paragraph case and the first/last paragraph of a multi-paragraph
  // scope) resolve with zero extra WASM calls; only genuinely-interior nodes need
  // the two order tests.
  function matchInFindSelection(match: FindMatch): boolean {
    if (!findSelection.checked) return true;
    if (!findScope) return false;
    return matchWithinScope(match, findScope, positionComparator(ed.doc!));
  }

  /** Scans every match in document order, starting from the top, up to
   * FIND_SCAN_CAP — bounded like every other pagination/parse loop in this
   * codebase, since findText wraps around and would otherwise loop forever.
   * Once every match has been visited once, the engine's wrap fallback can
   * re-surface *any* earlier match (not necessarily the first one), so
   * termination checks membership in every key seen so far, not just the
   * first — comparing only to the first match's key under-counts (it can
   * oscillate between two later matches forever without ever revisiting the
   * exact first one). */
  function scanAllMatches(query: string, matchCase: boolean, wholeWord = false): FindMatch[] {
    const matches: FindMatch[] = [];
    if (!ed.doc || !query) return matches;
    if (findRegex?.checked) return scanRegexMatches(query, matchCase, wholeWord);
    const first = ed.doc.firstPosition();
    let node = first.node;
    let offset = first.offset;
    first.free();
    const seen = new Set<string>();
    for (let i = 0; i < FIND_SCAN_CAP; i++) {
      const match = ed.doc.findText(query, node, offset, true, matchCase);
      if (!match.found) {
        match.free();
        break;
      }
      const key = `${match.startNode}:${match.startOffset}`;
      if (seen.has(key)) {
        match.free();
        break;
      }
      seen.add(key);
      const candidate = {
        startNode: match.startNode,
        startOffset: match.startOffset,
        endNode: match.endNode,
        endOffset: match.endOffset,
      };
      if ((!wholeWord || isWholeWordMatch(candidate)) && matchInFindSelection(candidate)) {
        matches.push(candidate);
      }
      node = match.endNode;
      offset = match.endOffset;
      match.free();
    }
    return matches;
  }

  /** The regular-expression scan (`docs/153` shell.find-regex). An invalid
   *  pattern is shown inline (`aria-invalid` on the field, the reason in the
   *  status line) and finds nothing; it never throws while the person is still
   *  typing it. The selection scope applies exactly as it does to a literal. */
  function scanRegexMatches(query: string, matchCase: boolean, wholeWord: boolean): FindMatch[] {
    const compiled = compileFindPattern(query, { matchCase, wholeWord });
    const regex = (compiled as { regex?: RegExp }).regex;
    if (!regex) {
      lastPattern = null;
      set({ invalid: true });
      patternError = (compiled as { error?: string }).error ?? null;
      return [];
    }
    set({ invalid: false });
    patternError = null;
    lastPattern = regex;
    const key = `${ed.documentEpoch}:${ed.currentRevision}`;
    if (searchable.key !== key) {
      searchable = { key, paragraphs: JSON.parse(ed.doc!.searchableText()) as Array<[string, string]> };
    }
    return (regexMatches(searchable.paragraphs, regex, FIND_SCAN_CAP) as FindMatch[]).filter(matchInFindSelection);
  }

  /** The text the current match is replaced with: the field as typed, or, for
   *  a pattern, with its groups expanded for THIS match. */
  function replacementFor(match: FindMatch | null): string {
    if (!findRegex?.checked || !lastPattern || !match?.text) return replaceInput.value;
    return expandReplacement(lastPattern, match as { text: string; index: number }, replaceInput.value);
  }

  /** Publishes the match list to the highlight and states "n of N". An untouched
   *  load-time caret is not a place the user searched from, so a document whose
   *  first characters are the query reports "N matches", not "1 of N". */
  function updateFindStatus(matches: FindMatch[] = scanAllMatches(findInput.value, findCase.checked, findWholeWord.checked)) {
    const idx = findSession.show(matches);
    if (!findRegex?.checked) {
      set({ invalid: false });
      patternError = null;
    }
    if (!findInput.value) setFindStatus("");
    else if (patternError !== null) setFindStatus(t("findPanel.regexInvalid", { reason: patternError }), true);
    else if (!matches.length) setFindStatus("No match", true);
    else setFindStatus(matches.length === 1 ? "1 match" : idx >= 0 ? `${idx + 1} of ${matches.length}` : `${matches.length} matches`);
  }

  function selectedPlainText(): string {
    if (!ed.selection) return "";
    const { anchor, focus } = ed.selection;
    if (anchor.node === focus.node && anchor.offset === focus.offset) return "";
    return ed.doc!.copyText(anchor.node, anchor.offset, focus.node, focus.offset);
  }

  function queryMatchesSelection(): boolean {
    const query = findInput.value;
    if (!query) return false;
    if (findRegex?.checked) return currentRegexMatch() !== null;
    const selected = selectedPlainText();
    if (!selected.includes("\n")) {
      return findCase.checked
        ? selected === query
        : selected.toLocaleLowerCase() === query.toLocaleLowerCase();
    }
    return false;
  }

  /** The pattern match the selection is exactly on, or null. */
  function currentRegexMatch(): FindMatch | null {
    if (!ed.selection) return null;
    const { anchor, focus } = ed.selection;
    const matches = scanAllMatches(findInput.value, findCase.checked, findWholeWord.checked);
    return (
      matches.find(
        (m) =>
          m.startNode === anchor.node && m.startOffset === anchor.offset &&
          m.endNode === focus.node && m.endOffset === focus.offset,
      ) ?? null
    );
  }

  function selectTextMatch(match: (FindMatch & { found?: boolean }) | undefined, matches: FindMatch[]): boolean {
    if (!match || match.found === false) {
      setFindStatus("No match", true);
      return false;
    }
    ed.selection = {
      anchor: { node: match.startNode, offset: match.startOffset },
      focus: { node: match.endNode, offset: match.endOffset },
    };
    updateFindStatus(matches); // before the repaint, so it paints this match as current
    ed.drawSelection();
    // Deliberately does NOT call focusEditorSurface(): this runs on every
    // keystroke while live-searching (findInput's "input" listener), and
    // stealing focus back to the canvas mid-typing sent subsequent keystrokes
    // to the document instead of the find box. Focus returns to the canvas
    // only when the panel actually closes (closeFind).
    ed.scrollFindMatchIntoView();
    return true;
  }

  /** One Find step. `incremental` (the query was typed) re-searches from the
   *  session's anchor and never advances; otherwise Next/Previous step from the
   *  current match, or from the caret (`find_session.mjs`, TA-03). */
  function findFromSelection(forward: boolean, incremental = false): boolean {
    const matches = ed.doc && findInput.value ? scanAllMatches(findInput.value, findCase.checked, findWholeWord.checked) : [];
    if (!matches.length) {
      updateFindStatus(matches);
      return false;
    }
    return selectTextMatch(matches[findSession.pick(matches, forward, incremental)], matches);
  }

  async function replaceCurrentMatch() {
    if (!ed.doc || !findInput.value) return;
    if (ed.blockUntrackedInSuggesting()) return;
    if (!queryMatchesSelection()) {
      findFromSelection(true);
      return;
    }
    const { anchor, focus } = ed.selection!;
    const text = findRegex?.checked ? replacementFor(currentRegexMatch()) : replaceInput.value;
    await ed.runEdit(() =>
      ed.doc!.replaceSelection(anchor.node, anchor.offset, focus.node, focus.offset, text),
    );
    findFromSelection(true);
  }

  /** Replaces every match in document order. Each iteration re-finds from just
   * past the previous replacement (not from the top), so a replacement text
   * that itself contains the query (e.g. "cat" -> "cats") can never re-match
   * what was just inserted and loop forever; FIND_SCAN_CAP is a bounded
   * backstop regardless. */
  async function replaceAllMatches() {
    if (!ed.doc || !findInput.value) return;
    if (ed.blockUntrackedInSuggesting()) return;
    const replacement = replaceInput.value;
    // Collect every match (honoring case / whole-word / selection scope) in
    // document order, then replace them ALL as ONE undoable action — Word and
    // Google Docs undo a Replace All in a single step. The ranges are passed in
    // DESCENDING document order (reverse of the scan) so applying each replacement
    // never shifts an earlier, not-yet-applied match's offsets.
    const matches = scanAllMatches(findInput.value, findCase.checked, findWholeWord.checked);
    if (!matches.length) {
      setFindStatus("No match", true);
      return;
    }
    const ordered = matches.slice().reverse();
    // A pattern's replacement differs per match (a group reference), so each
    // range carries its own text, still as ONE undoable action.
    if (findRegex?.checked) {
      await ed.runEdit(() =>
        ed.doc!.replaceRangesEach(
          ordered.map((m) => m.startNode),
          Uint32Array.from(ordered.map((m) => m.startOffset)),
          ordered.map((m) => m.endNode),
          Uint32Array.from(ordered.map((m) => m.endOffset)),
          ordered.map((m) => replacementFor(m)),
        ),
      );
      setFindStatus(`Replaced ${matches.length}`);
      return;
    }
    await ed.runEdit(() =>
      ed.doc!.replaceRanges(
        ordered.map((m) => m.startNode),
        Uint32Array.from(ordered.map((m) => m.startOffset)),
        ordered.map((m) => m.endNode),
        Uint32Array.from(ordered.map((m) => m.endOffset)),
        replacement,
      ),
    );
    setFindStatus(`Replaced ${matches.length}`);
  }

  function onSelectionOption() {
    if (findSelection.checked) {
      findScope = captureFindScope();
    } else {
      findScope = null;
    }
    updateFindStatus();
  }

  function openFind({ replace = false }: { replace?: boolean } = {}) {
    if (!ed.doc) return;
    commit(() => {
      set({ shown: true });
      if (findSelection.checked) onSelectionOption();
      const selected = selectedPlainText();
      if (selected && !selected.includes("\n") && selected.length <= 80) findInput.value = selected;
      updateFindStatus();
    });
    // ⌘H lands on the replacement once there is a query to replace (VS Code's rule; Word's Replace tab).
    const field = elementOf<HTMLInputElement>(scope, replace && findInput.value ? "replaceInput" : "findInput");
    field?.focus();
    field?.select();
  }

  function closeFind() {
    set({ shown: false });
    findSession.clear();
    ed.focusEditorSurface();
  }

  const actions = findActions(scope);
  actions.findInput = (value) => {
    findInput.value = value;
    if (findInput.value) findFromSelection(true, true); // refine from the anchor, never advance (TA-03)
    else updateFindStatus();
  };
  actions.replaceInput = (value) => set({ replace: value });
  actions.findFocus = () => findSession.anchorHere();
  actions.option = (option, checked) => {
    const patch: Partial<ReturnType<typeof state>> = {};
    patch[option] = checked;
    set(patch);
    if (option === "inSelection") onSelectionOption();
    else updateFindStatus();
    if (option === "matchCase") findFromSelection(true, true);
  };
  actions.findKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      findFromSelection(!e.shiftKey);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeFind();
    }
  };
  actions.replaceKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      replaceCurrentMatch();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeFind();
    }
  };
  // The find bar's five buttons, looked up where they are USED: one listener each,
  // and five names in the widest scope in the product for them.
  actions.prev = () => findFromSelection(false);
  actions.next = () => findFromSelection(true);
  actions.replaceOne = replaceCurrentMatch;
  actions.replaceAll = replaceAllMatches;
  actions.close = closeFind;
  findBtn.addEventListener("click", () => openFind());
  return { clearFindParagraphCache, findBtn, findSession, openFind };
}
