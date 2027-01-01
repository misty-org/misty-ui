// SPDX-License-Identifier: Apache-2.0

export type CursorOwner = "router" | "css" | "mode" | "by-design" | "unprobed";

export interface PointerProbeObject {
  canMove?: boolean;
  canMoveInText?: boolean;
}

export interface PointerProbe {
  overlayTarget?: string;
  drag?: string;
  handle?: number;
  rotation?: number;
  formatPainting?: boolean;
  onPage?: boolean;
  object?: PointerProbeObject | null;
  insideObject?: boolean;
  formCheckbox?: boolean;
  link?: boolean;
  linkKind?: string;
  followModifier?: boolean;
  contentsEntry?: boolean;
  band?: string;
  inRunningStory?: boolean;
  editsBlocked?: boolean;
  geometryBlocked?: boolean;
  tableBoundary?: string | null;
}

export interface CursorTarget {
  id: string;
  cursor: string | null;
  directional?: boolean;
  owner: CursorOwner;
  selector: string | null;
  gesture: string;
  why: string;
  when?: (probe: PointerProbe) => boolean;
}

export interface PointerCursorResult {
  target: string;
  cursor: string | null;
}

const HANDLE_BEARINGS: readonly number[] = [315, 0, 45, 90, 135, 180, 225, 270];

const BEARING_CURSORS: readonly string[] = [
  "ns-resize",
  "nesw-resize",
  "ew-resize",
  "nwse-resize",
  "ns-resize",
  "nesw-resize",
  "ew-resize",
  "nwse-resize",
];

export function resizeCursorForHandle(handle: number, rotationDegrees = 0): string {
  const bearing = HANDLE_BEARINGS[handle];
  if (bearing === undefined) return "default";
  const turned = (((bearing + rotationDegrees) % 360) + 360) % 360;
  return BEARING_CURSORS[Math.round(turned / 45) % 8] as string;
}

