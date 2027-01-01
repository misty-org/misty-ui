/* tslint:disable */
/* eslint-disable */

export function add_animation(index: number, node: number, kind: number, start: number): boolean;

export function add_comment(index: number, node: number, x: number, y: number, text: string, author_id: string, author: string, id: string, created: string): boolean;

/**
 * Arrange > Rotate > Flip Horizontal or Flip Vertical: one undo step.
 *
 * # Errors
 *
 * `SLIDES-TXN-0001` for no such shape.
 */
export function arrange_flip(index: number, node: number, horizontal: boolean): boolean;

export function arrange_order(index: number, node: number, order: number): boolean;

export function change_slide_layout(index: number, layout: number): boolean;

export function chart_data(index: number, node: number): string[];

export function clipboard_shapes(): number;

export function clipboard_slides(): number;

export function close(): void;

export function comment_counts(): Uint32Array;

export function copy_shapes(index: number, nodes: Uint32Array | number[]): number;

export function copy_slides(indices: Uint32Array | number[]): number;

export function delete_comment(index: number, thread: string, reply: string): boolean;

export function delete_shape(index: number, node: number): void;

export function delete_shapes(index: number, nodes: Uint32Array | number[]): void;

/**
 * Delete slide `index`.
 *
 * # Errors
 *
 * `SLIDES-TXN-0006` for a slide that does not exist.
 */
export function delete_slide(index: number): void;

export function design_apply_theme(theme: number, variant: number, colors_only: boolean): boolean;

export function design_background(index: number, kind: number, a: number, b: number, angle: number): boolean;

export function design_slide_size(cx: number, cy: number, fit: number): boolean;

export function design_themes(): string[];

export function document_info(): string;

export function drag_shape_handle(index: number, node: number, handle: number, x: number, y: number, first: boolean): boolean;

export function duplicate_shapes(index: number, nodes: Uint32Array | number[]): Uint32Array;

export function duplicate_slide(index: number): number;

export function edit_break_typing(): void;

export function edit_table(index: number, node: number, what: number, at: number): boolean;

export function edits_applied(): number;

export function export_pdf(): Uint8Array;

export function find_text(query: string, match_case: boolean): Uint32Array;

export function font_css_stack(name: string): string;

export function font_face_bytes(name: string): Uint8Array;

export function font_families(): string;

export function group_selection(index: number, nodes: Uint32Array | number[]): number;

export function group_shapes(index: number, group: number): Float64Array;

export function header_footer(index: number, all: boolean, date: string, footer: string, slide_number: boolean, not_on_title: boolean): boolean;

export function hidden_slides(): Uint8Array;

export function insert_chart(index: number, kind: number, x: number, y: number, cx: number, cy: number): number;

export function insert_picture(index: number, bytes: Uint8Array | number[], x: number, y: number, cx: number, cy: number): number;

export function insert_preset(index: number, preset: string, label: string, x: number, y: number, cx: number, cy: number, flags: number): number;

export function insert_shape(index: number, kind: number, x: number, y: number, cx: number, cy: number): number;

export function insert_table(index: number, rows: number, columns: number, x: number, y: number, cx: number, cy: number): number;

export function insert_wordart(index: number, style: number, x: number, y: number, cx: number, cy: number): number;

export function move_animation(index: number, from: number, to: number): boolean;

export function move_shape_z(index: number, node: number, to: number): boolean;

export function move_slide(from: number, to: number): void;

export function new_slide(at: number, layout: number): number;

export function notes_body(index: number, create: boolean): Uint32Array;

export function open(bytes: Uint8Array | number[]): void;

export function open_blank(): void;

export function open_template(theme: number): void;

export function paint_animation(index: number, from: number, to: number): boolean;

export function paste_shapes(index: number): Uint32Array;

export function paste_slides(at: number): Uint32Array;

export function picture_crop(index: number, node: number): Int32Array;

export function preset_icon(name: string, w: number, h: number): string;

export function preset_names(): string[];

export function redo(): number;

export function register_font_slice(variant: string, bytes: Uint8Array | number[]): number;

export function remove_animation(index: number, at: number): boolean;

export function remove_custom_property(name: string): boolean;

export function rename_shape(index: number, node: number, name: string): boolean;

export function render_slide_png(index: number, width: number): Uint8Array;

export function render_slide_png_hiding(index: number, width: number, nodes: Uint32Array | number[]): Uint8Array;

export function replace_animation(index: number, node: number, kind: number): boolean;

export function replace_text_all(query: string, _with: string, match_case: boolean): number;

export function replace_text_one(part: number, node: number, start: number, end: number, _with: string): boolean;

export function reply_comment(index: number, thread: string, text: string, author_id: string, author: string, id: string, created: string): boolean;

export function reset_picture(index: number, node: number, and_size: boolean): boolean;

export function reset_slide(index: number): boolean;

export function resolve_comment(index: number, thread: string, resolved: boolean): boolean;

export function save_deck(): Uint8Array;

export function save_deck_as(extension: string, drop_macros: boolean): Uint8Array;

export function section_add(index: number, name: string, id: string, default_id: string): boolean;

/**
 * Remove section `at`; its slides join the section before it.
 *
 * # Errors
 *
 * `SLIDES-WSM-0006` for no such section.
 */
export function section_remove(at: number): boolean;

