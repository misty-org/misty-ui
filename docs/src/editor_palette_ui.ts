// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The command palette's surface: the filtered list, the selection in it,
// running a command by row or by id, and the keyboard that opens it. The
// registry it lists is `editor_palette.mjs`. Moved out of `main.js`
// unchanged (docs/177); it reaches the rest of the editor only through `ed`.
import { formatShortcut } from "./keyboard";
import { chordCommand } from "./keymap";
import { defineModal } from "./modal";
import { editorSignal } from "./dom_root";
import { reflectControl } from "./control_state";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

/** One row the palette lists, as `editor_palette` builds it. */
export interface EditorPaletteUiCommand {
  id: string;
  label: string;
  group?: string;
  kw?: string;
  shortcut?: string;
  enabled?: boolean | null;
  disabledReason?: string;
  run(arg?: unknown): unknown;
}

/** One row of the palette's list, as it renders. */
export interface PaletteRow {
  id: string;
  label: string;
  hint: string;
  disabled: boolean;
  title: string | null;
  shortcut: string | null;
}

/** What the command palette renders: the query as typed, the filtered rows (null until it first opens), and the
 *  selected row. */
export const paletteSlice = defineSlice("palette", () => ({
  value: "",
  rows: null as readonly PaletteRow[] | null,
  sel: 0,
}));

/** The palette's own handlers, for its component. */
export const paletteLocal = defineLocal("palette", () => ({
  input: null as ((value: string) => void) | null,
  keydown: null as ((event: KeyboardEvent) => void) | null,
  hover: null as ((index: number) => void) | null,
  run: null as ((index: number) => void) | null,
}));

/** The ref name of the palette's row at `index`. */
export function paletteRowRef(index: number): string {
  return `cmdOption:${index}`;
}

