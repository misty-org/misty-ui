/* tslint:disable */
/* eslint-disable */

/**
 * Add Animation: effect `kind` (0 Appear, 1 Fade, 2 Fly In, 3 Pulse, 4 Disappear,
 * 5 Fade Out) on shape `node`, starting `start` (0 on click, 1 with, 2 after previous).
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another number or a shape with no id; `SLIDES-TXN-0008` for a
 * timing this build does not edit.
 */
export function add_animation(index: number, node: number, kind: number, start: number): boolean;

/**
 * New Comment on slide `index`: on shape `node`, or the slide with a negative `node`, at
 * `x`, `y` in EMU, by the author `author_id` named `author`, with the host's `id` and
 * `created` time. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for empty text, an id that is not a GUID or a time that is not
 * `xsd:dateTime`; the edit's own code.
 */
export function add_comment(index: number, node: number, x: number, y: number, text: string, author_id: string, author: string, id: string, created: string): boolean;

/**
 * Arrange > Rotate > Flip Horizontal or Flip Vertical (`UX-006`): one undo step.
 *
 * # Errors
 *
 * `SLIDES-TXN-0001` for no such shape.
 */
export function arrange_flip(index: number, node: number, horizontal: boolean): boolean;

/**
 * Arrange (`UX-006`): move shape `node` of slide `index` in z-order, `order` 0 Bring
 * to Front, 1 Bring Forward, 2 Send Backward, 3 Send to Back. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another number or a shape inside a group.
 */
export function arrange_order(index: number, node: number, order: number): boolean;

/**
 * Put slide `index` on layout `layout`, an ordinal from `slide_layouts`, remapping its
 * placeholders (`PAR-07`, Home > Layout): one undo step. `false` when it is already on
 * it.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a part that is not a layout; `SLIDES-TXN-0015` in a shared session.
 */
export function change_slide_layout(index: number, layout: number): boolean;

/**
 * A chart's data as `[kind, categories, series, category…, (name, value…)…]`, every
 * item a string and a blank value empty. Names are document text.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a chart other than column, bar, line or pie.
 */
export function chart_data(index: number, node: number): string[];

/**
 * How many shapes the engine's clipboard holds.
 */
export function clipboard_shapes(): number;

/**
 * How many slides the engine's clipboard holds.
 */
export function clipboard_slides(): number;

/**
 * Close the open deck, dropping its bytes.
 */
export function close(): void;

/**
 * Own chunks through `through` are committed; the room is at `revision`.
 */
export function collab_acknowledge(through: bigint, revision: bigint): void;

/**
 * Start a shared session as participant `client` at `revision` (`COL-04`): the deck
 * open must be the room's, its seed with its log replayed.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-COL-0004` for a participant number out of range.
 */
export function collab_begin(client: bigint, revision: bigint): void;

/**
 * End the shared session.
 */
export function collab_end(): void;

/**
 * The next submission to send, as its JSON message; empty when there is none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-COL-0003` for an edit with no wire form.
 */
export function collab_flush(): string;

/**
 * Where a caret at `offset` in a shape moves to after the last arrival.
 */
export function collab_map_offset(part: number, node: number, offset: number): number;

/**
 * This participant's presence as the JSON message to send: the slide, the selected
 * shapes, and the caret (`node` 0 for none) with the selection's other end.
 */
export function collab_presence(slide: number, shapes: Uint32Array | number[], node: number, offset: number, anchor: number): string;

/**
 * Apply another participant's operations, a JSON array, at `revision`. Returns the
 * slide indexes they touched, `-2` for one not named.
 *
 * # Errors
 *
 * `SLIDES-COL-0002` when this copy no longer agrees and must join again; `SLIDES-COL-0004`
 * for a malformed message.
 */
export function collab_receive(ops: string, revision: bigint): Int32Array;

/**
 * Replay a room's log, a JSON array, on the deck just opened from its seed.
 *
 * # Errors
 *
 * `SLIDES-COL-0002` when an operation does not apply.
 */
export function collab_replay(ops: string): void;

/**
 * Whether any own edit is not yet acknowledged.
 */
export function collab_unacknowledged(): boolean;

/**
 * How many comment threads each slide has, in slide order.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function comment_counts(): Uint32Array;

/**
 * Copy shapes `nodes` of slide `index` to the engine's clipboard, which outlives the
 * deck; how many it holds.
 *
 * # Errors
 *
 * `SLIDES-WSM-0010` for a shape that cannot be copied yet.
 */
export function copy_shapes(index: number, nodes: Uint32Array | number[]): number;

/**
 * Copy slides `indices` to the engine's clipboard for the thumbnail pane (`PAR-10`),
 * which outlives the deck; how many it holds.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for no slide, too many, or one that is not there.
 */
export function copy_slides(indices: Uint32Array | number[]): number;

/**
 * Delete thread `thread`, or its reply `reply` when that is not empty. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a thread or reply the slide does not hold.
 */
export function delete_comment(index: number, thread: string, reply: string): boolean;

/**
 * Delete a shape: one edit, one undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` for a shape that cannot be removed from the file yet.
 */
export function delete_shape(index: number, node: number): void;

/**
 * Delete several shapes at once, one undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` if any one cannot be deleted yet; nothing changes then.
 */
export function delete_shapes(index: number, nodes: Uint32Array | number[]): void;

/**
 * Delete slide `index`.
 *
 * # Errors
 *
 * `SLIDES-TXN-0006` for a slide that does not exist.
 */
export function delete_slide(index: number): void;

/**
 * Apply built-in theme `theme`, colour variant `variant`; with `colors_only` the fonts
 * stay (the Variants gallery). Returns whether anything changed.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a theme or variant that is not there; `SLIDES-TXN-0010` when no
 * master has a theme to change.
 */