export function section_rename(at: number, name: string): boolean;

export function selection_list(index: number): string;

export function set_animation(index: number, at: number, option: number, ms: number, delay: number): boolean;

export function set_animation_start(index: number, at: number, start: number): boolean;

export function set_chart_data(index: number, node: number, data: string[]): boolean;

export function set_cjk_default_region(code: string): boolean;

export function set_custom_property(name: string, kind: number, value: string): boolean;

export function set_document_property(key: string, value: string): boolean;

export function set_picture_crop(index: number, node: number, l: number, t: number, r: number, b: number, x: number, y: number, cx: number, cy: number): void;

export function set_picture_style(index: number, node: number, name: string): boolean;

export function set_shape_alt_text(index: number, node: number, text: string): boolean;

export function set_shape_fill(index: number, node: number, spec: string): boolean;

export function set_shape_hidden(index: number, node: number, hidden: boolean): boolean;

export function set_shape_link(index: number, node: number, url: string): boolean;

export function set_shape_outline(index: number, node: number, what: number, value: string): boolean;

export function set_shape_style(index: number, node: number, row: number, column: number): boolean;

export function set_shape_transform(index: number, node: number, x: number, y: number, cx: number, cy: number, rotation: number): void;

export function set_shape_transforms(index: number, boxes: Float64Array | number[]): void;

export function set_slide_hidden(index: number, hidden: boolean): void;

export function set_slide_transition(index: number, kind: number, option: number, ms: number): boolean;

export function set_table_cell_text(index: number, node: number, row: number, column: number, text: string): boolean;

export function set_table_style(index: number, node: number, style: string): boolean;

export function set_transition_advance(index: number, on_click: boolean, after_ms: number): boolean;

export function shape_alt_text(index: number, node: number): string;

export function shape_handles(index: number, node: number): Float64Array;

export function shape_link(index: number, node: number): string | undefined;

export function shape_name(index: number, node: number): string;

export function show_advance(): Uint32Array;

export function show_plan(): Uint32Array;

export function slide_animations(index: number): Float64Array;

/**
 * Slide `index`'s comment threads, JSON.
 *
 * # Errors
 *
 * `SLIDES-WSM-0001` with no deck; `SLIDES-RND-0003` for a slide that does not exist.
 */
export function slide_comments(index: number): string;

export function slide_count(): number;

export function slide_font_needs(): string;

export function slide_layout(index: number): bigint;

export function slide_layouts(): string[];

export function slide_notes(index: number): string;

export function slide_outline(index: number): BigInt64Array;

export function slide_palette(index: number): string[];

export function slide_report(index: number): string[];

export function slide_sections(): string[];

export function slide_shapes(index: number): Float64Array;

export function slide_size(): Float64Array;

export function slide_transition(index: number): string;

export function table_cell_text(index: number, node: number, row: number, column: number): string;

export function table_shape(index: number, node: number): Float64Array;

export function table_style(index: number, node: number): string;

export function table_styles(): string[];

export function text_body_runs(part: number, node: number): string;

export function text_caret(index: number, part: number, node: number, offset: number): Float64Array;

export function text_change_case(part: number, node: number, start: number, end: number, mode: string): boolean;

export function text_delete(part: number, node: number, start: number, end: number): boolean;

export function text_format_state(part: number, node: number, offset: number): number;

export function text_grow(part: number, node: number, start: number, end: number, up: boolean): boolean;

export function text_hit(index: number, x: number, y: number): Float64Array;

export function text_insert(part: number, node: number, at: number, text: string, typing: boolean): boolean;

export function text_length(part: number, node: number): number;

export function text_navigate(index: number, part: number, node: number, offset: number, how: number): number;

export function text_offset_near(index: number, part: number, node: number, x: number, y: number): number;

export function text_paste_rich(part: number, node: number, start: number, end: number, texts: string[], looks: Int32Array | number[], lists: Uint8Array | number[]): number;

export function text_replace_all(part: number, node: number, text: string): boolean;

export function text_run_state(part: number, node: number, offset: number): string[];

export function text_selection(index: number, part: number, node: number, start: number, end: number): Float64Array;

export function text_set_font(part: number, node: number, start: number, end: number, fields: string[]): boolean;

export function text_set_paragraphs(part: number, node: number, start: number, end: number, what: number, value: string): boolean;

export function text_set_run(part: number, node: number, start: number, end: number, what: number, value: string): boolean;

export function text_slice(part: number, node: number, start: number, end: number): string;

export function text_toggle(part: number, node: number, start: number, end: number, which: number): boolean;

export function transition_choice(index: number): Uint32Array;

export function transition_direction(index: number): string;

export function transition_to_all(index: number): boolean;

export function undo(): number;

export function undo_state(): Uint8Array;

export function ungroup_shape(index: number, node: number): Uint32Array;

export function version(): string;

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
    readonly redo: () => [number, number, number];
    readonly register_font_slice: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly remove_animation: (a: number, b: number) => [number, number, number];
    readonly remove_custom_property: (a: number, b: number) => [number, number, number];
    readonly rename_shape: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly render_slide_png: (a: number, b: number) => [number, number, number, number];
    readonly render_slide_png_hiding: (a: number, b: number, c: number, d: number) => [number, number, number, number];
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

export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
