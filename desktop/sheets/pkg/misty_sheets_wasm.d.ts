/* tslint:disable */
/* eslint-disable */

export function cjk_region_for(family: string, text: string): string;

export function default_col_px(): number;

export function default_row_px(): number;

export function font_css_stack(name: string): string;

export function font_css_stack_for(name: string, region: string): string;

export function font_families(): string;

export function format_content_type(ext: string): string;

export function format_for_extension(ext: string): string;

export function format_is_text(ext: string): boolean;

export function format_preview(value: number, code: string): string;

export function format_preview_text(text: string, code: string): string;

export function formula_ref_spans(text: string): string;

export function function_catalog(): string;

export function general_fit(value: number, max_chars: number): string;

export function openable_extensions(): string;

export function register_font(bytes: Uint8Array | number[]): boolean;

export function register_font_slice(variant: string, bytes: Uint8Array | number[]): number;

export function render_xlsx(bytes: Uint8Array | number[], width_px: number, height_px: number, dpi: number): Uint8Array;

export function session_active_sheet(): number;

export function session_add_cf(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, a: number, b: number, text: string, fill: string): void;

export function session_add_cf_styled(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, a: number, b: number, text: string, fill: string, font_color: string): void;

export function session_add_sheet(): number;

export function session_adjust_decimals(sheet: number, r0: number, c0: number, r1: number, c1: number, delta: number): void;

export function session_adjust_indent(sheet: number, r0: number, c0: number, r1: number, c1: number, delta: number): void;

export function session_adopt_clock(now_serial: number, seed: number): void;

export function session_apply_cell_style(sheet: number, r0: number, c0: number, r1: number, c1: number, name: string): void;

export function session_autofit_candidates(sheet: number): string;

export function session_block_bounds(sheet: number, row: number, col: number): string;

export function session_calculation_mode(): string;

export function session_can_redo(): boolean;

export function session_can_undo(): boolean;

export function session_capture_version(kind: string, name: string | null | undefined, at_ms: number): string;

export function session_cell_author(sheet: number, row: number, col: number): string;

export function session_cell_format(sheet: number, row: number, col: number): string;

export function session_cell_input(sheet: number, row: number, col: number): string;

export function session_cell_protection(sheet: number, row: number, col: number): string;

export function session_cell_styles(): string;

export function session_cell_value_kind(sheet: number, row: number, col: number): string;

export function session_cells(sheet: number, first_row: number, first_col: number, last_row: number, last_col: number): string;

export function session_cells_bands(sheet: number, rows: Uint32Array | number[], cols: Uint32Array | number[]): string;

export function session_center_across_runs(sheet: number, r0: number, r1: number, c0: number, c1: number): string;

export function session_cf_rules(sheet: number): string;

export function session_cf_stats_computed(): number;

export function session_chart_defs(sheet: number): string;

export function session_chart_frames(sheet: number): string;

export function session_chart_items(sheet: number, index: number, x: number, y: number, w: number, h: number): string;

export function session_clear_all_personal_views(): void;