export function design_apply_theme(theme: number, variant: number, colors_only: boolean): boolean;

/**
 * Format Background for slide `index`, or every slide with -1: `kind` 0 solid in
 * colour `a`, 1 a linear gradient from `a` to `b` at `angle` degrees, 2 reset to the
 * layout's. Colours are `0xRRGGBB`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a bad `kind`; the slide's own error past the last slide.
 */
export function design_background(index: number, kind: number, a: number, b: number, angle: number): boolean;

/**
 * Change the slide size to `cx` by `cy` EMU; `fit` 0 ensures the content fits, 1
 * maximizes it.
 *
 * # Errors
 *
 * `SLIDES-TXN-0011` for a size outside 914400 to 51206400 EMU; `SLIDES-WSM-0006` for a bad `fit`.
 */
export function design_slide_size(cx: number, cy: number, fit: number): boolean;

/**
 * The first master's twelve theme colours now, `0xRRGGBB`; empty with no theme.
 */
export function design_theme_colors(): Uint32Array;

/**
 * The built-in themes, one line each: `name|major|minor|variants`, the variants
 * separated by `;`, each twelve `RRGGBB` separated by `,`. Static data of our own;
 * nothing from the document.
 */
export function design_themes(): string[];

/**
 * File > Info: the open deck's properties, counts and custom properties, as JSON
 * (see [`Viewer::document_info`]). Values are document text.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function document_info(): string;

/**
 * Drag handle `handle` of shape `node` to a point in slide EMU; `first` starts the
 * gesture, which `edit_break_typing` ends. Whether anything changed.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a shape or handle that is not there.
 */
export function drag_shape_handle(index: number, node: number, handle: number, x: number, y: number, first: boolean): boolean;

/**
 * Duplicate shapes `nodes` of slide `index` beside themselves; the new nodes.
 *
 * # Errors
 *
 * `SLIDES-WSM-0010` for a shape that cannot be copied yet.
 */
export function duplicate_shapes(index: number, nodes: Uint32Array | number[]): Uint32Array;

/**
 * Duplicate slide `index`; returns the copy's place.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function duplicate_slide(index: number): number;

/**
 * End the typing burst: the next keystroke is its own undo step.
 */
export function edit_break_typing(): void;

/**
 * Insert a row (0) or column (2) at `at`, or delete one (1, 3): one undo step.
 *
 * # Errors
 *
 * `SLIDES-TXN-0013` for an edit the table cannot take; `SLIDES-WSM-0006` for another number.
 */
export function edit_table(index: number, node: number, what: number, at: number): boolean;

/**
 * Edits applied since the deck opened; counts up, never down (autosave, `SAVE-01`).
 */
export function edits_applied(): number;

/**
 * Every slide of the open deck as one PDF, a page per slide, with real text.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function export_pdf(): Uint8Array;

/**
 * Find (`UX-006`): every place `query` occurs, five numbers a match: `[slide, part,
 * node, start, end]`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function find_text(query: string, match_case: boolean): Uint32Array;

/**
 * The CSS font stack a family is shown with: its bundled face first.
 */
export function font_css_stack(name: string): string;

/**
 * The regular face of the bundled family `name` renders as, for the page to register
 * as a `FontFace` when the Font list first opens, so each name is shown in its face.
 */
export function font_face_bytes(name: string): Uint8Array;

/**
 * The Font box's list, `[{n,f,k}, …]` as JSON.
 */
export function font_families(): string;

/**
 * Group the top-level shapes `nodes` of slide `index` (`PAR-03`, Ctrl+G): one undo
 * step. Returns the new group's node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for fewer than two shapes, a placeholder or a table; `SLIDES-TXN-0015` in
 * a shared session.
 */
export function group_selection(index: number, nodes: Uint32Array | number[]): number;

/**
 * The shapes directly inside group `group` of slide `index`, as [`slide_shapes`]
 * gives a slide's, each box on the slide: a second click in a group picks one
 * (`UX-015`). Empty for a node that is not a group.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function group_shapes(index: number, group: number): Float64Array;

/**
 * Insert > Header & Footer (`UX-006`) on slide `index`, or on every slide with `all`:
 * `date` and `footer` as fixed text (empty to take them away), the slide number, and
 * "Don't show on title slide". One undo step.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function header_footer(index: number, all: boolean, date: string, footer: string, slide_number: boolean, not_on_title: boolean): boolean;

/**
 * Which slides are hidden, one byte each, 1 for hidden.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function hidden_slides(): Uint8Array;

/**
 * Insert > Chart: column (0), bar (1), line (2) or pie (3), with sample data, in a box,
 * EMU; returns its node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another kind.
 */
export function insert_chart(index: number, kind: number, x: number, y: number, cx: number, cy: number): number;

/**
 * Insert > Picture: PNG or JPEG bytes on slide `index` at a box in EMU; returns its
 * node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0008` for bytes that are not a PNG or JPEG picture.
 */
export function insert_picture(index: number, bytes: Uint8Array | number[], x: number, y: number, cx: number, cy: number): number;

/**
 * Insert gallery preset `preset` on slide `index` at a box in EMU; `flags` bit 0
 * flips it horizontally, bit 1 vertically, bits 2 and 3 give a line one arrowhead or
 * two. Named `label` and a number. Returns its node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a name the preset table lacks.
 */
export function insert_preset(index: number, preset: string, label: string, x: number, y: number, cx: number, cy: number, flags: number): number;

/**
 * Insert a text box (0), rectangle (1), oval (2), line (3) or arrow (4) on slide
 * `index` at a box in EMU; returns its node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another kind.
 */
export function insert_shape(index: number, kind: number, x: number, y: number, cx: number, cy: number): number;

/**
 * Insert > Table: `rows` by `columns` on slide `index` in a box, EMU; returns its node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for no rows or columns, or more than 75.
 */
