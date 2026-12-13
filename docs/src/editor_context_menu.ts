// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The context-aware editor menu: what a right-click on text, a table, a
// revision or an object offers, built from the command registry. Moved out of
// `main.js` unchanged (docs/177); it reaches the rest of the editor only
// through the context `ed`.
import type { EditResult, ObjectHitPayload, WasmDocument } from "../pkg/casual_doc_wasm";
import { mayDecideReview, reviewDecisionRefusal } from "./review_authority";
import { buildObjectContextCommands, type ObjectMenuCommand } from "./object_context_menu";
// Own line (anti-conflict): the right-click presentation of the object tree.
import { compactObjectMenu } from "./object_context_menu";
import { pictureToolCommands } from "./picture_tools";
import { createObjectAlign } from "./object_align";
import { outlineStyleCommands, readOutlineStyle } from "./shape_outline_style";
import { gradientCommands } from "./shape_gradient";
// Own line (anti-conflict): Shadow and More layout options (`docs/153`).
import { createShadowOptionsDialog, readShadow, shadowCommands } from "./shape_shadow";
import { createLayoutOptionsDialog, layoutOptionsCommand, readLayoutOptions } from "./object_layout_options";
import { registerModal } from "./modal";
import { downloadBytes } from "./save_formats";
import { editRefusalMessage } from "./edit_errors";
import { formatShortcut } from "./keyboard";
import { spellingContextCommands } from "./spell_check";
import { shortcutForCommand } from "./keymap";
import { POSITION_PRESETS, ROTATE_CHOICES, WRAP_CHOICES, Z_ORDER_CHOICES, activeWrapChoice, positionAvailability, wrapAvailability } from "./object_arrange";
import type { ArrangeState } from "./object_arrange_commands";
import { t } from "./i18n";
import { followExternalTarget } from "./link_targets";
import { tableToolCommands as buildTableToolCommands } from "./table_commands";
import { tableBordersDialog } from "./table_borders_dialog";
import { tableTools } from "./table_tools";
import { currentScope, elementOf } from "./scope";

export interface EditorContextMenuPosition {
  node: string;
  offset: number;
}

export interface EditorContextMenuSelection {
  anchor: EditorContextMenuPosition;
  focus: EditorContextMenuPosition;
}

export interface EditorContextMenuRunEditOptions {
  typing?: boolean;
  text?: boolean;
  gate?: boolean;
  keepView?: boolean;
  keepSelection?: boolean;
}

export interface EditorContextMenuPage {
  pageNumber: number;
}

export interface EditorContextMenuRange {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
}

export interface EditorContextMenuLink extends EditorContextMenuRange {
  kind: string;
  url?: string | null;
  targetNode?: string | null;
  targetOffset?: number | null;
}

export interface EditorContextMenuComment {
  [key: string]: unknown;
  id: string;
  anchor?: { node?: string; start?: unknown; end?: unknown } | null;
}

export interface EditorContextMenuRevision {
  id?: string | number;
  anchor?: { node?: string; start?: unknown; end?: unknown } | null;
  [key: string]: unknown;
  kind?: string;
  groupId?: string | null;
  movePair?: { fromStart?: string | null; toStart?: string | null } | null;
}

export interface EditorContextMenuReviewData {
  comments?: EditorContextMenuComment[];
  revisions?: EditorContextMenuRevision[];
}

export interface EditorContextMenuTableInfo {
  found: true;
  regular: boolean;
  merged: boolean;
  rowHeightRule: string;
  table: string;
  column: number;
}

export type EditorContextMenuMisspelling = Parameters<typeof spellingContextCommands>[0];

export type EditorTextContext = {
  surface: "context";
  anchor: EditorContextMenuPosition;
  link: EditorContextMenuLink | null;
  comment: EditorContextMenuComment | null;
  revision: EditorContextMenuRevision | null;
  table: EditorContextMenuTableInfo | null;
  listKind: string;
  hasRange: boolean;
  misspelling: EditorContextMenuMisspelling | null;
  sameParagraphRange: boolean;
  suggesting: boolean;
};

export interface EditorObjectRef {
  root: string;
}

export interface EditorObjectContext {
  surface: "object";
  node: string;
  ref: EditorObjectRef;
  kind: string;
  anchored: boolean;
  [capability: string]: unknown;
}

export type EditorMenuContext = EditorTextContext | EditorObjectContext;

export interface EditorContextCommand {
  id: string;
  label: string;
  group?: string;
  icon?: string;
  shortcut?: ReturnType<typeof shortcutForCommand>;
  enabled?: boolean;
  disabledReason?: string;
  visible?: boolean;
  danger?: boolean;
  contextMenu?: boolean;
  submenu?: EditorContextCommand[];
  run?: () => unknown;
}

export type EditorArrangeState = ArrangeState & { wrap?: string };