export function session_clear_cf(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_clear_contents(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_clear_filter(sheet: number): void;

export function session_clear_filter_rules(sheet: number): void;

export function session_clear_formats(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_clear_history(): void;

export function session_clear_personal_view(sheet: number): void;

export function session_clear_print_area(sheet: number): void;

export function session_clear_range(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_clear_time_budget(): void;

export function session_clear_validation(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_clip_clear(): void;

export function session_clip_copy(sheet: number, r0: number, c0: number, r1: number, c1: number, cut: boolean): void;

export function session_clip_copy_grid(sheet: number, rows: Uint32Array | number[], cols: Uint32Array | number[]): void;

export function session_clip_has(): boolean;

export function session_clip_paste(sheet: number, row: number, col: number): void;

export function session_clip_paste_mode(sheet: number, row: number, col: number, mode: string): void;

export function session_col_at_px(sheet: number, px: number): number;

export function session_col_has_width(sheet: number, col: number): boolean;

export function session_col_offset_px(sheet: number, col: number): number;

export function session_col_px(sheet: number, first: number, count: number): string;

export function session_col_width(sheet: number, col: number): number;

export function session_col_width_chars(sheet: number, col: number): number;

export function session_column_stats(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_comment_thread(sheet: number, row: number, col: number): string;

export function session_comments(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_convert_text_to_numbers(sheet: number, r0: number, c0: number, r1: number, c1: number): number;

export function session_copy_html(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_copy_html_grid(sheet: number, rows: Uint32Array | number[], cols: Uint32Array | number[]): string;

export function session_copy_style(sheet: number, src_row: number, src_col: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_copy_tsv(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_copy_tsv_grid(sheet: number, rows: Uint32Array | number[], cols: Uint32Array | number[]): string;

export function session_create_chart(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string): number;

export function session_create_pivot(source_sheet: number, r0: number, c0: number, r1: number, c1: number, dest: number, row: number, col: number, name: string): number;

export function session_create_table(sheet: number, r0: number, c0: number, r1: number, c1: number, name: string, has_headers: boolean): string;

export function session_custom_calls(): string;

export function session_custom_functions(): string;

export function session_custom_status(): string;

export function session_data_bar_style(): string;

export function session_define_name(name: string, refers_to: string): void;

export function session_delete_cf_rule(sheet: number, index: number): void;

export function session_delete_chart(sheet: number, index: number): void;

export function session_delete_columns(sheet: number, at: number, count: number): void;

export function session_delete_macro(guid: string): void;

export function session_delete_name_in(name: string, sheet: number): void;

export function session_delete_pivot(sheet: number, index: number): void;

export function session_delete_rows(sheet: number, at: number, count: number): void;

export function session_delete_sheet(index: number): void;

export function session_doc_properties(): string;

export function session_duplicate_sheet(index: number): number;

export function session_edge(sheet: number, row: number, col: number, dr: number, dc: number): string;

export function session_edits_applied(): number;

export function session_evaluate(sheet: number, text: string): string;

export function session_export_pdf(sheet_index: number): Uint8Array;

export function session_export_pdf_font_needs(sheet_index: number): string;

export function session_export_pdf_loss(sheet_index: number): string;

export function session_fill(sheet: number, sr0: number, sc0: number, sr1: number, sc1: number, dr0: number, dc0: number, dr1: number, dc1: number): void;

export function session_fill_mode(sheet: number, sr0: number, sc0: number, sr1: number, sc1: number, dr0: number, dc0: number, dr1: number, dc1: number, mode: string): void;

export function session_filter_info(sheet: number): string;

export function session_filter_range_for(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_filter_regions(sheet: number): string;

export function session_filter_values(sheet: number, col: number): string;

export function session_find_ex(sheet: number, query: string, opts: string): string;

export function session_format(): string;

export function session_format_content_type(): string;

export function session_frozen(sheet: number): string;

export function session_generation(): number;

export function session_goal_seek(sheet: number, set_row: number, set_col: number, target: number, change_row: number, change_col: number): string;

export function session_gridlines_hidden(sheet: number): boolean;

export function session_group(sheet: number, a: number, b: number, columns: boolean): void;

export function session_group_undo_since(mark: number): boolean;

export function session_has_autostart_macros(): boolean;

export function session_has_personal_view(sheet: number): boolean;

export function session_headers_hidden(sheet: number): boolean;

export function session_hide_cols(sheet: number, c0: number, c1: number): void;

export function session_hide_rows(sheet: number, r0: number, r1: number): void;

export function session_hide_version(id: number): boolean;

export function session_hyperlink_at(sheet: number, row: number, col: number): string;

export function session_hyperlink_cells(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_image_data(part: string): string;

export function session_images(sheet: number): string;

export function session_import_summary(): string;

export function session_insert_columns(sheet: number, at: number, count: number): void;

export function session_insert_rows(sheet: number, at: number, count: number): void;

export function session_load_snapshot(bytes: Uint8Array | number[]): void;

export function session_macros(): string;

export function session_merge_cells(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_merge_cells_discarding(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_merge_hidden_count(sheet: number, r0: number, c0: number, r1: number, c1: number): number;

export function session_merges(sheet: number): string;

export function session_move_columns(sheet: number, at: number, count: number, before: number): void;

export function session_move_rows(sheet: number, at: number, count: number, before: number): void;

export function session_move_sheet(from: number, to: number): void;

export function session_names(): string;

export function session_needs_recalculation(): boolean;

export function session_new(): void;

export function session_open_as(ext: string, bytes: Uint8Array | number[]): void;

export function session_opened_report(): string;

export function session_outline(sheet: number, first: number, count: number, columns: boolean): string;

export function session_page_breaks(sheet: number): string;

export function session_page_setup(sheet: number): string;

export function session_paste_html(sheet: number, row: number, col: number, cells: string): void;

export function session_paste_tsv(sheet: number, row: number, col: number, tsv: string): void;

export function session_pivot_at(sheet: number, row: number, col: number): string;

export function session_pivot_blocks(sheet: number, row: number, col: number): string;

export function session_pivot_items(sheet: number, index: number, field: number): string;

export function session_pivots(sheet: number): string;

export function session_plan_restore(id: number): string;

export function session_preview_line_size(sheet: number, index: number, px: number, columns: boolean): void;

export function session_print_html(sheet: number): string;

export function session_print_scope(sheet: number): string;

export function session_protect_sheet(index: number, password: string, allowed: string): void;

export function session_range_bold(sheet: number, r0: number, c0: number, r1: number, c1: number): boolean;

export function session_range_protection(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_range_stats(sheet: number, r0: number, c0: number, r1: number, c1: number): string;

export function session_read_only(): boolean;

export function session_recalculate(): string;

export function session_receive_begin(): void;

export function session_receive_cancel(): void;

export function session_receive_finish_copy(ext: string): void;

export function session_receive_finish_opened(ext: string, report: string, source: Uint8Array | number[]): void;

export function session_receive_part(part: Uint8Array | number[]): number;

export function session_redo(): void;

export function session_redo_label(): string;

export function session_refresh_all_pivots(): string;

export function session_refresh_custom_functions(): void;

export function session_refresh_pivot(sheet: number, index: number): string;

export function session_remove_duplicates(sheet: number, first_row: number, c0: number, r1: number, c1: number): number;

export function session_remove_table(sheet: number, row: number, col: number): void;

export function session_rename_macro(guid: string, name: string): void;

export function session_rename_sheet(index: number, name: string): void;

export function session_rename_table(sheet: number, row: number, col: number, name: string): void;

export function session_reorder_cf_rule(sheet: number, index: number, up: boolean): void;

export function session_replace_all_ex(sheet: number, find: string, replace: string, opts: string): number;

export function session_replace_at_ex(sheet: number, row: number, col: number, find: string, replace: string, opts: string): boolean;

export function session_reply_comment(sheet: number, row: number, col: number, text: string, author: string, created: string): void;

export function session_resolve_comment(sheet: number, row: number, col: number, resolved: boolean): void;

export function session_resolve_location(sheet: number, text: string): string;

export function session_restore_version(id: number, at_ms: number): string;

export function session_row_at_px(sheet: number, px: number): number;

export function session_row_height(sheet: number, row: number): number;

export function session_row_height_points(sheet: number, row: number): number;

export function session_row_offset_px(sheet: number, row: number): number;

export function session_row_pinned(sheet: number, first: number, count: number): string;

export function session_row_px(sheet: number, first: number, count: number): string;

export function session_rows_hidden_by_values(sheet: number, col: number, values: string): string;

export function session_save(): Uint8Array;

export function session_save_as(ext: string): Uint8Array;

export function session_save_delimited(sheet: number, delimiter: number): string;

export function session_save_is_verbatim(ext: string): boolean;

export function session_save_loss(): string;

export function session_save_loss_for(ext: string): string;

export function session_save_native(): Uint8Array;

export function session_set_active_sheet(index: number): boolean;

export function session_set_align(sheet: number, r0: number, c0: number, r1: number, c1: number, align: string): void;

export function session_set_all_col_width(sheet: number, px: number): void;

export function session_set_all_row_height(sheet: number, px: number): void;

export function session_set_border(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, style: string, color: string): void;

export function session_set_calculation_mode(mode: string): void;

export function session_set_cell(sheet: number, row: number, col: number, input: string): void;

export function session_set_cell_protection(sheet: number, r0: number, c0: number, r1: number, c1: number, which: string, on: boolean): void;

export function session_set_cf_stop(sheet: number, index: number, stop: boolean): void;

export function session_set_chart(sheet: number, index: number, json: string): string;

export function session_set_clock(now_serial: number, seed: number): void;

export function session_set_col_width(sheet: number, col: number, px: number): void;

export function session_set_col_width_chars_range(sheet: number, c0: number, c1: number, chars: number): void;

export function session_set_col_width_range(sheet: number, c0: number, c1: number, px: number): void;

export function session_set_comment(sheet: number, row: number, col: number, text: string, author: string, created: string): void;

export function session_set_custom_function_source(guid: string, name: string, source: string): void;

export function session_set_custom_functions(json: string): void;

export function session_set_custom_results(json: string): number;

export function session_set_doc_properties(title: string, subject: string, description: string, keywords: string, creator: string): void;

export function session_set_fill(sheet: number, r0: number, c0: number, r1: number, c1: number, hex: string, theme_slot: number, theme_tint: number): void;

export function session_set_filter_custom(sheet: number, col: number, op: string, val: string, op2: string, val2: string, and: boolean): void;

export function session_set_filter_range(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_set_filter_values(sheet: number, col: number, values: string[]): void;

export function session_set_font_color(sheet: number, r0: number, c0: number, r1: number, c1: number, hex: string, theme_slot: number, theme_tint: number): void;

export function session_set_font_flags(sheet: number, r0: number, c0: number, r1: number, c1: number, bold: boolean, italic: boolean, underline: boolean, strike: boolean): void;

export function session_set_font_name(sheet: number, r0: number, c0: number, r1: number, c1: number, name: string): void;

export function session_set_font_size(sheet: number, r0: number, c0: number, r1: number, c1: number, points: number): void;

export function session_set_freeze(sheet: number, rows: number, cols: number): void;

export function session_set_gridlines_hidden(sheet: number, hidden: boolean): void;

export function session_set_headers_hidden(sheet: number, hidden: boolean): void;

export function session_set_hyperlink(sheet: number, row: number, col: number, target: string, location: string, tooltip: string, display: string): void;

export function session_set_list_validation(sheet: number, r0: number, c0: number, r1: number, c1: number, values: string[]): void;

export function session_set_list_validation_range(sheet: number, r0: number, c0: number, r1: number, c1: number, source: string): void;

export function session_set_macro(guid: string, name: string, source: string, autostart: boolean): void;

export function session_set_macro_autostart(guid: string, on: boolean): void;

export function session_set_macro_source(guid: string, source: string): void;

export function session_set_name(old_name: string, old_sheet: number, name: string, sheet: number, refers_to: string, comment: string): void;

export function session_set_number_format(sheet: number, r0: number, c0: number, r1: number, c1: number, code: string): void;

export function session_set_page_setup(sheet: number, keys: string[], values: string[]): void;

export function session_set_personal_filter(sheet: number, rows: string): void;

export function session_set_pivot(sheet: number, index: number, json: string): string;

export function session_set_print_area(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_set_print_title_rows(sheet: number, r0: number, r1: number): void;

export function session_set_read_only(on: boolean): void;

export function session_set_rotation(sheet: number, r0: number, c0: number, r1: number, c1: number, rotation: number): void;

export function session_set_row_height(sheet: number, row: number, px: number): void;

export function session_set_row_height_points_range(sheet: number, r0: number, r1: number, points: number): void;

export function session_set_row_height_range(sheet: number, r0: number, r1: number, px: number): void;

export function session_set_sheet_protected(index: number, on: boolean): void;

export function session_set_sheet_visibility(index: number, state: string): void;

export function session_set_tab_color(sheet: number, hex: string): void;

export function session_set_table_headers(sheet: number, row: number, col: number, on: boolean): void;

export function session_set_table_style(sheet: number, row: number, col: number, style: string, flags: number): void;

export function session_set_text_overflow(sheet: number, r0: number, c0: number, r1: number, c1: number, mode: string): void;

export function session_set_time_budget_ms(ms: number): void;

export function session_set_totals_function(sheet: number, row: number, col: number, func: string): void;

export function session_set_validation(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, op: string, f1: string, f2: string, allow_blank: boolean, error_text: string): void;

export function session_set_validation_messages(sheet: number, r0: number, c0: number, r1: number, c1: number, style: string, titles: string[], hide_dropdown: boolean): void;

export function session_set_valign(sheet: number, r0: number, c0: number, r1: number, c1: number, valign: string): void;

export function session_set_view_option(sheet: number, which: string, on: boolean): void;

export function session_set_volatile(now: number, seed: number): void;

export function session_sheet_names(): string;

export function session_sheet_protected(): string;

export function session_sheet_protection(index: number): string;

export function session_sheet_visibility(): string;

export function session_shift_cells(sheet: number, r0: number, c0: number, r1: number, c1: number, insert: boolean, vertical: boolean): void;

export function session_show_outline_level(sheet: number, level: number, columns: boolean): void;

export function session_snapshot(): Uint8Array;

export function session_sort_range_multi(sheet: number, r0: number, c0: number, r1: number, c1: number, key_cols: Uint32Array | number[], ascending: Uint8Array | number[]): void;

export function session_special_cells(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, types: number): string;

export function session_spill_owners(sheet: number, r0: number, r1: number, c0: number, c1: number): string;

export function session_tab_color(sheet: number): string;

export function session_table_at(sheet: number, row: number, col: number): string;

export function session_table_autoexpand(sheet: number, row: number, col: number): void;

export function session_table_style_preview(style: string): string;

export function session_table_totals(sheet: number, row: number, col: number, on: boolean): void;

export function session_tables(sheet: number): string;

export function session_toggle_bold(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_toggle_italic(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_toggle_outline(sheet: number, index: number, columns: boolean): void;

export function session_toggle_page_break(sheet: number, row: number, col: number): void;

export function session_toggle_strike(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_toggle_underline(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_toggle_vert_align(sheet: number, r0: number, c0: number, r1: number, c1: number, which: string): void;

export function session_toggle_wrap(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_totals_functions(sheet: number, row: number, col: number): string;

export function session_trace(sheet: number, row: number, col: number, deps: boolean): string;

export function session_transfer_begin(): number;

export function session_transfer_cancel(): void;

export function session_transfer_next(max_items: number): Uint8Array;

export function session_transfer_sent(): number;

export function session_undo(): void;

export function session_undo_label(): string;

export function session_undo_mark(): number;

export function session_ungroup(sheet: number, a: number, b: number, columns: boolean): void;

export function session_unhide_cols(sheet: number, c0: number, c1: number): void;

export function session_unhide_rows(sheet: number, r0: number, r1: number): void;

export function session_unmerge_cells(sheet: number, r0: number, c0: number, r1: number, c1: number): void;

export function session_unprotect_sheet(index: number, password: string): void;

export function session_used_bounds(sheet: number): string;

export function session_validation_at(sheet: number, row: number, col: number): string;

export function session_validation_error(sheet: number, row: number, col: number, input: string): string;

export function session_validation_messages(sheet: number, row: number, col: number): string;

export function session_validation_prompt(sheet: number, row: number, col: number): string;

export function session_vba_modules(): string;

export function session_versions(): string;

export function session_versions_bytes(): number;

export function session_view_options(sheet: number): string;

export function set_cjk_default_region(code: string): boolean;

export function sheet_name_quoted(name: string): string;

export function theme_colors(): string;

export function validate_formula(text: string): string;

export function version(): string;

export function writable_extensions(): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly cjk_region_for: (a: number, b: number, c: number, d: number) => [number, number];
    readonly default_col_px: () => number;
    readonly default_row_px: () => number;
    readonly font_css_stack: (a: number, b: number) => [number, number];
    readonly font_css_stack_for: (a: number, b: number, c: number, d: number) => [number, number];
    readonly font_families: () => [number, number];
    readonly format_content_type: (a: number, b: number) => [number, number];
    readonly format_for_extension: (a: number, b: number) => [number, number];
    readonly format_is_text: (a: number, b: number) => number;
    readonly format_preview: (a: number, b: number, c: number) => [number, number];
    readonly format_preview_text: (a: number, b: number, c: number, d: number) => [number, number];
    readonly formula_ref_spans: (a: number, b: number) => [number, number];
    readonly function_catalog: () => [number, number];
    readonly general_fit: (a: number, b: number) => [number, number];
    readonly openable_extensions: () => [number, number];
    readonly register_font: (a: number, b: number) => number;
    readonly register_font_slice: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly render_xlsx: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly session_active_sheet: () => number;
    readonly session_add_cf: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number];
    readonly session_add_cf_styled: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => [number, number];
    readonly session_add_sheet: () => [number, number, number];
    readonly session_adjust_decimals: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_adjust_indent: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_adopt_clock: (a: number, b: number) => void;
    readonly session_apply_cell_style: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_autofit_candidates: (a: number) => [number, number];
    readonly session_block_bounds: (a: number, b: number, c: number) => [number, number];
    readonly session_calculation_mode: () => [number, number];
    readonly session_can_redo: () => number;
    readonly session_can_undo: () => number;
    readonly session_capture_version: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly session_cell_author: (a: number, b: number, c: number) => [number, number];
    readonly session_cell_format: (a: number, b: number, c: number) => [number, number];
    readonly session_cell_input: (a: number, b: number, c: number) => [number, number];
    readonly session_cell_protection: (a: number, b: number, c: number) => [number, number];
    readonly session_cell_styles: () => [number, number];
    readonly session_cell_value_kind: (a: number, b: number, c: number) => [number, number];
    readonly session_cells: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_cells_bands: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_center_across_runs: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_cf_rules: (a: number) => [number, number];
    readonly session_cf_stats_computed: () => number;
    readonly session_chart_defs: (a: number) => [number, number];
    readonly session_chart_frames: (a: number) => [number, number];
    readonly session_chart_items: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly session_clear_all_personal_views: () => [number, number];
    readonly session_clear_cf: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_clear_contents: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_clear_filter: (a: number) => [number, number];
    readonly session_clear_filter_rules: (a: number) => [number, number];
    readonly session_clear_formats: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_clear_history: () => void;
    readonly session_clear_personal_view: (a: number) => [number, number];
    readonly session_clear_print_area: (a: number) => [number, number];
    readonly session_clear_range: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_clear_time_budget: () => void;
    readonly session_clear_validation: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_clip_clear: () => void;
    readonly session_clip_copy: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly session_clip_copy_grid: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly session_clip_has: () => number;
    readonly session_clip_paste: (a: number, b: number, c: number) => [number, number];
    readonly session_clip_paste_mode: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_col_at_px: (a: number, b: number) => number;
    readonly session_col_has_width: (a: number, b: number) => number;
    readonly session_col_offset_px: (a: number, b: number) => number;
    readonly session_col_px: (a: number, b: number, c: number) => [number, number];
    readonly session_col_width: (a: number, b: number) => number;
    readonly session_col_width_chars: (a: number, b: number) => number;
    readonly session_column_stats: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_comment_thread: (a: number, b: number, c: number) => [number, number];
    readonly session_comments: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_convert_text_to_numbers: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly session_copy_html: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_copy_html_grid: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_copy_style: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_copy_tsv: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_copy_tsv_grid: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_create_chart: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly session_create_pivot: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly session_create_table: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number, number];
    readonly session_custom_calls: () => [number, number, number, number];
    readonly session_custom_functions: () => [number, number];
    readonly session_custom_status: () => [number, number];
    readonly session_data_bar_style: () => [number, number];
    readonly session_define_name: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_delete_cf_rule: (a: number, b: number) => [number, number];
    readonly session_delete_chart: (a: number, b: number) => [number, number];
    readonly session_delete_columns: (a: number, b: number, c: number) => [number, number];
    readonly session_delete_macro: (a: number, b: number) => [number, number];
    readonly session_delete_name_in: (a: number, b: number, c: number) => [number, number];
    readonly session_delete_pivot: (a: number, b: number) => [number, number];
    readonly session_delete_rows: (a: number, b: number, c: number) => [number, number];
    readonly session_delete_sheet: (a: number) => [number, number];
    readonly session_doc_properties: () => [number, number];
    readonly session_duplicate_sheet: (a: number) => [number, number, number];
    readonly session_edge: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_edits_applied: () => number;
    readonly session_evaluate: (a: number, b: number, c: number) => [number, number];
    readonly session_export_pdf: (a: number) => [number, number, number, number];
    readonly session_export_pdf_font_needs: (a: number) => [number, number];
    readonly session_export_pdf_loss: (a: number) => [number, number];
    readonly session_fill: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_fill_mode: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number];
    readonly session_filter_info: (a: number) => [number, number];
    readonly session_filter_range_for: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_filter_regions: (a: number) => [number, number];
    readonly session_filter_values: (a: number, b: number) => [number, number];
    readonly session_find_ex: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_format: () => [number, number];
    readonly session_format_content_type: () => [number, number];
    readonly session_frozen: (a: number) => [number, number];
    readonly session_generation: () => number;
    readonly session_goal_seek: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly session_gridlines_hidden: (a: number) => number;
    readonly session_group: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_group_undo_since: (a: number) => number;
    readonly session_has_autostart_macros: () => number;
    readonly session_has_personal_view: (a: number) => number;
    readonly session_headers_hidden: (a: number) => number;
    readonly session_hide_cols: (a: number, b: number, c: number) => [number, number];
    readonly session_hide_rows: (a: number, b: number, c: number) => [number, number];
    readonly session_hide_version: (a: number) => number;
    readonly session_hyperlink_at: (a: number, b: number, c: number) => [number, number];
    readonly session_hyperlink_cells: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_image_data: (a: number, b: number) => [number, number];
    readonly session_images: (a: number) => [number, number];
    readonly session_import_summary: () => [number, number];
    readonly session_insert_columns: (a: number, b: number, c: number) => [number, number];
    readonly session_insert_rows: (a: number, b: number, c: number) => [number, number];
    readonly session_load_snapshot: (a: number, b: number) => [number, number];
    readonly session_macros: () => [number, number];
    readonly session_merge_cells: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_merge_cells_discarding: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_merge_hidden_count: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly session_merges: (a: number) => [number, number];
    readonly session_move_columns: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_move_rows: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_move_sheet: (a: number, b: number) => [number, number];
    readonly session_names: () => [number, number];
    readonly session_needs_recalculation: () => number;
    readonly session_new: () => void;
    readonly session_open_as: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_opened_report: () => [number, number];
    readonly session_outline: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_page_breaks: (a: number) => [number, number];
    readonly session_page_setup: (a: number) => [number, number];
    readonly session_paste_html: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_paste_tsv: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_pivot_at: (a: number, b: number, c: number) => [number, number];
    readonly session_pivot_blocks: (a: number, b: number, c: number) => [number, number];
    readonly session_pivot_items: (a: number, b: number, c: number) => [number, number];
    readonly session_pivots: (a: number) => [number, number];
    readonly session_plan_restore: (a: number) => [number, number, number, number];
    readonly session_preview_line_size: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_print_html: (a: number) => [number, number];
    readonly session_print_scope: (a: number) => [number, number];
    readonly session_protect_sheet: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_range_bold: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly session_range_protection: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_range_stats: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_read_only: () => number;
    readonly session_recalculate: () => [number, number];
    readonly session_receive_begin: () => void;
    readonly session_receive_cancel: () => void;
    readonly session_receive_finish_copy: (a: number, b: number) => [number, number];
    readonly session_receive_finish_opened: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_receive_part: (a: number, b: number) => [number, number, number];
    readonly session_redo: () => [number, number];
    readonly session_redo_label: () => [number, number];
    readonly session_refresh_all_pivots: () => [number, number];
    readonly session_refresh_custom_functions: () => void;
    readonly session_refresh_pivot: (a: number, b: number) => [number, number, number, number];
    readonly session_remove_duplicates: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly session_remove_table: (a: number, b: number, c: number) => [number, number];
    readonly session_rename_macro: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_rename_sheet: (a: number, b: number, c: number) => [number, number];
    readonly session_rename_table: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_reorder_cf_rule: (a: number, b: number, c: number) => [number, number];
    readonly session_replace_all_ex: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly session_replace_at_ex: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly session_reply_comment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_resolve_comment: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_resolve_location: (a: number, b: number, c: number) => [number, number];
    readonly session_restore_version: (a: number, b: number) => [number, number, number, number];
    readonly session_row_at_px: (a: number, b: number) => number;
    readonly session_row_height: (a: number, b: number) => number;
    readonly session_row_height_points: (a: number, b: number) => number;
    readonly session_row_offset_px: (a: number, b: number) => number;
    readonly session_row_pinned: (a: number, b: number, c: number) => [number, number];
    readonly session_row_px: (a: number, b: number, c: number) => [number, number];
    readonly session_rows_hidden_by_values: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_save: () => [number, number, number, number];
    readonly session_save_as: (a: number, b: number) => [number, number, number, number];
    readonly session_save_delimited: (a: number, b: number) => [number, number];
    readonly session_save_is_verbatim: (a: number, b: number) => number;
    readonly session_save_loss: () => [number, number];
    readonly session_save_loss_for: (a: number, b: number) => [number, number];
    readonly session_save_native: () => [number, number, number, number];
    readonly session_set_active_sheet: (a: number) => number;
    readonly session_set_align: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_all_col_width: (a: number, b: number) => [number, number];
    readonly session_set_all_row_height: (a: number, b: number) => [number, number];
    readonly session_set_border: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number];
    readonly session_set_calculation_mode: (a: number, b: number) => void;
    readonly session_set_cell: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_set_cell_protection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly session_set_cf_stop: (a: number, b: number, c: number) => [number, number];
    readonly session_set_chart: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly session_set_clock: (a: number, b: number) => void;
    readonly session_set_col_width: (a: number, b: number, c: number) => [number, number];
    readonly session_set_col_width_chars_range: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_col_width_range: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_comment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_set_custom_function_source: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_set_custom_functions: (a: number, b: number) => [number, number];
    readonly session_set_custom_results: (a: number, b: number) => [number, number, number];
    readonly session_set_doc_properties: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
    readonly session_set_fill: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_set_filter_custom: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number];
    readonly session_set_filter_range: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_set_filter_values: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_font_color: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_set_font_flags: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_set_font_name: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_font_size: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_set_freeze: (a: number, b: number, c: number) => [number, number];
    readonly session_set_gridlines_hidden: (a: number, b: number) => [number, number];
    readonly session_set_headers_hidden: (a: number, b: number) => [number, number];
    readonly session_set_hyperlink: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number];
    readonly session_set_list_validation: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_list_validation_range: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_macro: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_macro_autostart: (a: number, b: number, c: number) => [number, number];
    readonly session_set_macro_source: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_name: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
    readonly session_set_number_format: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_page_setup: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_set_personal_filter: (a: number, b: number, c: number) => [number, number];
    readonly session_set_pivot: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly session_set_print_area: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_set_print_title_rows: (a: number, b: number, c: number) => [number, number];
    readonly session_set_read_only: (a: number) => void;
    readonly session_set_rotation: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_set_row_height: (a: number, b: number, c: number) => [number, number];
    readonly session_set_row_height_points_range: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_row_height_range: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_sheet_protected: (a: number, b: number) => [number, number];
    readonly session_set_sheet_visibility: (a: number, b: number, c: number) => [number, number];
    readonly session_set_tab_color: (a: number, b: number, c: number) => [number, number];
    readonly session_set_table_headers: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_table_style: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly session_set_text_overflow: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_time_budget_ms: (a: number) => void;
    readonly session_set_totals_function: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_set_validation: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number) => [number, number];
    readonly session_set_validation_messages: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
    readonly session_set_valign: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_set_view_option: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_set_volatile: (a: number, b: number) => void;
    readonly session_sheet_names: () => [number, number];
    readonly session_sheet_protected: () => [number, number];
    readonly session_sheet_protection: (a: number) => [number, number];
    readonly session_sheet_visibility: () => [number, number];
    readonly session_shift_cells: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_show_outline_level: (a: number, b: number, c: number) => [number, number];
    readonly session_snapshot: () => [number, number, number, number];
    readonly session_sort_range_multi: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly session_special_cells: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly session_spill_owners: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_tab_color: (a: number) => [number, number];
    readonly session_table_at: (a: number, b: number, c: number) => [number, number];
    readonly session_table_autoexpand: (a: number, b: number, c: number) => [number, number];
    readonly session_table_style_preview: (a: number, b: number) => [number, number];
    readonly session_table_totals: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_tables: (a: number) => [number, number];
    readonly session_toggle_bold: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_toggle_italic: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_toggle_outline: (a: number, b: number, c: number) => [number, number];
    readonly session_toggle_page_break: (a: number, b: number, c: number) => [number, number];
    readonly session_toggle_strike: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_toggle_underline: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_toggle_vert_align: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly session_toggle_wrap: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_totals_functions: (a: number, b: number, c: number) => [number, number];
    readonly session_trace: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_transfer_begin: () => [number, number, number];
    readonly session_transfer_cancel: () => void;
    readonly session_transfer_next: (a: number) => [number, number, number, number];
    readonly session_transfer_sent: () => number;
    readonly session_undo: () => [number, number];
    readonly session_undo_label: () => [number, number];
    readonly session_undo_mark: () => number;
    readonly session_ungroup: (a: number, b: number, c: number, d: number) => [number, number];
    readonly session_unhide_cols: (a: number, b: number, c: number) => [number, number];
    readonly session_unhide_rows: (a: number, b: number, c: number) => [number, number];
    readonly session_unmerge_cells: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_unprotect_sheet: (a: number, b: number, c: number) => [number, number];
    readonly session_used_bounds: (a: number) => [number, number];
    readonly session_validation_at: (a: number, b: number, c: number) => [number, number];
    readonly session_validation_error: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly session_validation_messages: (a: number, b: number, c: number) => [number, number];
    readonly session_validation_prompt: (a: number, b: number, c: number) => [number, number];
    readonly session_vba_modules: () => [number, number];
    readonly session_versions: () => [number, number];
    readonly session_versions_bytes: () => number;
    readonly session_view_options: (a: number) => [number, number];
    readonly set_cjk_default_region: (a: number, b: number) => number;
    readonly sheet_name_quoted: (a: number, b: number) => [number, number];
    readonly theme_colors: () => [number, number];
    readonly validate_formula: (a: number, b: number) => [number, number];
    readonly version: () => [number, number];
    readonly writable_extensions: () => [number, number];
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