export function insert_table(index: number, rows: number, columns: number, x: number, y: number, cx: number, cy: number): number;

/**
 * Insert > WordArt (`UX-006`): style `style` of [`WORDART_STYLES`] at this box
 * (EMU) on slide `index`, on top: one undo step. Returns its node.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a style that is not one.
 */
export function insert_wordart(index: number, style: number, x: number, y: number, cx: number, cy: number): number;

/**
 * The width of the picture the last [`render_slide_rgba`] returned.
 */
export function last_rgba_width(): number;

/**
 * Move effect `from` of slide `index` to `to`.
 *
 * # Errors
 *
 * `SLIDES-TXN-0004` for a place past the end.
 */
export function move_animation(index: number, from: number, to: number): boolean;

/**
 * Move shape `node` of slide `index` to place `to` in z-order, 0 the back. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 */
export function move_shape_z(index: number, node: number, to: number): boolean;

/**
 * Move slide `from` to place `to`.
 *
 * # Errors
 *
 * `SLIDES-TXN-0006` for a place past the end.
 */
export function move_slide(from: number, to: number): void;

/**
 * New Slide on layout `layout` at place `at`; returns the place.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a layout that is not one; `SLIDES-TXN-0006` for a bad place.
 */
export function new_slide(at: number, layout: number): number;

/**
 * Slide `index`'s notes body, `[part, node]`, made first with `create`; empty when there
 * is none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0007` when the notes slide could not be built; the edit's own code.
 */
export function notes_body(index: number, create: boolean): Uint32Array;

/**
 * Open a deck's bytes into the session, replacing any deck open before. A deck
 * that cannot be opened leaves the previous one in place.
 *
 * # Errors
 *
 * The reader's own code when the bytes cannot be read as a presentation at all.
 */
export function open(bytes: Uint8Array | number[]): void;

/**
 * File > New: open the built-in blank presentation, one Title Slide, replacing any
 * deck open before.
 *
 * # Errors
 *
 * `SLIDES-WSM-0007` if the blank deck could not be built, which a correct build never does.
 */
export function open_blank(): void;

/**
 * File > New from a template (`PAR-18`): the blank presentation in built-in theme
 * `theme` (an index of `design_themes`), replacing any deck open before.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a theme that is not there; `SLIDES-WSM-0007` if the blank deck could
 * not be built.
 */
export function open_template(theme: number): void;

/**
 * Animation Painter (`UX-006`): shape `to` on slide `index` gets shape `from`'s
 * effects in place of its own.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a shape with no id or a source with no effect to copy.
 */
export function paint_animation(index: number, from: number, to: number): boolean;

/**
 * Paste the engine's clipboard onto slide `index`, one undo step; the new nodes.
 *
 * # Errors
 *
 * `SLIDES-WSM-0010` for a shape that cannot be pasted onto this slide.
 */
export function paste_shapes(index: number): Uint32Array;

/**
 * Paste the engine's slides at place `at`, one undo step: `[first place, how many,
 * objects left out]`, the last only when they came from another deck.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a place past the end; the edit's own code.
 */
export function paste_slides(at: number): Uint32Array;

/**
 * Picture `node`'s crop: left, top, right, bottom, thousandths of a percent.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node that is not a picture.
 */
export function picture_crop(index: number, node: number): Int32Array;

/**
 * The Shapes gallery's icon for preset `name` at `w` by `h` units, as SVG path data
 * ([`preset_outline`]); empty for a name the table lacks (`SHAPE-01`).
 */
export function preset_icon(name: string, w: number, h: number): string;

/**
 * The names of every preset shape the geometry engine has, sorted, for the Shapes
 * gallery (`SHAPE-01`).
 */
export function preset_names(): string[];

/**
 * The collaboration protocol's version.
 */
export function protocol_version(): number;

/**
 * Redo the latest undone edit. Returns the slide it changed, or -1.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function redo(): number;

/**
 * Register one CJK font slice, as fetched: `variant` is its directory
 * (`jp-sans-400`), `bytes` the WOFF2 file. Returns how many characters it maps.
 *
 * # Errors
 *
 * An unknown variant, bytes that are not a readable face (a 404 page, a truncated
 * download), or a registry past its size cap: each refused rather than stored.
 */
export function register_font_slice(variant: string, bytes: Uint8Array | number[]): number;

/**
 * Delete effect `at` of slide `index`.
 *
 * # Errors
 *
 * `SLIDES-TXN-0004` for a place past the end.
 */
export function remove_animation(index: number, at: number): boolean;

/**
 * Remove a custom property by name. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function remove_custom_property(name: string): boolean;

/**
 * Rename shape `node` of slide `index`. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 */
export function rename_shape(index: number, node: number, name: string): boolean;

/**
 * Draw slide `index` (from 0) `width` pixels wide, as PNG bytes.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck, `SLIDES-WSM-0002` for a width outside 1 to 4096,
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function render_slide_png(index: number, width: number): Uint8Array;

/**
 * Slide `index` as PNG with the shapes `nodes` hidden, for a show's animation steps.
 *
 * # Errors
 *
 * As [`render_slide_png`].
 */
export function render_slide_png_hiding(index: number, width: number, nodes: Uint32Array | number[]): Uint8Array;

/**
 * Draw slide `index` (from 0) about `width` pixels wide, as straight RGBA. The
 * width actually drawn is `pixels.length / 4 / height`; ask
 * [`last_rgba_width`] for it.
 *
 * # Errors
 *
 * As [`render_slide_png`], and `SLIDES-WSM-0003` if the picture cannot be read back.
 */
export function render_slide_rgba(index: number, width: number): Uint8Array;