export interface EditorContextMenuEd {
  doc: WasmDocument | null;
  selection: EditorContextMenuSelection | null;
  pages: EditorContextMenuPage[];
  pagesEl: HTMLElement;
  reviewMode: string;
  HOST_CAPS: Parameters<typeof mayDecideReview>[0];
  EDITOR_KEYBOARD_PLATFORM: Parameters<typeof shortcutForCommand>[1];
  SESSION: { sentenceFor(raw: string): string };
  SHAPE_MENU_COLORS: string[];
  containerCanEdit: boolean;
  readOnlyReason: string;
  tableBtn: HTMLElement;
  objectSelection: { node: string; mode?: string; ref: EditorObjectRef } | null;
  spellChecker: {
    misspellingAt(anchor: EditorContextMenuPosition): EditorContextMenuMisspelling | null;
    suggestions(misspelling: EditorContextMenuMisspelling): Parameters<typeof spellingContextCommands>[1];
    ignoreOnce(flagged: unknown): unknown;
    ignoreAll(word: string): unknown;
    ignoreRule(rule: string): unknown;
  };
  tableRange: {
    selectMode(node: string, mode: string): string | null | undefined;
    announce(): void;
    descriptor(): ReturnType<Parameters<typeof buildTableToolCommands>[1]["tableSelection"]>;
    clear(): void;
  };
  tableChrome: { stepCaretBand(node: string | undefined, pages: EditorContextMenuPage[], axis: string, sign: number): unknown };
  tableGutter: { moveBand(node: string | undefined, axis: string, sign: number): unknown };
  tocCommands: { fields: { count: number }; update: { open(): void }; remove: { run(): Promise<unknown> } };
  imageText: { atCaret(): unknown; commands(text: unknown): EditorContextCommand[] };
  contentControls: { atCaret(): unknown; openFill(): void; openProperties(): void; remove(): Promise<unknown> };
  objectArrange: {
    candidates(): string[];
    zOrderAvailability(state: EditorArrangeState): { enabled: boolean; reason: string | null };
    groupability(): { can: boolean; reason: string };
    applyPosition(preset: (typeof POSITION_PRESETS)[number]): unknown;
    setZOrder(value: (typeof Z_ORDER_CHOICES)[number]["value"]): unknown;
    group(): Promise<unknown>;
    ungroup(): Promise<unknown>;
    rotate(value: (typeof ROTATE_CHOICES)[number]["value"]): unknown;
    addText(): Promise<unknown>;
  };
  objectInsert: { editPoints: { toggle(): unknown } };
  chartSurface: { commandsFor(): readonly unknown[] };
  pictureReplace: { choose(): unknown };
  keyboardObjectMove: { begin(fromKeyboard: boolean): unknown };
  hasRange(): boolean | null;
  scaleOf(page: EditorContextMenuPage): { rect: DOMRect; sx: number; sy: number };
  readReviewData(doc: WasmDocument): EditorContextMenuReviewData;
  revisionRange(item: EditorContextMenuRevision): EditorContextMenuRange | null;
  setStatus(text: string, kind?: string, opts?: { timeout?: number }): void;
  runEdit(thunk: () => EditResult, opts?: EditorContextMenuRunEditOptions): Promise<boolean>;
  runToolbarEdit(
    thunk: (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult,
    opts?: { paragraphLevel?: boolean },
  ): unknown;
  runNodeEdit(thunk: () => EditResult): unknown;
  drawSelection(): void;
  focusEditorSurface(): void;
  scrollCaretIntoView(where?: string): void;
  openLinkDialog(request: { node: string; start: number; end: number; link: EditorContextMenuLink; text: string }): void;
  toggleSplitCellDialog(open: boolean): void;
  selectRibbonTab(tab: string): void;
  toggleTableProperties(open: boolean): void;
  editorCommands(context: EditorTextContext): EditorContextCommand[];
  replaceMisspelling: Parameters<typeof spellingContextCommands>[2]["replace"];
  addWordToDictionary(word: string): Promise<unknown>;
  tocEntryTargetAt(node: string | undefined): unknown;
  followTocEntry(node: string | undefined): boolean;
  editSelectionLink(): unknown;
  focusReviewComment(comment: EditorContextMenuComment): unknown;
  openReviewComposer(): unknown;
  toggleChecklistCommand(): unknown;
  adjustIndentCommand(delta: number): unknown;
  toggleParagraphProperties(open: boolean): void;
  referenceObjectMenuRows(): EditorContextCommand[];
  reflectShapeSwatches(): unknown;
  arrangeState(): EditorArrangeState | null;
  setObjectWrap(...args: never[]): unknown;
  openAltTextDialog(): unknown;
  applyShapeFill(...args: never[]): unknown;
  applyShapeOutline(...args: never[]): unknown;
  enterCropMode(): unknown;
  toggleObjectInspector(open: boolean): unknown;
  deleteSelectedObject(): unknown;
  pointToTwip(page: EditorContextMenuPage, event: MouseEvent): { x: number; y: number };
  pointInsideObject(node: string, page: EditorContextMenuPage, x: number, y: number): boolean;
  objectCapabilities(object: ObjectHitPayload): Record<string, unknown>;
  objectReference(object: ObjectHitPayload, node: string): EditorObjectRef;
  selectedObjectContext(): EditorObjectContext | null;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createContextMenu(ed: EditorContextMenuEd) {
  // ---- Context-aware editor menu ---------------------------------------------
  // One surface serves prose, links, review ranges, lists, and tables. Commands
  // call the same transaction-backed actions as the ribbon and palette.
  const scope = currentScope();
  const editorContextMenu = elementOf<HTMLElement>(scope, "contextMenu:0")!;


  function selectionContainsClientPoint(clientX: number, clientY: number) {
    if (!ed.doc || !ed.hasRange()) return false;
    const rects = ed.doc.selectionRects(
      ed.selection!.anchor.node,
      ed.selection!.anchor.offset,
      ed.selection!.focus.node,
      ed.selection!.focus.offset,
    );
    for (let i = 0; i + 4 < rects.length; i += 5) {
      const [pageNumber, x, y, width, height] = rects.slice(i, i + 5);
      const page = ed.pages[pageNumber - 1];
      if (!page) continue;
      const { rect, sx, sy } = ed.scaleOf(page);
      if (
        clientX >= rect.left + x * sx &&
        clientX <= rect.left + (x + width) * sx &&
        clientY >= rect.top + y * sy &&
        clientY <= rect.top + (y + height) * sy
      ) {
        return true;
      }
    }
    return false;
  }


  function anchorInsideRange(anchor: EditorContextMenuPosition | null | undefined, range: EditorContextMenuRange | null | undefined) {
    return (
      anchor &&
      range &&
      range.startNode === anchor.node &&
      range.endNode === anchor.node &&
      anchor.offset >= range.startOffset &&
      anchor.offset <= range.endOffset
    );
  }

  function reviewContextAt(anchor: EditorContextMenuPosition | null | undefined) {
    if (!ed.doc || !anchor) return { comment: null, revision: null };
    const summary = ed.readReviewData(ed.doc);
    const comment = (summary.comments ?? []).find((item) =>
      item.anchor?.node === anchor.node &&
      anchor.offset >= (Number(item.anchor.start) || 0) &&
      anchor.offset <= (Number(item.anchor.end) || Number(item.anchor.start) || 0),
    ) ?? null;
    // The most specific revision at the caret wins. A paragraph formatting change
    // spans its whole paragraph and lists first, so a plain `find` resolved a caret
    // inside an inline insertion to the paragraph change instead, and Accept at the
    // caret decided the wrong suggestion (docs/108). Inline revisions first, then
    // the paragraph mark, then the paragraph formatting change.
    const specificity = (item: EditorContextMenuRevision) =>
      item.kind === "paragraph_format" ? 2 : item.kind?.startsWith("paragraph_mark_") ? 1 : 0;
    const revision = (summary.revisions ?? [])
      .filter((item) => anchorInsideRange(anchor, ed.revisionRange(item)))
      .sort((a, b) => specificity(a) - specificity(b))[0] ?? null;
    return { comment, revision };
  }

  function plainTableInfo(node: string): EditorContextMenuTableInfo | null {
    if (!ed.doc?.inTable(node)) return null;
    const info = ed.doc.tableInfo(node);
    const value: EditorContextMenuTableInfo | null = info?.found ? {
      found: true,
      regular: info.regular,
      merged: info.merged,
      rowHeightRule: info.rowHeightRule,
      table: info.table,
      column: info.column,
    } : null;
    info?.free();
    return value;
  }

  // 0-based index of the column containing the caret, or -1 when the node is not
  // inside a table. Used so table sort keys off the caret's own column (Docs/Word
  // standard) rather than always the first column.
  function caretTableColumn(node: string) {
    if (!ed.doc?.inTable(node)) return -1;
    const info = ed.doc.tableInfo(node);
    const column = info?.found ? info.column : -1;
    info?.free();
    return column;
  }

  function contextAt(anchor: EditorContextMenuPosition, link: EditorContextMenuLink | null = null): EditorTextContext {
    const review = reviewContextAt(anchor);
    return {
      surface: "context",
      anchor,
      link,
      comment: review.comment,
      revision: review.revision,
      table: plainTableInfo(anchor.node),
      listKind: ed.doc!.listStyleAt(anchor.node),
      hasRange: Boolean(ed.hasRange()),
      misspelling: ed.spellChecker.misspellingAt(anchor),
      sameParagraphRange:
        Boolean(ed.hasRange() && ed.selection!.anchor.node === ed.selection!.focus.node),
      suggesting: ed.reviewMode === "suggesting",
    };
  }

  function decideContextRevision(revision: EditorContextMenuRevision | null | undefined, accept: boolean) {
    if (!revision) return;
    // HF-199: every single-change decision passes here (context menu, inline
    // card, Accept/Reject ▸ Next, the palette's at-cursor rows).
    if (!mayDecideReview(ed.HOST_CAPS, ed.setStatus)) return;
    return ed.runEdit(() =>
      revision.movePair?.fromStart && revision.movePair?.toStart
        ? ed.doc!.decideMovePair(
          revision.movePair.fromStart,
          revision.movePair.toStart,
          accept,
        )
        : revision.groupId
          ? ed.doc!.decideRevisionGroup(revision.groupId, accept)
          : ed.doc!.decideRevision(String(revision.id ?? ""), accept),
    );
  }

  /** Selects a whole row, column or table around `node` — the command twin of a
   *  click on the gutter strip. The endpoints come from the engine's own anchor
   *  list, so the menu route and the pointer route build the same rectangle
   *  (`table_range.mjs`). A mode the table cannot express — a column of a merged
   *  table — refuses with the catalogue's sentence instead of painting nothing. */
  function selectTableContext(node: string, mode: string) {
    const refusal = ed.tableRange.selectMode(node, mode);
    ed.drawSelection();
    if (refusal) ed.setStatus(t(refusal), "warn");
    else ed.tableRange.announce();
    ed.focusEditorSurface();
  }

  function editContextLink(link: EditorContextMenuLink | null) {
    if (!link || link.startNode !== link.endNode) return;
    ed.selection = {
      anchor: { node: link.startNode, offset: link.startOffset },
      focus: { node: link.endNode, offset: link.endOffset },
    };
    ed.drawSelection();
    const text = ed.doc!.copyText(link.startNode, link.startOffset, link.endNode, link.endOffset);
    ed.openLinkDialog({ node: link.startNode, start: link.startOffset, end: link.endOffset, link, text });
  }

  function removeContextLink(link: EditorContextMenuLink | null) {
    if (!link || link.startNode !== link.endNode) return;
    ed.selection = {
      anchor: { node: link.startNode, offset: link.startOffset },
      focus: { node: link.endNode, offset: link.endOffset },
    };
    ed.drawSelection();
    ed.runToolbarEdit(() =>
      ed.doc!.removeHyperlink(link.startNode, link.startOffset, link.endOffset),
    );
  }

  function openContextLink(link: EditorContextMenuLink | null) {
    if (!link) return;
    if (link.url) {
      followExternalTarget(link.url, ed.setStatus);
      return;
    }
    if (link.targetNode != null) {
      ed.selection = {
        anchor: { node: link.targetNode, offset: link.targetOffset ?? 0 },
        focus: { node: link.targetNode, offset: link.targetOffset ?? 0 },
      };
      ed.drawSelection();
      ed.scrollCaretIntoView("center");
      ed.focusEditorSurface();
    }
  }

  // Builds the right-click menu as a short, grouped, contextual set. Primary
  // actions (clipboard, link, comment, review decisions) stay at the top level;
  // the long tail (text styling, list/indent, table row/column operations) is
  // tucked into submenus so no single target dumps a 30-row list. Every entry
  // still routes through the same transaction-backed actions as the ribbon and
  // command palette, so availability and mutation gates never drift.
  // The table command tree (`table_commands.mjs`, which says why it is shared by the menu
  // and the palette) gets the editor's bindings here, each read at CALL time.
  const TABLE_COMMAND_HOST = {
    doc: () => ed.doc,
    tableSelection: () => ed.tableRange.descriptor(),
    clearTableSelection: () => ed.tableRange.clear(),
    status: (text: string) => ed.setStatus(text),
    plainTableInfo,
    runEdit: (thunk: () => EditResult, options?: EditorContextMenuRunEditOptions) => ed.runEdit(thunk, options),
    selectTableContext,
    openSplitCellDialog: () => ed.toggleSplitCellDialog(true),
    // `focus` names a control INSIDE the popover to land on (the shape
    // `layout.indent` uses to reach the indent field). Focus is taken after the
    // click, because the popover is hidden until then and `.focus()` on a hidden
    // element is a no-op.
    openCellFormat: (focus?: string) => {
      ed.selectRibbonTab("table");
      ed.tableBtn.click();
      if (focus) elementOf(scope, focus)?.focus();
    },
    openTableProperties: () => ed.toggleTableProperties(true),
    openBordersDialog: () => tableBordersDialog.open(scope),
    stepTableBand: (axis: string, sign: number) => ed.tableChrome.stepCaretBand(ed.selection?.focus?.node, ed.pages, axis, sign),
    moveTableBand: (axis: string, sign: number) => ed.tableGutter.moveBand(ed.selection?.focus?.node, axis, sign),
    // The table tools (`table_tools.mjs`): the dialogs, Split Table, the style
    // options and text direction, the same functions the Table band calls.
    openTableToolDialog: (kind: Parameters<typeof tableTools.openDialog>[0]) => tableTools.openDialog(kind),
    splitTable: () => tableTools.splitTable(),
    lookOptions: () => tableTools.lookOptions(),
    toggleTableLook: (option: Parameters<typeof tableTools.toggleLook>[0], on: Parameters<typeof tableTools.toggleLook>[1]) => tableTools.toggleLook(option, on),
    cellTextDirection: () => tableTools.textDirection(),
    setCellTextDirection: (direction: Parameters<typeof tableTools.setTextDirection>[0]) => tableTools.setTextDirection(direction),
  };

  const tableToolCommands = (context: Parameters<typeof buildTableToolCommands>[0]) => buildTableToolCommands(context, TABLE_COMMAND_HOST);

  function buildContextCommands(context: EditorMenuContext) {
    // Right-clicking a selected drawing/image/text box shows OBJECT commands, not
    // the paragraph-text menu (docs/85 §4.1; Word/Google Docs image menu). The
    // object was already selected by the handler that resolved this context.
    // The right-click PRESENTATION is compacted (one Arrange ▸, one Crop ▸;
    // docs/184 D-12); the palette flattens the full tree on its own.
    if (context.surface === "object") return compactObjectMenu(buildObjectContextCommands(context, objectContextMenuHost), t);
    const registry = new Map(ed.editorCommands(context).map((command) => [command.id, command]));
    const pick = (id: string, extra: Partial<EditorContextCommand> = {}): EditorContextCommand | null => {
      const base = registry.get(id);
      return base ? { ...base, ...extra } : null;
    };
    const structuralEnabled = !context.suggesting;
    const structuralReason = structuralEnabled
      ? ""
      : "This structural change cannot be tracked in Suggesting mode";
    const inTable = !!context.table;
    const commands: (EditorContextCommand | null)[] = [];

    // 0 — Spelling, ABOVE the clipboard block. Word and Docs both put the
    // suggestions first because that is the reason the user right-clicked a
    // squiggled word; anything else at the top makes them read past it. The rows
    // themselves are declared in `spell_check.mjs` so the "no suggestions" case
    // cannot be dropped on the way here.
    if (context.misspelling) {
      commands.push(
        ...spellingContextCommands(
          context.misspelling,
          ed.spellChecker.suggestions(context.misspelling),
          {
            replace: ed.replaceMisspelling,
            ignoreOnce: (flagged: unknown) => ed.spellChecker.ignoreOnce(flagged),
            ignoreAll: (word: string) => ed.spellChecker.ignoreAll(word),
            ignoreRule: (rule: string) => ed.spellChecker.ignoreRule(rule),
            addToDictionary: (word: string) => void ed.addWordToDictionary(word),
          },
          ed.reviewMode === "viewing"
            ? "Switch to Editing mode to correct the spelling"
            : "",
        ),
      );
    }

    // 1 — The universal primary actions: history, then clipboard, in the order
    // every text field on the platform offers them.
    //
    // Membership is READ from the command's own `contextMenu: true` declaration
    // rather than hand-picked here. Seven commands declared the flag and this
    // function looked at none of them, so "Paste without formatting" — a top-five
    // action in both Word and Docs — and "Select all" were declared for the
    // right-click menu and absent from it (docs/104 HF-076). A capability that is
    // reachable from one surface only is this repo's recurring defect; the cure is
    // one declaration feeding every surface instead of three hand-wired copies.
    //
    // The declared set is the four clipboard rows of the approved menu (Cut,
    // Copy, Paste, Paste without formatting; docs/184 D-12). Undo/Redo, Select
    // all and Paste as picture are no longer declared: they keep the toolbar, the
    // Edit menu, the palette and their chords, and a context menu is for what
    // applies to the thing under the pointer (audit CANVAS-07).
    const CONTEXT_MENU_ICONS: Record<string, string> = { "edit.cut": "cut", "edit.copy": "copy", "edit.paste": "paste", "edit.pasteText": "paste" };
    commands.push(
      ...[...registry.values()]
        .filter((command) => command.contextMenu)
        .map((command) => ({
          ...command,
          icon: CONTEXT_MENU_ICONS[command.id],
          group: "clipboard",
        })),
    );

    // 2 — Review decisions: only over a tracked change, kept near the top since
    // they are the most specific thing a right-click can land on.
    if (context.revision) {
      commands.push(
        {
          id: "review.accept",
          label: "Accept suggestion",
          group: "review",
          icon: "accept",
          enabled: !reviewDecisionRefusal("review.accept", ed.HOST_CAPS),
          disabledReason: reviewDecisionRefusal("review.accept", ed.HOST_CAPS),
          run: () => decideContextRevision(context.revision, true),
        },
        {
          id: "review.reject",
          label: "Reject suggestion",
          group: "review",
          icon: "reject",
          danger: true,
          enabled: !reviewDecisionRefusal("review.reject", ed.HOST_CAPS),
          disabledReason: reviewDecisionRefusal("review.reject", ed.HOST_CAPS),
          run: () => decideContextRevision(context.revision, false),
        },
      );
    }

    // Annotations (link + comment) — contextual to the text/selection under the
    // pointer. Assembled here, placed after the primary group for prose and after
    // the table tools inside a cell.
    const annotate: EditorContextCommand[] = [];
    // A contents entry the author's field never hyperlinked. Beside Open link
    // because it IS Open link for that case, reached by the same gesture — a
    // right-click on the entry. O(1); see `toc_navigation.mjs`.
    if (!context.link && ed.tocEntryTargetAt(ed.selection?.focus?.node)) {
      annotate.push({
        id: "reference.goToHeading",
        label: "Go to the heading this entry names",
        group: "annotate",
        icon: "linkOpen",
        run: () => void ed.followTocEntry(ed.selection?.focus?.node),
      });
    }
    // On a generated contents (or figures) entry: Word's right-click offers
    // Update Field, and ONLYOFFICE's offers Update table and Remove
    // (`docs/153` `page.toc.remove`). Both run the same commands the References
    // band does, so the menu cannot disagree with the band about what they do.
    if (ed.tocCommands.fields.count > 0 && ed.tocEntryTargetAt(ed.selection?.focus?.node)) {
      annotate.push(
        {
          id: "reference.updateFields",
          label: t("toc.update.command"),
          group: "annotate",
          icon: "linkOpen",
          run: () => ed.tocCommands.update.open(),
        },
        {
          id: "reference.removeToc",
          label: t("toc.remove.command"),
          group: "annotate",
          icon: "reject",
          danger: true,
          run: () => void ed.tocCommands.remove.run(),
        },
      );
    }
    if (context.link) {
      const linkReason = context.suggesting
        ? "Link changes cannot be tracked in Suggesting mode"
        : "";
      if (context.link.url || context.link.targetNode != null) {
        annotate.push({
          id: "link.open",
          label: "Open link",
          group: "annotate",
          icon: "linkOpen",
          run: () => openContextLink(context.link),
        });
      }
      annotate.push(
        {
          id: "link.edit",
          label: "Edit link…",
          group: "annotate",
          icon: "link",
          enabled: !context.suggesting,
          disabledReason: linkReason,
          run: () => editContextLink(context.link),
        },
        {
          id: "link.remove",
          label: "Remove link",
          group: "annotate",
          enabled: !context.suggesting,
          disabledReason: linkReason,
          run: () => removeContextLink(context.link),
        },
      );
    } else {
      annotate.push({
        id: "link.add",
        label: "Add link…",
        group: "annotate",
        icon: "link",
        // The same capability as `insert.link` under the annotate surface's own id,
        // so it reads its chord from the one table rather than restating it.
        shortcut: shortcutForCommand("insert.link", ed.EDITOR_KEYBOARD_PLATFORM),
        enabled: context.sameParagraphRange && !context.suggesting,
        disabledReason: context.suggesting
          ? "Link changes cannot be tracked in Suggesting mode"
          : context.hasRange
            ? "Links must stay within one paragraph"
            : t("insert.reason.linkNeedsText"),
        run: () => ed.editSelectionLink(),
      });
    }
    // A content control under the caret: Word's right-click Properties and
    // Remove Content Control, and the chooser (`content_controls.mjs`).
    // A line of text in a picture (a scan's line box, `docs/182` §20b): how
    // the original text is taken away under it, and Restore original.
    const pictureText = ed.imageText.atCaret();
    if (pictureText) {
      annotate.push(...ed.imageText.commands(pictureText).map((command) => ({ ...command, group: "annotate" })));
    }
    const control = ed.contentControls.atCaret();
    if (control) {
      annotate.push(
        { id: "controls.fill", label: t("controls.fillCommand"), group: "annotate", enabled: !context.suggesting, disabledReason: t("controls.notInSuggesting"), run: () => ed.contentControls.openFill() },
        { id: "controls.properties", label: t("controls.propertiesCommand"), group: "annotate", enabled: !context.suggesting, disabledReason: t("controls.notInSuggesting"), run: () => ed.contentControls.openProperties() },
        { id: "controls.remove", label: t("controls.removeCommand"), group: "annotate", enabled: !context.suggesting, disabledReason: t("controls.notInSuggesting"), run: () => void ed.contentControls.remove() },
      );
    }
    if (context.comment) {
      const comment = context.comment;
      annotate.push({
        id: "comment.open",
        label: "Open comment",
        group: "annotate",
        icon: "comment",
        run: () => ed.focusReviewComment(comment),
      });
    } else {
      annotate.push({
        id: "comment.add",
        label: "Add comment",
        group: "annotate",
        icon: "comment",
        shortcut: shortcutForCommand("review.comment", ed.EDITOR_KEYBOARD_PLATFORM),
        enabled: Boolean(context.hasRange),
        disabledReason: "Select text to add a comment",
        run: () => ed.openReviewComposer(),
      });
    }

    // Text styling, list/indentation, and the paragraph dialog. Shared building
    // blocks: on prose they are three top-level rows; inside a table cell they
    // collapse into a single trailing "Format ▸" submenu so the table actions
    // lead and the cell menu stays compact.
    const formatSubmenu = [
      pick("format.bold", { group: "style" }),
      pick("format.italic", { group: "style" }),
      pick("format.underline", { group: "style" }),
      pick("format.strike", { group: "style" }),
      pick("format.superscript", { group: "script" }),
      pick("format.subscript", { group: "script" }),
      pick("format.clear", { group: "clear" }),
    ].filter((entry): entry is EditorContextCommand => Boolean(entry));
    const listSubmenu: EditorContextCommand[] = [
      {
        id: "paragraph.bullets",
        label: context.listKind === "bullet" ? "Remove bullets" : "Bulleted list",
        group: "list",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.runToolbarEdit((a, b, c, d) => ed.doc!.toggleList(a, b, c, d, "bullet"), { paragraphLevel: true }),
      },
      {
        id: "paragraph.numbering",
        label: context.listKind === "numbered" ? "Remove numbering" : "Numbered list",
        group: "list",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.runToolbarEdit((a, b, c, d) => ed.doc!.toggleList(a, b, c, d, "numbered"), { paragraphLevel: true }),
      },
      {
        // The engine has had checklists as long as the ribbon button has, but the
        // list submenu offered only Bulleted and Numbered — a user browsing the
        // menus concluded the editor had none (docs/104 HF-076).
        id: "paragraph.list.checklist",
        label: context.listKind === "checklist" ? "Remove checklist" : "Checklist",
        group: "list",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.toggleChecklistCommand(),
      },
      {
        id: "paragraph.restart",
        label: "Restart numbering",
        group: "list",
        visible: context.listKind === "numbered",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.runNodeEdit(() => ed.doc!.restartList(context.anchor.node)),
      },
      {
        id: "paragraph.continue",
        label: "Continue numbering",
        group: "list",
        visible: context.listKind === "numbered" && ed.doc!.canContinueList(context.anchor.node),
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.runNodeEdit(() => ed.doc!.continueList(context.anchor.node)),
      },
      {
        id: "paragraph.indent.increase",
        label: t("panelHome.increaseIndent.label"),
        group: "indent",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.adjustIndentCommand(360),
      },
      {
        id: "paragraph.indent.decrease",
        label: t("panelHome.decreaseIndent.label"),
        group: "indent",
        enabled: structuralEnabled,
        disabledReason: structuralReason,
        run: () => ed.adjustIndentCommand(-360),
      },
    ];
    const paragraphProperties: EditorContextCommand = {
      id: "paragraph.properties",
      label: "Paragraph properties",
      enabled: structuralEnabled,
      disabledReason: structuralReason,
      run: () => ed.toggleParagraphProperties(true),
    };

    // A container that may NEVER change the document gets reading rows only: copy,
    // select all, search, and the two ways of following a link. Not the editing menu
    // greyed out — "never, for you" is composition and is silent (`docs/126`) — and
    // the owner's report was exactly this: a read-only container still offering a
    // table's structure commands and an image's properties. The review MODE is the
    // other question, and still says "not right now" with a reason.
    if (!ed.containerCanEdit) {
      return [
        ...commands.filter((row) => row?.id === "edit.copy"),
        pick("edit.selectAll", { group: "clipboard" }),
        pick("edit.find", { group: "clipboard" }),
        // Printing reads the document, so a read-only container offers it too.
        context.hasRange ? pick("file.printSelection", { group: "clipboard" }) : null,
        ...annotate.filter((row) => row.id === "link.open" || row.id === "reference.goToHeading"),
      ].filter((row): row is EditorContextCommand => Boolean(row));
    }

    if (!inTable) {
      // Prose menu: annotations, then the text-arrangement rows.
      commands.push(...annotate);
      // Print selection, where ONLYOFFICE puts it: on the text menu, over a
      // selection (`DocumentHolder.js` `txtPrintSelection`, `docs/153`
      // shell.print-selection). The Print dialog's own choice is the File menu row.
      if (context.hasRange) commands.push(pick("file.printSelection", { group: "annotate" }));
      commands.push({
        id: "format.menu",
        label: "Format text",
        group: "arrange",
        icon: "format",
        submenu: formatSubmenu,
      });
      commands.push({
        id: "paragraph.list",
        label: "List & indentation",
        group: "arrange",
        icon: "list",
        submenu: listSubmenu,
      });
      // The approved menu's last block (docs/184 D-12): the paragraph dialog and
      // the format painter, the two "make this look like…" verbs.
      commands.push({ ...paragraphProperties, group: "paragraph", icon: "paragraph" });
      commands.push(pick("format.painter", { group: "paragraph", icon: "format" }));
      return commands.filter((row): row is EditorContextCommand => Boolean(row));
    }

    // 3 — Table cell, in Word's shape (about 14 entries, audit CANVAS-07): the
    // operations a reader reaches for on a cell (Insert ▸, Delete ▸, Merge or
    // Unmerge when it applies, Split cell, Select ▸), then ONE "Table ▸" type
    // submenu for the long tail and one "Table properties…". The tree itself is
    // `table_commands.mjs`'s and is unchanged, because the palette flattens the
    // same tree; this is only how the right-click menu presents it.
    const TABLE_TAIL = new Set([
      "table.splitTable", "table.convertToText", "table.move", "table.layout",
      "table.look", "table.textDirection", "table.cellFormat", "table.borderStyle",
    ]);
    const tableRows: EditorContextCommand[] = context.table
      ? (tableToolCommands({ ...context, table: context.table }).filter(Boolean) as EditorContextCommand[])
      : [];
    commands.push(
      ...tableRows
        .filter((row) => !TABLE_TAIL.has(row.id) && row.id !== "table.properties")
        .map((row) => ({ ...row, group: "table" })),
    );
    commands.push({
      id: "table.more",
      label: t("table.tools.typeSubmenu"),
      group: "table-properties",
      icon: "tableLayout",
      submenu: [
        ...tableRows.filter((row) => TABLE_TAIL.has(row.id)),
        // Insert caption, on the TABLE menu as well as the picture menu: a table
        // is the second thing Word captions (`DocumentHolderExt.js:46`).
        ...ed.referenceObjectMenuRows().map((row) => ({ ...row, group: "caption" })),
      ],
    });
    commands.push(...tableRows.filter((row) => row.id === "table.properties"));

    // Annotations sit below the table tools, then the demoted text-format submenu.
    commands.push(...annotate);
    commands.push({
      id: "format.menu",
      label: "Format",
      group: "format",
      icon: "format",
      submenu: [
        ...formatSubmenu.map((entry) => ({ ...entry, group: "type" })),
        ...listSubmenu.map((entry) => ({ ...entry, group: "list" })),
        { ...paragraphProperties, group: "para" },
      ],
    });
    return commands.filter((row): row is EditorContextCommand => Boolean(row));
  }

  // The object right-click menu's ROWS are `object_context_menu.mjs`; this is the
  // application state and the verbs it needs. Extracted to pay for the captions
  // work under the line ratchet, and to give 156 lines of menu policy its first
  // test (`tests/object_context_menu.test.mjs`).
  /** Arrange ▸ Align and Distribute (`object_align.mjs`, RM-28). One instance,
   *  so the target the reader picks stays chosen, as Word's does. */
  // Shape Effects ▸ Shadow and Layout ▸ More layout options (`docs/153`
  // object.shape-shadow, object.advanced-layout-options): one dialog each,
  // adopted from `editor.html`, opened from the rows below and the palette.
  const shadowNode = () => ed.objectSelection?.node ?? null;
  const applyShadow = (node: string, request: unknown) =>
    ed.runEdit(() => ed.doc!.setShapeShadow(node, request ? JSON.stringify(request) : undefined), { gate: true });
  const shadowOptions = createShadowOptionsDialog({
    fallbackFocus: () => ed.pagesEl,
    node: shadowNode,
    read: (node: string) => ed.doc?.shapeShadow?.(node) ?? "",
    apply: applyShadow,
    t,
  });
  const layoutOptions = createLayoutOptionsDialog({
    registerModal,
    fallbackFocus: () => ed.pagesEl,
    // The position belongs to the top-level object, never to a group member.
    node: () => ed.objectSelection?.ref?.root ?? null,
    read: (root: string) => ed.doc?.objectPosition?.(root) ?? "",
    apply: (root: string, payload: unknown) => ed.runEdit(() => ed.doc!.setObjectPosition(root, JSON.stringify(payload)), { gate: true }),
    t,
  });
  const objectAlign = createObjectAlign({
    doc: () => ed.doc,
    nodes: () => ed.objectArrange.candidates(),
    runEdit: (thunk: () => EditResult, options?: EditorContextMenuRunEditOptions) => ed.runEdit(thunk, options),
    t,
    explain: (raw: Parameters<typeof editRefusalMessage>[0]) => editRefusalMessage(raw, { routeRefusal: ed.SESSION.sentenceFor }),
    announce: (text: string) => ed.setStatus(text),
    modifier: formatShortcut("⌘"),
  });
  const objectContextMenuHost = {
    reviewMode: () => ed.reviewMode,
    alignRows: (mutationEnabled: boolean, mutationReason: string) => objectAlign.rows(mutationEnabled, mutationReason) as ObjectMenuCommand[],
    editPoints: () => ed.objectInsert.editPoints.toggle(),
    changeShape: (token: string) => {
      const node = ed.objectSelection?.node;
      if (!node) return;
      void ed.runEdit(() => ed.doc!.changeShape(node, token), { gate: true }).then((applied) => {
        if (applied) ed.setStatus(t("object.changeShape.done"));
      });
    },
    gradientCommands: (mutationEnabled: boolean, mutationReason: string) => {
      const node = ed.objectSelection?.node;
      const format = node ? ed.doc!.shapeFormat?.(node) : null;
      const fill = format?.fill ?? null;
      format?.free?.();
      return gradientCommands({
        fill,
        mutationEnabled,
        mutationReason,
        t,
        apply: (from: string, to: string, angle?: number | null) => {
          if (!node) return;
          void ed.runEdit(() => ed.doc!.setShapeGradient(node, from, to, angle), { gate: true }).then(() => ed.reflectShapeSwatches());
        },
      });
    },
    outlineStyleCommands: (picture: boolean, mutationEnabled: boolean, mutationReason: string) => {
      const node = ed.objectSelection?.node;
      return outlineStyleCommands({
        style: node ? readOutlineStyle(ed.doc!.shapeFormat?.(node)) : null,
        picture,
        mutationEnabled,
        mutationReason,
        t,
        apply: (dash?: string | null, head?: string | null, tail?: string | null) => {
          if (!node) return;
          void ed.runEdit(() => ed.doc!.setShapeOutlineStyle(node, dash, head, tail), { gate: true }).then(() => ed.reflectShapeSwatches());
        },
      }) as unknown as ObjectMenuCommand[];
    },
    shadowCommands: (mutationEnabled: boolean, mutationReason: string) => {
      const node = shadowNode();
      return shadowCommands({
        shadow: node ? readShadow(ed.doc?.shapeShadow?.(node) ?? "") : undefined,
        mutationEnabled,
        mutationReason,
        t,
        apply: (request: unknown) => {
          if (node) void applyShadow(node, request);
        },
        openOptions: () => shadowOptions.open(),
      });
    },
    layoutOptionsCommand: (mutationEnabled: boolean, mutationReason: string) => {
      const state = ed.arrangeState();
      const read = readLayoutOptions(state?.read?.position ? JSON.stringify(state.read.position) : "");
      return layoutOptionsCommand(read, { mutationEnabled, mutationReason, t, open: () => layoutOptions.open() });
    },
    readOnlyReason: () => ed.readOnlyReason,
    wrapModes: () => WRAP_CHOICES.map((choice): [string, string] => [choice.value, t(choice.key)]),
    positionPresets: () => POSITION_PRESETS.map((preset): [string, string, (typeof POSITION_PRESETS)[number]] => [preset.id, t(preset.key), preset]),
    zOrderChoices: () => Z_ORDER_CHOICES.map((choice): [string, string] => [choice.value, t(choice.key)]),
    rotateChoices: () => ROTATE_CHOICES.map((choice): [string, string] => [choice.value, t(choice.key)]),
    text: (key: string) => t(key),
    // ONE gather per menu build. `objectPosition` and `objectTransform` are each
    // O(document) with a single walk, so asking them once here — rather than once
    // per row, of which there are twenty-odd — is the difference between a menu
    // that opens in constant work and one that does not.
    arrangeState: () => {
      const state = ed.arrangeState();
      if (!state) return null;
      const wrappable = wrapAvailability(state.read);
      const positionable = positionAvailability(state.read);
      return {
        wrappable: { available: wrappable.available, reason: wrappable.reasonKey ? t(wrappable.reasonKey) : "" },
        positionable: {
          available: positionable.available,
          reason: positionable.reasonKey ? t(positionable.reasonKey) : "",
        },
        stackable: ed.objectArrange.zOrderAvailability(state),
        groupable: ed.objectArrange.groupability(),
        rotatable: !!state.transform,
      };
    },
    activeWrap: () => {
      const state = ed.arrangeState();
      return state ? activeWrapChoice(state.read, state.wrap ?? "") : null;
    },
    applyPosition: (preset: (typeof POSITION_PRESETS)[number]) => ed.objectArrange.applyPosition(preset),
    setZOrder: (value: (typeof Z_ORDER_CHOICES)[number]["value"]) => ed.objectArrange.setZOrder(value),
    group: () => void ed.objectArrange.group(),
    ungroup: () => void ed.objectArrange.ungroup(),
    rotate: (value: (typeof ROTATE_CHOICES)[number]["value"]) => ed.objectArrange.rotate(value),
    addText: () => void ed.objectArrange.addText(),
    shapeColors: () => ed.SHAPE_MENU_COLORS,
    objectWrap: (root: string) => ed.doc!.objectWrap(root),
    documentRows: () => ed.referenceObjectMenuRows() as ObjectMenuCommand[],
    setObjectWrap: ed.setObjectWrap,
    openAltText: () => ed.openAltTextDialog(),
    chartCommands: () => [...ed.chartSurface.commandsFor()] as ObjectMenuCommand[],
    applyShapeFill: ed.applyShapeFill,
    applyShapeOutline: ed.applyShapeOutline,
    enterCrop: () => ed.enterCropMode(),
    changePicture: () => ed.pictureReplace.choose(),
    pictureToolCommands: (mutationEnabled: boolean, mutationReason: string) =>
      ed.doc && ed.objectSelection?.node
        ? pictureToolCommands({
          doc: ed.doc,
          node: ed.objectSelection.node,
          mutationEnabled,
          mutationReason,
          t,
          runEdit: (thunk: () => EditResult, options?: EditorContextMenuRunEditOptions) => ed.runEdit(thunk, options),
          announce: (text: string) => ed.setStatus(text),
          download: (
            bytes: Parameters<typeof downloadBytes>[0],
            mime: Parameters<typeof downloadBytes>[1],
            name: Parameters<typeof downloadBytes>[2],
          ) => downloadBytes(bytes, mime, name, document),
        }) as unknown as ObjectMenuCommand[]
        : [],
    openProperties: () => ed.toggleObjectInspector(true),
    deleteObject: () => ed.deleteSelectedObject(),
    moveInText: () => ed.keyboardObjectMove.begin(false),
  };

  // Resolves a pointer event to an OBJECT context (or null). Prefers a fresh
  // object hit-test at the point; falls back to the already-selected object when
  // the click lands on it (e.g. on a resize handle the hit-test skips). The
  // caller selects the object before showing the menu.
  function objectContextAtEvent(page: EditorContextMenuPage, event: MouseEvent): EditorObjectContext | null {
    const { x, y } = ed.pointToTwip(page, event);
    let object = ed.doc!.objectAt(page.pageNumber, x, y);
    // A right-click on the selected MEMBER of a group is about that member. The
    // fresh hit answers with the group's root, which put the GROUP's menu — no
    // alt text, no crop, no border — over the picture just selected (HF-214).
    const selectedHere = ed.objectSelection?.mode === "selected" && ed.pointInsideObject(ed.objectSelection.node, page, x, y);
    if (object && selectedHere && object.root === ed.objectSelection!.ref.root) object = void object.free?.();
    if (object) {
      const capabilities = ed.objectCapabilities(object);
      const ref = ed.objectReference(object, object.node);
      const ctx: EditorObjectContext = {
        surface: "object",
        node: object.node,
        ref,
        kind: object.kind,
        anchored: object.anchored,
        ...capabilities,
      };
      object.free?.();
      return ctx;
    }
    // No fresh hit (or the selected member's), and the point is inside the
    // selected object's box: the menu is about what is selected.
    return selectedHere ? ed.selectedObjectContext() : null;
  }

  return {
    buildContextCommands, caretTableColumn, contextAt, decideContextRevision, editorContextMenu,
    objectContextAtEvent, objectContextMenuHost, plainTableInfo, reviewContextAt,
    selectTableContext, selectionContainsClientPoint, tableToolCommands,
  };
}