/** What the command palette's surface reads and calls on the editor context. */
export interface EditorPaletteUiEd {
  pagesEl: HTMLElement;
  searchTrigger: HTMLElement | null;
  EDITOR_KEYBOARD_PLATFORM: string;
  buildCommands(): EditorPaletteUiCommand[];
  editorCommands(options: { surface: string }): EditorPaletteUiCommand[];
  closeFilePage(): void;
  closeAppMenu(): void;
  setStatus(text: string, kind?: string): void;
  isInteractiveChromeTarget(target: EventTarget | null): boolean;
  eventTargetsEditor(event: KeyboardEvent): boolean;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createPaletteUi(ed: EditorPaletteUiEd, scope: DocsScope = currentScope()) {
  let cmdMatches: EditorPaletteUiCommand[] = [];
  let cmdSel = 0;

  function renderCommands(query: string) {
    const q = query.trim().toLowerCase();
    const all = ed.buildCommands();
    cmdMatches = q
      ? all.filter((c) => `${c.label} ${c.group} ${c.kw} ${c.shortcut ?? ""}`.toLowerCase().includes(q))
      : all;
    cmdSel = cmdMatches.findIndex((command) => command.enabled !== false);
    const rows = cmdMatches.map((c): PaletteRow => ({
      id: c.id,
      label: c.label,
      // The hint column shows the disabled reason when unavailable, else the
      // command's keyboard shortcut when it has one (so the palette teaches the
      // shortcut), else its group.
      hint: String(c.enabled === false ? c.disabledReason : (formatShortcut(c.shortcut) || c.group)),
      disabled: c.enabled === false,
      title: c.enabled === false && c.disabledReason ? c.disabledReason : null,
      // The shortcut, separately from the hint TEXT. The hint box holds a chord, a
      // group name or a refusal reason depending on state, so a test reading it
      // cannot tell "has a chord" from "has a group" — and a reachability guard
      // that counts a group name as a keyboard surface passes for every command
      // there is, which is the green-but-worthless guard this repo keeps catching.
      shortcut: c.shortcut ? formatShortcut(c.shortcut) : null,
    }));
    commit(() => paletteSlice.set(scope, { value: query, rows, sel: cmdSel }));
    if (!cmdMatches.length) return;
    reflectCmdSel();
  }

  function setCmdSel(i: number) {
    if (i < 0 || cmdMatches[i]?.enabled === false) return;
    cmdSel = i;
    reflectCmdSel();
  }

  /** Publishes the current selection to both channels: the `.sel` class the eye
   *  reads, and the `aria-selected` / `aria-activedescendant` pair a screen reader
   *  reads. Arrowing used to move only the class, so the palette said nothing
   *  while the highlight travelled and Enter ran whatever happened to be under
   *  it. The option's own text carries the hint column, so a disabled command
   *  announces its reason with its name. */
  function reflectCmdSel() {
    commit(() => paletteSlice.set(scope, { sel: cmdSel }));
    elementOf(scope, paletteRowRef(cmdSel))?.scrollIntoView({ block: "nearest" });
  }

  function moveCmdSelection(direction: number) {
    if (!cmdMatches.some((command) => command.enabled !== false)) return;
    let index = cmdSel;
    for (let count = 0; count < cmdMatches.length; count++) {
      index = (index + direction + cmdMatches.length) % cmdMatches.length;
      if (cmdMatches[index].enabled !== false) {
        setCmdSel(index);
        return;
      }
    }
  }

  function runCommand(i: number) {
    const cmd = cmdMatches[i];
    if (!cmd || cmd.enabled === false) return;
    closeCmd();
    // From the File page's PANE there is no modal for `closeCmd` to close, so
    // the command ran with the page still over the document. No-op when closed.
    ed.closeFilePage();
    cmd.run();
  }

  // The palette is modal too — it takes the keyboard and dims the app behind it —
  // so it joins the same stack rather than keeping a fourth dismissal contract.
  // It brings its own Arrow/Enter handling on #cmdInput; the primitive only owns
  // Escape, Tab containment and the shortcut lock.
  const cmdModal = defineModal("cmdPalette", {
    initialFocus: () => elementOf(scope, "cmdInput"),
    fallbackFocus: () => ed.pagesEl,
    // A shortcut that opens a surface must also close it; the lock would
    // otherwise swallow the second ⌘⇧P and strand the palette open.
    toggleChord: (event: KeyboardEvent) => (event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "p",
    onClose: () => reflectControl(ed.searchTrigger, { expanded: false }, scope),
  }, scope);

  function openCmd() {
    ed.closeAppMenu();
    renderCommands("");
    reflectControl(ed.searchTrigger, { expanded: true }, scope);
    cmdModal.open();
  }
  function closeCmd() {
    cmdModal.close();
  }

  const palette = paletteLocal(scope);
  palette.input = (value: string) => renderCommands(value);
  palette.keydown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveCmdSelection(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveCmdSelection(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCommand(cmdSel);
    }
  };
  palette.hover = (i: number) => setCmdSel(i);
  palette.run = (i: number) => runCommand(i);
  /** Runs the command `id` names, or says why it cannot run.
   *
   *  A chord that exists and does nothing is a dead control (SKILL.md §10), so a
   *  shortcut whose command is unavailable refuses OUT LOUD with the same reason
   *  the ribbon button and the menu row give — and since `109` UX-017 that reason
   *  is perceivable at phone widths and to a screen reader too. Returns false only
   *  when no such command exists in the current state, which is how a chord whose
   *  command needs a document (⌘S) still falls through to the browser when nothing
   *  is open, exactly as it did before.
   *
   *  Cost: one `editorCommands()` build per chord press. That is the same build the
   *  command palette already performs on EVERY keystroke typed into its input
   *  (`renderCommands` → `buildCommands`), so this is an accepted cost on an
   *  existing path rather than a new one — but it is not O(1): `documentHasObjects`
   *  inside the build calls `objectOrder()` and parses it, which is O(objects).
   *  That is pre-existing and worth its own row; it is not introduced here.
   */
  function runCommandById(id: string) {
    const command = ed.editorCommands({ surface: "palette" }).find((c) => c.id === id);
    if (!command) return false;
    if (command.enabled === false) {
      ed.setStatus(command.disabledReason ?? "That command is not available right now", "error");
      return true;
    }
    command.run();
    return true;
  }

  // THE dispatcher: the one place a keyboard chord becomes a command (`109`
  // UX-006). It replaces four separate `keydown` handlers that each carried their
  // own hand-written if-chain, which is why the editor could advertise a chord it
  // had never bound and bind one it advertised nowhere.
  //
  // No modal check here, and none is needed: `modal.mjs` already swallows
  // application chords in the capture phase while a dialog is open, with an
  // allowlist for text-editing chords and a `toggleChord` escape hatch. That is
  // ONLYOFFICE's `common/main/lib/util/Shortcuts.js:96-107` suspend/resume, with
  // the two refinements their version lacks.
  //
  // `stopImmediatePropagation` once a chord is claimed, because a chord the table
  // owns must not also be read by anything else — that is what made ⌘⌥⏎ need it by
  // hand, or it would both decide a tracked change and insert a paragraph. Every
  // other document-level `keydown` listener in this file is Escape-only or
  // popover-only, so nothing legitimate is cut off.
  document.addEventListener("keydown", (e) => {
    const id = chordCommand(e, ed.EDITOR_KEYBOARD_PLATFORM, {
      inEditor: !ed.isInteractiveChromeTarget(e.target) && ed.eventTargetsEditor(e),
    });
    if (!id) return;
    // The palette is the one command that toggles: its own chord has to close it
    // as well as open it.
    if (id === "help.commands" && cmdModal.isOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeCmd();
      return;
    }
    if (!runCommandById(id)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { signal: editorSignal() });
  // Visible entry point for the palette (doc 69 §1.4.1): the shortcut already
  // worked, it just had no on-screen affordance to discover it.
  ed.searchTrigger?.addEventListener("click", () => openCmd());
  return { openCmd, renderCommands };
}