/**
 * The Animation Styles gallery: shape `node`'s effects become `kind`; -1 removes them.
 *
 * # Errors
 *
 * As [`add_animation`].
 */
export function replace_animation(index: number, node: number, kind: number): boolean;

/**
 * Replace All (`UX-006`): every match of `query` becomes `with`, one undo step;
 * returns the count.
 *
 * # Errors
 *
 * The edit's own `SLIDES-TXN` code; nothing changes.
 */
export function replace_text_all(query: string, _with: string, match_case: boolean): number;

/**
 * Replace (`UX-006`): the match at `[start, end)` of a shape becomes `with`.
 *
 * # Errors
 *
 * The edit's own `SLIDES-TXN` code.
 */
export function replace_text_one(part: number, node: number, start: number, end: number, _with: string): boolean;

/**
 * Reply to thread `thread` of slide `index`. One undo step.
 *
 * # Errors
 *
 * As [`add_comment`], and `SLIDES-WSM-0006` for a thread the slide does not hold.
 */
export function reply_comment(index: number, thread: string, text: string, author_id: string, author: string, id: string, created: string): boolean;

/**
 * Reset Picture, or with `and_size` Reset Picture & Size.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node that is not a picture.
 */
export function reset_picture(index: number, node: number, and_size: boolean): boolean;

/**
 * Home > Reset (`UX-006`): slide `index`'s placeholders back to their layout's
 * position, size and look. One undo step.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function reset_slide(index: number): boolean;

/**
 * Resolve thread `thread`, or reopen it. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a thread the slide does not hold.
 */
export function resolve_comment(index: number, thread: string, resolved: boolean): boolean;

/**
 * The open deck as a `.pptx` file, through the writer. Unedited, it is the file
 * that was opened, byte for byte.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; the writer's own code if it refuses.
 */
export function save_deck(): Uint8Array;

/**
 * The deck as a file of another type (File > Save As): `pptx`, `ppsx`, `potx`, or a
 * macro-enabled one. `drop_macros` is the user's yes to losing a macro project.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another extension; the writer's `SLIDES-SAV-*` code for a pair it
 * refuses, or a macro project not confirmed for removal.
 */
export function save_deck_as(extension: string, drop_macros: boolean): Uint8Array;

/**
 * Add Section at slide `index` (`UX-006`), with ids the page makes: `id` for it, and
 * `default_id` for the "Default Section" a deck with none gets before it.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a bad name or id, or a slide that already starts a section.
 */
export function section_add(index: number, name: string, id: string, default_id: string): boolean;

/**
 * Remove section `at` (`UX-006`); its slides join the section before it.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for no such section.
 */
export function section_remove(at: number): boolean;

/**
 * Rename section `at` (`UX-006`).
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for no such section or a bad name.
 */
export function section_rename(at: number, name: string): boolean;

/**
 * Slide `index`'s shapes for the Selection Pane, front first, JSON.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function selection_list(index: number): string;

/**
 * Effect Options, Duration and Delay of effect `at` on slide `index` (`UX-006`):
 * `option` as [`misty_slides_transaction::EffectOption::from_code`] numbers it (99
 * keeps the effect's own), `ms` and `delay` in milliseconds.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for an effect this build does not write.
 */
export function set_animation(index: number, at: number, option: number, ms: number, delay: number): boolean;

/**
 * Set when effect `at` of slide `index` starts.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another number.
 */
export function set_animation_start(index: number, at: number, start: number): boolean;

/**
 * Change a chart's data, in [`chart_data`]'s form: one undo step. A value that is not
 * a number is blank.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a malformed list, or a chart of the file given another shape.
 */
export function set_chart_data(index: number, node: number, data: string[]): boolean;

/**
 * Set the region Han characters in a Latin-font run default to, as the system
 * locale does for PowerPoint. Accepts `jp`/`sc`/`tc`/`kr` or a language tag (`ja`,
 * `zh-CN`, `zh-TW`, `ko`). Returns whether it was understood; an unknown value
 * leaves the default as it was.
 */
export function set_cjk_default_region(code: string): boolean;

/**
 * Add or change a custom property: `kind` 0 text, 1 number, 2 date (`YYYY-MM-DD`),
 * 3 yes or no. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for an empty name, an unknown kind, or a value not of the kind.
 */
export function set_custom_property(name: string, kind: number, value: string): boolean;

/**
 * Give a File > Info property a value; empty removes it. One undo step. Whether
 * anything changed.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck, `SLIDES-WSM-0006` for a key not in [`PROPERTY_KEYS`].
 */
export function set_document_property(key: string, value: string): boolean;

/**
 * Crop: picture `node` cropped to `l, t, r, b` and placed at `x, y, cx, cy`, as one
 * undo step (`UX-003`).
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a crop past the bounds, or a node that is not a picture.
 */
export function set_picture_crop(index: number, node: number, l: number, t: number, r: number, b: number, x: number, y: number, cx: number, cy: number): void;

/**
 * Picture Styles: one of [`PICTURE_STYLES`], by name.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a name the gallery lacks, or a node that is not a picture.
 */
export function set_picture_style(index: number, node: number, name: string): boolean;

/**
 * Give shape `node` of slide `index` this alt text (`PAR-44`); empty removes it. One
 * undo step.
 *
 * # Errors
 *
 * `SLIDES-TXN-0001` for no such shape.
 */
export function set_shape_alt_text(index: number, node: number, text: string): boolean;

/**
 * Shape Fill: `none` or a colour, as [`parse_color`] reads it.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a colour it cannot read, or a node that takes no fill.
 */
export function set_shape_fill(index: number, node: number, spec: string): boolean;

/**
 * Hide shape `node` of slide `index`, or show it. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 */
export function set_shape_hidden(index: number, node: number, hidden: boolean): boolean;