export const CURSOR_TARGETS: CursorTarget[] = [
  {
    id: "drag-object-resize",
    cursor: null,
    directional: true,
    owner: "router",
    selector: null,
    gesture: "Resizing an object",
    why:
      "The axis cursor is held for the whole drag, as in Word. " +
      "Directional: the handle decides, through " +
      "`resizeCursorForHandle`.",
    when: (p) => p.drag === "object-resize",
  },
  {
    id: "drag-object-crop",
    cursor: null,
    directional: true,
    owner: "router",
    selector: null,
    gesture: "Cropping a picture",
    why:
      "Crop is a resize of the kept rectangle and reuses the handle numbering, " +
      "so it reuses the axis cursors.",
    when: (p) => p.drag === "object-crop",
  },
  {
    id: "drag-object-move",
    cursor: "move",
    owner: "router",
    selector: null,
    gesture: "Moving an object",
    why:
      "Switching to `default` for the duration of a move would read as though the " +
      "object was dropped. Word keeps the move arrow and so do we. `move`, not " +
      "`grabbing`: `grab`/`grabbing` is this product's ruler-tab idiom.",
    when: (p) => p.drag === "object-move",
  },
  {
    id: "drag-table-column",
    cursor: "col-resize",
    owner: "router",
    selector: null,
    gesture: "Changing a column width",
    why: "Matches the handle's own hover cursor, so the shape does not change on press.",
    when: (p) => p.drag === "table-column",
  },
  {
    id: "drag-table-row",
    cursor: "row-resize",
    owner: "router",
    selector: null,
    gesture: "Changing a row height",
    why:
      "The row twin of the column drag, for the same reason: the shape must not " +
      "change on press. This is the Google Docs behaviour.",
    when: (p) => p.drag === "table-row",
  },
  {
    id: "drag-table-strip-select",
    cursor: "cell",
    owner: "router",
    selector: null,
    gesture: "Dragging along the gutter to select several rows or columns",
    why:
      "The strip's own `cell` cursor, held for the whole drag so the shape does " +
      "not change on press — the rule the two boundary drags above already state.",
    when: (p) => p.drag === "table-strip-select",
  },
  {
    id: "drag-table-strip-move",
    cursor: "grabbing",
    owner: "router",
    selector: null,
    gesture: "Carrying a row or column to a new position",
    why:
      "`grab` -> `grabbing` is this product's pick-up-and-carry idiom (the ruler " +
      "tab, and the object lifted off the ruler), and a reorder is exactly that: " +
      "the band is held, not resized and not selected. Docs uses the same pair. " +
      "It is deliberately NOT `move`, which this table reserves for an object " +
      "being dragged around the page with no drop target to hit.",
    when: (p) => p.drag === "table-strip-move",
  },

  {
    id: "format-painter",
    cursor: null,
    owner: "mode",
    selector: "body.is-format-painting .page-wrap",
    gesture: "Painting formatting onto the next thing clicked",
    why:
      "An armed mode owns the whole sheet. The brush " +
      "here is already a designed data-URI cursor in style.css, so the router's " +
      "job is to CLEAR its inline cursor: an inline style would beat that rule.",
    when: (p) => p.formatPainting === true,
  },
  {
    id: "drag-text",
    cursor: "text",
    owner: "router",
    selector: null,
    gesture: "Extending a selection",
    why: "Selecting stays an I-beam in all three products — the pointer is still in text.",
    when: (p) => p.drag === "text",
  },

  {
    id: "object-handle",
    cursor: null,
    directional: true,
    owner: "css",
    selector: '.overlay .object-handle[data-handle="%d"]',
    gesture: "Dragging a side or corner to resize",
    why: "Eight grips, eight axis cursors — the mapping every editor shares.",
  },
  {
    id: "shape-points-handle",
    cursor: "move",
    owner: "css",
    selector: ".shape-points-handle",
    gesture: "Dragging a vertex in Edit Points",
    why:
      "A vertex moves in two dimensions, so it promises `move`, as Word's " +
      "edit-points grips do.",
  },
  {
    id: "review-change-bar",
    cursor: "pointer",
    owner: "css",
    selector: ".overlay .review-change-bar",
    gesture: "Clicking a change bar in Simple markup",
    why:
      "The bar is a control: clicking it shows All markup at that change, as in " +
      "Word's Simple Markup, so it " +
      "promises a click the way a link does.",
  },
  {
    id: "object-move-pad",
    cursor: "move",
    owner: "css",
    selector: ".overlay .object-move-pad",
    gesture: "Dragging a selected floating object's body to move it",
    why:
      "The same `move` the router already promises over a movable object — the " +
      "pad is that promise made touchable (`touch-action: none`), so it must not " +
      "change what the pointer says. A pad with no row would have inherited the " +
      "overlay's arrow and silently un-promised the move it exists to carry.",
  },
  {
    id: "object-crop-handle",
    cursor: null,
    directional: true,
    owner: "css",
    selector: '.overlay .object-crop-handle[data-handle="%d"]',
    gesture: "Dragging a crop edge",
    why: "Same eight axes as resize; crop differs in what moves, not in which way it moves.",
  },
  {
    id: "table-column-handle",
    cursor: "col-resize",
    owner: "css",
    selector: ".overlay .table-col-resize-handle",
    gesture: "Dragging a column boundary",
    why: "`col-resize`, the CSS keyword for dragging a vertical border.",
  },
  {
    id: "table-row-touch-pill",
    cursor: "row-resize",
    owner: "css",
    selector: ".overlay .table-row-touch-pill",
    gesture: "Dragging a row boundary by touch",
    why:
      "24 CSS px across the boundary (WCAG 2.5.8 Target Size Minimum), armed by a " +
      "TAP rather than by hover, because hover does not exist on touch. The cursor " +
      "is for the mouse that lands on one afterwards.",
  },
  {
    id: "table-col-touch-pill",
    cursor: "col-resize",
    owner: "css",
    selector: ".overlay .table-col-touch-pill",
    gesture: "Dragging a column boundary by touch",
    why: "The column twin of the row pill above; same size, same reason.",
  },
  {
    id: "touch-selection-handle",
    cursor: "grab",
    owner: "css",
    selector: ".overlay .touch-handle",
    gesture: "Dragging a selection handle by touch",
    why:
      "It is picked up and moved, so `grab` — the one keyword that says that and " +
      "the same answer `.object-move-pad` gets for the same question. Not `text`: " +
      "the handle is a control over the text, and promising a caret on it would " +
      "say a click places one. Painted only after a FINGER made the selection, so " +
      "the cursor is for a mouse that arrives on a hybrid device afterwards — the " +
      "same reason the touch pills above carry one.",
  },
  {
    id: "fold-chevron",
    cursor: "pointer",
    owner: "css",
    selector: ".overlay .fold-body-chevron",
    gesture: "Collapsing or expanding the heading the caret is in",
    why:
      "A control, not text: it folds the heading's range away. Word puts the same " +
      "chevron in the margin beside a heading and gives it a pointer, and the " +
      "overlay is `pointer-events: none` so this element opts back in — which is " +
      "exactly why it needs a row here rather than inheriting the layer's arrow.",
  },
  {
    id: "checklist-checkbox",
    cursor: "pointer",
    owner: "css",
    selector: ".overlay .checklist-marker",
    gesture: "Ticking a checklist item",
    why: "A control, not text. Same answer as the form checkbox below: one product, one checkbox.",
  },
  {
    id: "comment-anchor",
    cursor: "pointer",
    owner: "css",
    selector: ".overlay .review-comment-marker",
    gesture: "Opening the comment on this text",
    why:
      "Clicking activates the comment card, so it is a link-like affordance. " +
      "Google Docs is the reference here.",
  },
  {
    id: "tracked-change",
    cursor: "text",
    owner: "css",
    selector: ".overlay .review-revision-marker",
    gesture: "Placing the caret inside a tracked change",
    why:
      "The marker takes pointer events only so its attribution tooltip shows; the " +
      "pointerdown still falls through to caret placement. It inherited the ARROW " +
      "from the overlay layer, promising the one thing it does not do — found by " +
      "this row's own audit and fixed with it.",
  },
  {
    id: "running-content-marker",
    cursor: "pointer",
    owner: "css",
    selector: ".running-marker",
    gesture: "Entering the header or footer",
    why: "A real button floated over the band.",
  },
  {
    id: "ruler-indent-marker",
    cursor: "ew-resize",
    owner: "css",
    selector: ".ruler-marker",
    gesture: "Dragging a paragraph indent",
    why: "A horizontal-only drag, so a horizontal axis cursor.",
  },
  {
    id: "ruler-tab-glyph",
    cursor: "grab",
    owner: "css",
    selector: ".tab-glyph",
    gesture: "Dragging an existing tab stop",
    why: "A loose object picked up off the ruler, which is what `grab` is for.",
  },
  {
    id: "ruler-tab-corner",
    cursor: "pointer",
    owner: "css",
    selector: ".tab-corner",
    gesture: "Cycling the tab type",
    why: "A button.",
  },
  {
    id: "ruler-content",
    cursor: "default",
    owner: "css",
    selector: ".ruler-content",
    gesture: "Adding a tab stop at this position",
    why:
      "Word's ruler shows the plain arrow and a click adds a tab stop; `copy` read " +
      "as a drag-and-drop copy (audit CANVAS-18). The tab glyph that lands is the " +
      "affordance, and the tab-type box beside the ruler names what a click adds.",
  },
  {
    id: "page-background",
    cursor: "default",
    owner: "css",
    selector: ".pages",
    gesture: "Nothing — this is the desk, not the paper",
    why:
      "An off-page coordinate is not clamped back onto the nearest sheet: a " +
      "press on the grey surround resolves to no page and does nothing, so `text` " +
      "would be a lie. Docs shows the arrow.",
  },

  {
    id: "object-locked",
    cursor: "default",
    owner: "router",
    selector: null,
    gesture: "Selecting the object; its geometry cannot be changed here",
    why:
      "Resize, crop and the move commit are all refused outside Editing mode, so " +
      "`move` would promise a gesture the release then rejects.",
    when: (p) => !!p.object && !p.insideObject && p.geometryBlocked === true,
  },
  {
    id: "object-movable",
    cursor: "move",
    owner: "router",
    selector: null,
    gesture: "Dragging the object to a new position",
    why:
      "The press starts a move — `startObjectMove` when `canMove`, or the in-text " +
      "drag when `canMoveInText` (an in-line picture goes to another place in the " +
      "words) — so the pointer promises exactly that. " +
      "This row also settles the linked-PICTURE case: " +
      "`objectAt` is resolved before the link on pointer-down, so the object cursor " +
      "wins and a linked picture does NOT get `pointer`. Word lands in the " +
      "same place.",
    when: (p) =>
      !!p.object && !p.insideObject && (p.object.canMove === true || p.object.canMoveInText === true),
  },
  {
    id: "object-selectable",
    cursor: "default",
    owner: "router",
    selector: null,
    gesture: "Selecting the object",
    why:
      "An object that can move neither freely nor in the text — an in-line picture " +
      "that is a link's or a field's content, say — is selected by the click and " +
      "nothing more, and a cursor that promises a drag which does nothing is worse " +
      "than the arrow. Its drag says why instead.",
    when: (p) => !!p.object && !p.insideObject,
  },
  {
    id: "table-row-boundary",
    cursor: "row-resize",
    owner: "router",
    selector: null,
    gesture: "Dragging a row boundary",
    why:
      "`row-resize`, the horizontal twin of the column border's `col-resize`. " +
      "Google Docs offers this drag, and that is the behaviour followed here.",
    when: (p) => p.tableBoundary === "row",
  },
  {
    id: "table-column-boundary",
    cursor: "col-resize",
    owner: "router",
    selector: null,
    gesture: "Dragging a column boundary without clicking into the table first",
    why:
      "The same cursor the painted handle carries (`table-column-handle` below), " +
      "because it is the same gesture — the difference is only that this one " +
      "needs no caret in the table. Two rows rather than one because the two " +
      "have different OWNERS: that one is dressed by CSS on an overlay element, " +
      "this one is written onto the canvas by the router.",
    when: (p) => p.tableBoundary === "column",
  },
  {
    id: "form-checkbox",
    cursor: "pointer",
    owner: "router",
    selector: null,
    gesture: "Ticking the box",
    why:
      "The press ticks it (`toggleFormCheckboxAt` returns early), so it is a " +
      "control. One lookup covers " +
      "both the `w14:checkbox` content control and the legacy FORMCHECKBOX, so one " +
      "row covers both. Suppressed when edits are refused, because then it is not " +
      "a control, only text.",
    when: (p) => p.formCheckbox === true && p.editsBlocked !== true,
  },
  {
    id: "hyperlink",
    cursor: "pointer",
    owner: "router",
    selector: null,
    gesture: "Following the link",
    why:
      "The hand promises that a click FOLLOWS. That is true for an internal link " +
      "(a contents entry, a cross-reference), which jumps on a plain click as a " +
      "reader of a contents list expects, and for any link while Ctrl/Cmd is held, " +
      "the chord Word uses. An external link " +
      "under a plain click places the caret and shows the link card, " +
      "so it keeps the I-beam: see " +
      "`hyperlink-text`.",
    when: (p) => p.link === true && (p.linkKind !== "external" || p.followModifier === true),
  },
  {
    id: "hyperlink-text",
    cursor: "text",
    owner: "router",
    selector: null,
    gesture: "Placing the caret in the link text; Ctrl/Cmd+click follows it",
    why:
      "Word and Docs keep the I-beam over a link while editing: a click edits " +
      "the text and shows the link card, it does not navigate away. The " +
      "hand used to be shown here and the click then selected the link (audit " +
      "CANVAS-16). The sheet's tooltip names the target and the follow chord.",
    when: (p) => p.link === true,
  },
  {
    id: "contents-entry",
    cursor: "pointer",
    owner: "router",
    selector: null,
    gesture: "Going to the heading this contents entry names",
    why:
      "A table of contents written without `\\h` has no hyperlink anywhere in it, " +
      "so the `hyperlink` row above never fires and the pointer stayed an I-beam " +
      "over every entry — measured, on a 54-page document, alongside a click that " +
      "did nothing at all. The press now navigates, and the " +
      "pointer must predict the press, so it is the same hand the authored-link " +
      "case shows: one gesture, one shape, whatever switch the author's field " +
      "happened to carry.",
    when: (p) => p.contentsEntry === true && p.link !== true,
  },
  {
    id: "read-only-text",
    cursor: "text",
    owner: "router",
    selector: null,
    gesture: "Selecting text to copy",
    why:
      "Deliberately the SAME as ordinary body text. Viewing still selects and " +
      "copies, and all three products keep the I-beam; changing it would claim the " +
      "surface is inert when it is not. Its own row so the decision is visible, and " +
      "so the surface can be asserted to have REACHED this state rather than " +
      "having fallen through to the default.",
    when: (p) => p.editsBlocked === true,
  },
  {
    id: "running-content-band",
    cursor: "text",
    owner: "router",
    selector: null,
    gesture: "Clicking to put the caret in the nearest body line; double-clicking to edit the band",
    why:
      "Deliberately unchanged, against the temptation to make it an arrow. A single " +
      "click in the band DOES place a caret — `resolveClick` routes it into the body " +
      "— so the I-beam is accurate, and Word and Google Docs both leave it " +
      "alone. " +
      "The band's own affordance is the `+ Header` button, which carries the hand.",
    when: (p) => !!p.band && !p.inRunningStory,
  },
  {
    id: "body-text",
    cursor: "text",
    owner: "router",
    selector: null,
    gesture: "Placing the caret / selecting",
    why: "The default, and the only one that was ever right before this change.",
    when: () => true,
  },

  {
    id: "table-cell",
    cursor: "text",
    owner: "by-design",
    selector: null,
    gesture: "Placing the caret in the cell",
    why:
      "A cell interior is text. Only the BORDERS " +
      "differ, and those are separate rows.",
  },
  {
    id: "form-text-field",
    cursor: "text",
    owner: "by-design",
    selector: null,
    gesture: "Typing into the field",
    why:
      "A FORMTEXT result is text you type into, so the I-beam is already right. " +
      "`default` here, even in form-filling mode, would signal 'inert' over the one " +
      "place the user is meant to type.",
  },
  {
    id: "content-control",
    cursor: "text",
    owner: "by-design",
    selector: null,
    gesture: "Placing the caret inside the control",
    why:
      "An inline SDT holds text; only its chrome would differ, and this editor " +
      "paints no SDT chrome.",
  },
  {
    id: "footnote-reference",
    cursor: "text",
    owner: "by-design",
    selector: null,
    gesture: "Placing the caret beside the reference mark",
    why:
      "A reference mark is a run of text and clicking it does not navigate, so the " +
      "I-beam is correct and there is nothing to probe. " +
      "It earns a row because the obvious guess is `pointer`.",
  },

  {
    id: "object-rotate-handle",
    cursor: "crosshair",
    owner: "css",
    selector: ".overlay .object-rotate-handle",
    gesture: "Rotating the object",
    why:
      "`crosshair` stands in for a rotation glyph. " +
      "Word and Docs both use a dedicated rotate " +
      "glyph, which is the better answer, but a data-URI cursor is a visual " +
      "change for the owner to approve — so the honest keyword ships " +
      "and this row records what it is approximating. " +
      "This was an `unprobed` GAP until the engine stopped answering 0 handles " +
      "for a rotated object: the blocker was never the rotation operation — " +
      "`setObjectRotation` always took arbitrary degrees — it was that rotating " +
      "anything made `can_resize` go false and took all eight grips with it, so a " +
      "rotate handle on top of that would have been half a feature.",
  },

  {
    id: "table-row-strip",
    cursor: "cell",
    owner: "css",
    selector: ".overlay .table-row-strip",
    gesture: "Selecting a row — or dragging along the strip to select several",
    why:
      "`cell` is the CSS keyword whose meaning is 'select a table cell', and it is " +
      "what this editor chose. Docs uses a custom arrow bitmap here, " +
      "but a data-URI cursor would be a visual change for the owner to approve; " +
      "`cell` is honest today and it is the keyword that bitmap is " +
      "approximating. This row was `unprobed` until D-2 painted the strip.",
  },
  {
    id: "table-column-strip",
    cursor: "cell",
    owner: "css",
    selector: ".overlay .table-column-strip",
    gesture: "Selecting a column — or dragging across to select several",
    why: "The column twin of the row strip above; same keyword, same reason.",
  },
  {
    id: "table-gutter-band-movable",
    cursor: "grab",
    owner: "css",
    selector: '.overlay .table-gutter-band[data-move="ready"]',
    gesture: "Picking up the selected row or column to reorder it",
    why:
      "The band the pointer is in, but only once it IS the selection — which is " +
      "Docs' own rule for telling a reorder apart from the select-drag that " +
      "shares the strip. `grab` is the promise that the press will pick this up, " +
      "and it is the only thing that makes a gesture with no other affordance " +
      "discoverable. An unselected band keeps the strip's `cell`, because a press " +
      "there selects rather than moves.",
  },
  {
    id: "table-insert-target",
    cursor: "pointer",
    owner: "css",
    selector: ".overlay .table-insert-target",
    gesture: "Inserting a row or column at the boundary the disc sits on",
    why:
      "A control, not text — the same answer the checklist checkbox and the comment " +
      "anchor get. It is a `+` disc you press, and `pointer` is what every product " +
      "puts under a press-me affordance.",
  },
];