/**
 * Insert > Link (`UX-006`): shape `node` of slide `index` links to `url` on a click,
 * or, with an empty `url`, its link is taken away. One undo step. Stored, never
 * fetched.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for an address other than `http:`, `https:` or `mailto:`.
 */
export function set_shape_link(index: number, node: number, url: string): boolean;

/**
 * Shape Outline: `what` 0 colour, 1 weight in EMU, 2 dash, 3 arrowheads.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a value it cannot read.
 */
export function set_shape_outline(index: number, node: number, what: number, value: string): boolean;

/**
 * Shape Styles: theme style `row`, `column` of the gallery.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a style the gallery lacks.
 */
export function set_shape_style(index: number, node: number, row: number, column: number): boolean;

/**
 * Place a shape at a box, in EMU, rotated in 60000ths of a degree: one edit, one
 * undo step. A drag calls this once, at its end.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003`; `SLIDES-TXN-0001` for no such shape.
 */
export function set_shape_transform(index: number, node: number, x: number, y: number, cx: number, cy: number, rotation: number): void;

/**
 * Place several shapes at once, one undo step: `boxes` is `node, x, y, cx, cy, rot`
 * for each, rotation in 60000ths of a degree.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a list not in sixes; the edit's own code.
 */
export function set_shape_transforms(index: number, boxes: Float64Array | number[]): void;

/**
 * Hide slide `index` in a slide show, or show it again.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function set_slide_hidden(index: number, hidden: boolean): void;

/**
 * Give slide `index` a transition (0 none, 1 cut, 2 fade, 3 push, 4 wipe, 5 split,
 * 6 cover, 7 uncover, 8 zoom, 9 reveal) with Effect Options choice `option` (99, or
 * one the kind does not offer, for its default), lasting `ms` milliseconds.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another kind.
 */
export function set_slide_transition(index: number, kind: number, option: number, ms: number): boolean;

/**
 * Type a cell's text: one undo step. Returns whether anything changed.
 *
 * # Errors
 *
 * `SLIDES-TXN-0013` for a cell that is not there.
 */
export function set_table_cell_text(index: number, node: number, row: number, column: number, text: string): boolean;

/**
 * Give a table a style by id: one undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for an id that is not a GUID, or a node with no table.
 */
export function set_table_style(index: number, node: number, style: string): boolean;

/**
 * Advance Slide on slide `index` (`UX-004`): `on_click`, and after `after_ms`
 * milliseconds, `u32::MAX` for no timer.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function set_transition_advance(index: number, on_click: boolean, after_ms: number): boolean;

/**
 * Shape `node` of slide `index`'s alt text (`PAR-44`); empty when it has none.
 *
 * # Errors
 *
 * `SLIDES-TXN-0001` for no such shape.
 */
export function shape_alt_text(index: number, node: number): string;

/**
 * Shape `node`'s yellow adjust handles on slide `index`: x and y in slide EMU, each.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node the slide's top level lacks.
 */
export function shape_handles(index: number, node: number): Float64Array;

/**
 * The address shape `node` of slide `index` links to; empty for a link from the file
 * and `undefined` for none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function shape_link(index: number, node: number): string | undefined;

/**
 * The name of shape `node` on slide `index`: document text, for `textContent` only.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function shape_name(index: number, node: number): string;

/**
 * How each slide advances in a slide show (`UX-004`), two numbers a slide in order:
 * 1 when a click advances it (else 0), then Advance Slide After in milliseconds plus
 * one, 0 for none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` when no deck is open.
 */
export function show_advance(): Uint32Array;

/**
 * How each slide takes part in a slide show, two numbers a slide in order:
 * flags (1: hidden, 2: has a transition, 4: the transition is played as it is,
 * not as a stand-in fade), then the transition's duration in milliseconds.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` when no deck is open.
 */
export function show_plan(): Uint32Array;

/**
 * The Animation Pane's list for slide `index`: nine numbers an effect, `[node (-1
 * for none), kind (-1 for another), class, start, ms, x, y, cx, cy, option, delay]`,
 * class 1 entrance, 2 emphasis, 3 exit, 0 other; the box in EMU, zero for a shape
 * the editor cannot select; option as
 * [`misty_slides_transaction::EffectOption::code`], -1 for none; delay in ms.
 *
 * # Errors
 *
 * `SLIDES-TXN-0008` for a timing this build does not edit.
 */
export function slide_animations(index: number): Float64Array;

/**
 * Slide `index`'s comment threads, JSON (`UX-011`).
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_comments(index: number): string;

/**
 * How many slides the open deck has.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` when no deck is open.
 */
export function slide_count(): number;

/**
 * The CJK slices the last drawn slide wanted and did not have, as JSON
 * `[{"chain":["jp-sans-400","sc-sans-400",…],"chars":"日本語"}]`.
 *
 * `chain` is where to look for each character, in order: the variant meant for
 * it, then the same style and weight in the other regions. A host fetches, for
 * each character, the slice of the first variant in the chain whose ranges hold
 * it, registers them, and draws again; an empty array means every character was
 * drawn in the face meant for it. Empty, too, when there is no deck.
 */
export function slide_font_needs(): string;

/**
 * The layout ordinal slide `index` is on, or -1.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function slide_layout(index: number): bigint;

/**
 * The deck's layouts for the New Slide gallery: `[ordinal, name, ordinal, name, …]`.
 * A name is document text: the page shows it through `textContent` only.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function slide_layouts(): string[];

/**
 * The speaker notes of slide `index` as plain text, for Presenter View; empty
 * when it has none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_notes(index: number): string;

/**
 * Slide `index` in Outline View (`UX-006`): `[part, title, body]`, a node being -1
 * where the slide has no such placeholder.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_outline(index: number): BigInt64Array;

/**
 * Slide `index`'s ten theme colours, as the colour pickers show them.
 *
 * # Errors
 *
 * `SLIDES-RND-*` for a slide that is not there.
 */
export function slide_palette(index: number): string[];

/**
 * What slide `index` left out when drawn, one line each: counts, feature names
 * and part names, never document content.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_report(index: number): string[];

/**
 * The deck's sections for the thumbnail pane (`UX-006`): two strings a section, its
 * name (document text) and the place of its first slide.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function slide_sections(): string[];

/**
 * The shapes on slide `index` the editor can select, back to front, seven numbers
 * each: node, x, y, cx, cy (EMU), rotation (60000ths of a degree), and flags
 * (`ShapeBox`'s bits). No document text crosses.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_shapes(index: number): Float64Array;

/**
 * The slide size in EMU, `[width, height]`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` when no deck is open.
 */
export function slide_size(): Float64Array;

/**
 * The transition effect into slide `index`, by its element name (`push`), or
 * empty when it has none. For the show's report of what it played as a fade.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_transition(index: number): string;

/**
 * A cell's plain text, a line feed between paragraphs. Document text: the page shows
 * it through a form field's value only.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a cell that is not there.
 */
export function table_cell_text(index: number, node: number, row: number, column: number): string;

/**
 * A table's rows, columns, each column's width and each row's height, EMU.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node that holds no table.
 */
export function table_shape(index: number, node: number): Float64Array;

/**
 * The style id a table names, or empty.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node that holds no table.
 */
export function table_style(index: number, node: number): string;

/**
 * Table Design's styles: `[id, name, id, name, …]`. Names are document text.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function table_styles(): string[];

/**
 * A text body's paragraphs and runs, JSON, for the notes editor.
 *
 * # Errors
 *
 * `SLIDES-WSM-0005` when the shape has no text.
 */
export function text_body_runs(part: number, node: number): string;

/**
 * The caret at `offset`: `[x1, y1, x2, y2]`, its top and bottom in slide EMU.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_caret(index: number, part: number, node: number, offset: number): Float64Array;

/**
 * Change Case over `[start, end)` (`PAR-20`): `mode` `sentence`, `lower`, `upper`,
 * `title` or `toggle`. One undo step; each run keeps its look.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for another mode or a range past the text.
 */
export function text_change_case(part: number, node: number, start: number, end: number, mode: string): boolean;

/**
 * Delete `[start, end)`. Returns whether anything changed.
 *
 * # Errors
 *
 * The edit's own `SLIDES-TXN` code; nothing changes.
 */
export function text_delete(part: number, node: number, start: number, end: number): boolean;

/**
 * Bits 1, 2 and 4: bold, italic and underline of the character before `offset`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_format_state(part: number, node: number, offset: number): number;

/**
 * Increase (`up`) or Decrease Font Size over `[start, end)`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a range past the text; the edit's own `SLIDES-TXN` code.
 */
export function text_grow(part: number, node: number, start: number, end: number, up: boolean): boolean;

/**
 * The text box under a point of slide `index`, in slide EMU: `[part, node, offset]`,
 * or empty when there is none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function text_hit(index: number, x: number, y: number): Float64Array;

/**
 * Insert `text` at `at`. `typing` joins it to the keystrokes before it in one undo step.
 * Returns whether anything changed.
 *
 * # Errors
 *
 * The edit's own `SLIDES-TXN` code; nothing changes.
 */
export function text_insert(part: number, node: number, at: number, text: string, typing: boolean): boolean;

/**
 * A shape's text length in characters, a paragraph break counting one.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_length(part: number, node: number): number;

/**
 * Where the caret goes on Home (0), End (1), Up (2) or Down (3).
 *
 * # Errors
 *
 * `SLIDES-WSM-0005` for another number; `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_navigate(index: number, part: number, node: number, offset: number, how: number): number;

/**
 * The offset in a shape's body nearest a point in slide EMU, for a drag.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_offset_near(index: number, part: number, node: number, x: number, y: number): number;

/**
 * Paste formatted text from another application over `[start, end)` (`PAR-11`), one
 * undo step: `texts` the runs, `looks` five numbers a run (bold, italic, underline as
 * -1 unsaid, 0 or 1; size in hundredths of a point and colour as `0xRRGGBB`, -1
 * unsaid), `lists` two a pasted paragraph (0 plain, 1 bulleted, 2 numbered; level).
 * Where the caret lands.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a range past the text, lists not in twos or looks not in fives, or
 * past the paste bound of 262144 characters; the edit's own code.
 */
export function text_paste_rich(part: number, node: number, start: number, end: number, texts: string[], looks: Int32Array | number[], lists: Uint8Array | number[]): number;

/**
 * Replace a shape's whole text, a line feed starting a paragraph, as one undo step
 * (`UX-006`, Outline View).
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` for a shape with no text; the edit's own `SLIDES-TXN` code.
 */
export function text_replace_all(part: number, node: number, text: string): boolean;

/**
 * What the Font, Size, alignment and Bullets controls, and the Font dialog, show for
 * the character before `offset`, as [`Viewer::run_state`] lists them.
 *
 * # Errors
 *
 * `SLIDES-WSM-0005` when the shape has no text.
 */
export function text_run_state(part: number, node: number, offset: number): string[];

/**
 * The selection `[start, end)` as quadrilaterals, eight numbers each, in slide EMU.
 *
 * # Errors
 *
 * `SLIDES-WSM-0004` when the shape has no text.
 */
export function text_selection(index: number, part: number, node: number, start: number, end: number): Float64Array;

/**
 * The Font dialog's OK over `[start, end)` (`PAR-20`): `fields` alternate a name and
 * its value, as [`Viewer::set_font`] reads them. One undo step.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a field or value it cannot read, or an odd count; the edit's own
 * `SLIDES-TXN` code.
 */