function cursorOf(row: CursorTarget, probe: PointerProbe | null | undefined): string | null {
  if (!row.directional) return row.cursor;
  return resizeCursorForHandle(probe?.handle ?? 0, probe?.rotation ?? 0);
}

const ROUTED = CURSOR_TARGETS.filter(
  (row): row is CursorTarget & { when: (probe: PointerProbe) => boolean } => typeof row.when === "function",
);

export const TARGET_BY_ID: Map<string, CursorTarget> = new Map(CURSOR_TARGETS.map((row) => [row.id, row]));

export function resolvePointerCursor(probe: PointerProbe = {}): PointerCursorResult {
  if (probe.overlayTarget) {
    const row = TARGET_BY_ID.get(probe.overlayTarget);
    if (!row) {
      throw new Error(
        `unknown overlay pointer target "${probe.overlayTarget}" — every hit target ` +
          "must have a row in CURSOR_TARGETS",
      );
    }
    return { target: row.id, cursor: cursorOf(row, probe) };
  }
  if (probe.onPage === false) {
    const row = TARGET_BY_ID.get("page-background")!;
    return { target: row.id, cursor: row.cursor };
  }
  for (const row of ROUTED) {
    if (row.when(probe)) return { target: row.id, cursor: cursorOf(row, probe) };
  }
  throw new Error("no pointer target matched — CURSOR_TARGETS lost its fallback row");
}