export function text_set_font(part: number, node: number, start: number, end: number, fields: string[]): boolean;

/**
 * Paragraph alignment (`what` 0: `l`, `ctr`, `r`, `just`), Bullets (`what` 1: `on`,
 * `off`, `toggle` or a gallery style), Numbering (`what` 2: `toggle`, `off` or a
 * scheme), List Level (`what` 3: `up`, `down`) or Line Spacing (`what` 4: lines) for
 * the paragraphs `[start, end)` touches (`PAR-06`).
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a value it cannot read; the edit's own `SLIDES-TXN` code.
 */
export function text_set_paragraphs(part: number, node: number, start: number, end: number, what: number, value: string): boolean;

/**
 * Set a Font group value over `[start, end)`: `what` 0 font name, 1 size in points,
 * 2 font colour, 3 highlight (a colour as [`parse_color`] reads it, or empty to clear),
 * 4 character spacing in points (empty for normal), 5 clear all formatting.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a value it cannot read; the edit's own `SLIDES-TXN` code.
 */
export function text_set_run(part: number, node: number, start: number, end: number, what: number, value: string): boolean;

/**
 * The plain text of `[start, end)`, for Copy and Cut.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a range past the text.
 */
export function text_slice(part: number, node: number, start: number, end: number): string;

/**
 * Toggle bold (0), italic (1) or underline (2) over `[start, end)`.
 *
 * # Errors
 *
 * `SLIDES-WSM-0005` for another number; the edit's own `SLIDES-TXN` code.
 */
export function text_toggle(part: number, node: number, start: number, end: number, which: number): boolean;

/**
 * The transition into slide `index` for the Transitions tab: `[kind, ms, option,
 * on_click, after]`. `kind` as [`misty_slides_transaction::TransitionKind::from_code`]
 * numbers it, 99 for an effect the tab does not offer; `option` as
 * [`misty_slides_transaction::TransitionOption::from_code`], 99 for none; `on_click`
 * 1 or 0; `after` the Advance Slide After time in milliseconds plus one, 0 for none.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function transition_choice(index: number): Uint32Array;

/**
 * The direction of the transition into slide `index` (`l`, `u`, `horz out`), as
 * the show plays push, wipe and split; empty for an effect without one.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function transition_direction(index: number): string;

/**
 * Apply To All: every slide gets slide `index`'s transition.
 *
 * # Errors
 *
 * `SLIDES-RND-0003` for a slide that does not exist.
 */
export function transition_to_all(index: number): boolean;

/**
 * Undo the latest edit. Returns the slide it changed, or -1.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck.
 */
export function undo(): number;

/**
 * `[can undo, can redo]`, each 0 or 1.
 */
export function undo_state(): Uint8Array;

/**
 * Ungroup group `node` of slide `index` (`PAR-03`, Ctrl+Shift+G): one undo step.
 * Returns the children's nodes, back to front.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for a node that is not a group; `SLIDES-TXN-0015` in a shared session.
 */
export function ungroup_shape(index: number, node: number): Uint32Array;

/**
 * The engine's version.
 */
export function version(): string;

/**
 * The WordArt gallery's names, in order, for the page (`UX-006`).
 */
export function wordart_styles(): string[];

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly add_animation: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly add_comment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number) => [number, number, number];
    readonly arrange_flip: (a: number, b: number, c: number) => [number, number, number];
    readonly arrange_order: (a: number, b: number, c: number) => [number, number, number];
    readonly change_slide_layout: (a: number, b: number) => [number, number, number];
    readonly chart_data: (a: number, b: number) => [number, number, number, number];
    readonly clipboard_shapes: () => number;
    readonly clipboard_slides: () => number;
    readonly close: () => void;
    readonly collab_acknowledge: (a: bigint, b: bigint) => void;
    readonly collab_begin: (a: bigint, b: bigint) => [number, number];
    readonly collab_end: () => void;
    readonly collab_flush: () => [number, number, number, number];
    readonly collab_map_offset: (a: number, b: number, c: number) => number;
    readonly collab_presence: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly collab_receive: (a: number, b: number, c: bigint) => [number, number, number, number];
    readonly collab_replay: (a: number, b: number) => [number, number];
    readonly collab_unacknowledged: () => number;
    readonly comment_counts: () => [number, number, number, number];
    readonly copy_shapes: (a: number, b: number, c: number) => [number, number, number];
    readonly copy_slides: (a: number, b: number) => [number, number, number];
    readonly delete_comment: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly delete_shape: (a: number, b: number) => [number, number];
    readonly delete_shapes: (a: number, b: number, c: number) => [number, number];
    readonly delete_slide: (a: number) => [number, number];
    readonly design_apply_theme: (a: number, b: number, c: number) => [number, number, number];
    readonly design_background: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly design_slide_size: (a: number, b: number, c: number) => [number, number, number];
    readonly design_theme_colors: () => [number, number];
    readonly design_themes: () => [number, number];
    readonly document_info: () => [number, number, number, number];
    readonly drag_shape_handle: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly duplicate_shapes: (a: number, b: number, c: number) => [number, number, number, number];
    readonly duplicate_slide: (a: number) => [number, number, number];
    readonly edit_break_typing: () => void;
    readonly edit_table: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly edits_applied: () => number;
    readonly export_pdf: () => [number, number, number, number];
    readonly find_text: (a: number, b: number, c: number) => [number, number, number, number];
    readonly font_css_stack: (a: number, b: number) => [number, number];
    readonly font_face_bytes: (a: number, b: number) => [number, number];
    readonly font_families: () => [number, number];
    readonly group_selection: (a: number, b: number, c: number) => [number, number, number];
    readonly group_shapes: (a: number, b: number) => [number, number, number, number];
    readonly header_footer: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly hidden_slides: () => [number, number, number, number];
    readonly insert_chart: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly insert_picture: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly insert_preset: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly insert_shape: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly insert_table: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly insert_wordart: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly last_rgba_width: () => number;
    readonly move_animation: (a: number, b: number, c: number) => [number, number, number];
    readonly move_shape_z: (a: number, b: number, c: number) => [number, number, number];
    readonly move_slide: (a: number, b: number) => [number, number];
    readonly new_slide: (a: number, b: number) => [number, number, number];
    readonly notes_body: (a: number, b: number) => [number, number, number, number];
    readonly open: (a: number, b: number) => [number, number];
    readonly open_blank: () => [number, number];
    readonly open_template: (a: number) => [number, number];
    readonly paint_animation: (a: number, b: number, c: number) => [number, number, number];
    readonly paste_shapes: (a: number) => [number, number, number, number];
    readonly paste_slides: (a: number) => [number, number, number, number];
    readonly picture_crop: (a: number, b: number) => [number, number, number, number];
    readonly preset_icon: (a: number, b: number, c: number, d: number) => [number, number];
    readonly preset_names: () => [number, number];
    readonly protocol_version: () => number;
    readonly redo: () => [number, number, number];
    readonly register_font_slice: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly remove_animation: (a: number, b: number) => [number, number, number];
    readonly remove_custom_property: (a: number, b: number) => [number, number, number];
    readonly rename_shape: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly render_slide_png: (a: number, b: number) => [number, number, number, number];
    readonly render_slide_png_hiding: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly render_slide_rgba: (a: number, b: number) => [number, number, number, number];
    readonly replace_animation: (a: number, b: number, c: number) => [number, number, number];
    readonly replace_text_all: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly replace_text_one: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly reply_comment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly reset_picture: (a: number, b: number, c: number) => [number, number, number];
    readonly reset_slide: (a: number) => [number, number, number];
    readonly resolve_comment: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly save_deck: () => [number, number, number, number];
    readonly save_deck_as: (a: number, b: number, c: number) => [number, number, number, number];
    readonly section_add: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly section_remove: (a: number) => [number, number, number];
    readonly section_rename: (a: number, b: number, c: number) => [number, number, number];
    readonly selection_list: (a: number) => [number, number, number, number];
    readonly set_animation: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly set_animation_start: (a: number, b: number, c: number) => [number, number, number];
    readonly set_chart_data: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_cjk_default_region: (a: number, b: number) => number;
    readonly set_custom_property: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly set_document_property: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_picture_crop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
    readonly set_picture_style: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_shape_alt_text: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_shape_fill: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_shape_hidden: (a: number, b: number, c: number) => [number, number, number];
    readonly set_shape_link: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_shape_outline: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly set_shape_style: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_shape_transform: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly set_shape_transforms: (a: number, b: number, c: number) => [number, number];
    readonly set_slide_hidden: (a: number, b: number) => [number, number];
    readonly set_slide_transition: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_table_cell_text: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly set_table_style: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly set_transition_advance: (a: number, b: number, c: number) => [number, number, number];
    readonly shape_alt_text: (a: number, b: number) => [number, number, number, number];
    readonly shape_handles: (a: number, b: number) => [number, number, number, number];
    readonly shape_link: (a: number, b: number) => [number, number, number, number];
    readonly shape_name: (a: number, b: number) => [number, number, number, number];
    readonly show_advance: () => [number, number, number, number];
    readonly show_plan: () => [number, number, number, number];
    readonly slide_animations: (a: number) => [number, number, number, number];
    readonly slide_comments: (a: number) => [number, number, number, number];
    readonly slide_count: () => [number, number, number];
    readonly slide_font_needs: () => [number, number];
    readonly slide_layout: (a: number) => [bigint, number, number];
    readonly slide_layouts: () => [number, number, number, number];
    readonly slide_notes: (a: number) => [number, number, number, number];
    readonly slide_outline: (a: number) => [number, number, number, number];
    readonly slide_palette: (a: number) => [number, number, number, number];
    readonly slide_report: (a: number) => [number, number, number, number];
    readonly slide_sections: () => [number, number, number, number];
    readonly slide_shapes: (a: number) => [number, number, number, number];
    readonly slide_size: () => [number, number, number, number];
    readonly slide_transition: (a: number) => [number, number, number, number];
    readonly table_cell_text: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly table_shape: (a: number, b: number) => [number, number, number, number];
    readonly table_style: (a: number, b: number) => [number, number, number, number];
    readonly table_styles: () => [number, number, number, number];
    readonly text_body_runs: (a: number, b: number) => [number, number, number, number];
    readonly text_caret: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly text_change_case: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly text_delete: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly text_format_state: (a: number, b: number, c: number) => [number, number, number];
    readonly text_grow: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly text_hit: (a: number, b: number, c: number) => [number, number, number, number];
    readonly text_insert: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly text_length: (a: number, b: number) => [number, number, number];
    readonly text_navigate: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly text_offset_near: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly text_paste_rich: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly text_replace_all: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly text_run_state: (a: number, b: number, c: number) => [number, number, number, number];
    readonly text_selection: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly text_set_font: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly text_set_paragraphs: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly text_set_run: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly text_slice: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly text_toggle: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly transition_choice: (a: number) => [number, number, number, number];
    readonly transition_direction: (a: number) => [number, number, number, number];
    readonly transition_to_all: (a: number) => [number, number, number];
    readonly undo: () => [number, number, number];
    readonly undo_state: () => [number, number];
    readonly ungroup_shape: (a: number, b: number) => [number, number, number, number];
    readonly version: () => [number, number];
    readonly wordart_styles: () => [number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
