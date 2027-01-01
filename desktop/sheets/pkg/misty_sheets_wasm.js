/* @ts-self-types="./misty_sheets_wasm.d.ts" */

export function cjk_region_for(family, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(family, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.cjk_region_for(ptr0, len0, ptr1, len1);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function default_col_px() {
    const ret = wasm.default_col_px();
    return ret >>> 0;
}

export function default_row_px() {
    const ret = wasm.default_row_px();
    return ret >>> 0;
}

export function font_css_stack(name) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.font_css_stack(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function font_css_stack_for(name, region) {
    let deferred3_0;
    let deferred3_1;
    try {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(region, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.font_css_stack_for(ptr0, len0, ptr1, len1);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function font_families() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.font_families();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function format_content_type(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.format_content_type(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function format_for_extension(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.format_for_extension(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function format_is_text(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.format_is_text(ptr0, len0);
    return ret !== 0;
}

export function format_preview(value, code) {
    let deferred3_0;
    let deferred3_1;
    try {
        const val2 = +value;
        const ptr0 = passStringToWasm0(code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.format_preview(val2, ptr0, len0);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function format_preview_text(text, code) {
    let deferred3_0;
    let deferred3_1;
    try {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.format_preview_text(ptr0, len0, ptr1, len1);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function formula_ref_spans(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.formula_ref_spans(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function function_catalog() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.function_catalog();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function general_fit(value, max_chars) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.general_fit(value, max_chars);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function openable_extensions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.openable_extensions();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function register_font(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.register_font(ptr0, len0);
    return ret !== 0;
}

export function register_font_slice(variant, bytes) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(variant, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.register_font_slice(ptr0, len0, ptr1, len1);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function render_xlsx(bytes, width_px, height_px, dpi) {
    const val2 = +width_px;
    const val3 = +height_px;
    const val4 = +dpi;
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.render_xlsx(ptr0, len0, val2, val3, val4);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v5 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v5;
}

export function session_active_sheet() {
    const ret = wasm.session_active_sheet();
    return ret >>> 0;
}

export function session_add_cf(sheet, r0, c0, r1, c1, kind, a, b, text, fill) {
    const val4 = +sheet;
    const val5 = +r0;
    const val6 = +c0;
    const val7 = +r1;
    const val8 = +c1;
    const val9 = +a;
    const val10 = +b;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(fill, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_add_cf(val4, val5, val6, val7, val8, ptr0, len0, val9, val10, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_add_cf_styled(sheet, r0, c0, r1, c1, kind, a, b, text, fill, font_color) {
    const val5 = +sheet;
    const val6 = +r0;
    const val7 = +c0;
    const val8 = +r1;
    const val9 = +c1;
    const val10 = +a;
    const val11 = +b;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(fill, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(font_color, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_add_cf_styled(val5, val6, val7, val8, val9, ptr0, len0, val10, val11, ptr1, len1, ptr2, len2, ptr3, len3);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_add_sheet() {
    const ret = wasm.session_add_sheet();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_adjust_decimals(sheet, r0, c0, r1, c1, delta) {
    const ret = wasm.session_adjust_decimals(sheet, r0, c0, r1, c1, delta);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_adjust_indent(sheet, r0, c0, r1, c1, delta) {
    const ret = wasm.session_adjust_indent(sheet, r0, c0, r1, c1, delta);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_adopt_clock(now_serial, seed) {
    wasm.session_adopt_clock(now_serial, seed);
}

export function session_apply_cell_style(sheet, r0, c0, r1, c1, name) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_apply_cell_style(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_autofit_candidates(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_autofit_candidates(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_block_bounds(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_block_bounds(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_calculation_mode() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_calculation_mode();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_can_redo() {
    const ret = wasm.session_can_redo();
    return ret !== 0;
}

export function session_can_undo() {
    const ret = wasm.session_can_undo();
    return ret !== 0;
}

export function session_capture_version(kind, name, at_ms) {
    let deferred5_0;
    let deferred5_1;
    try {
        const val3 = +at_ms;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(name) ? 0 : passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.session_capture_version(ptr0, len0, ptr1, len1, val3);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

export function session_cell_author(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_author(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cell_format(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_format(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cell_input(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_input(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cell_protection(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_protection(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cell_styles() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_styles();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cell_value_kind(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cell_value_kind(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cells(sheet, first_row, first_col, last_row, last_col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cells(sheet, first_row, first_col, last_row, last_col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cells_bands(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.session_cells_bands(val3, ptr0, len0, ptr1, len1);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

export function session_center_across_runs(sheet, r0, r1, c0, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_center_across_runs(sheet, r0, r1, c0, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cf_rules(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_cf_rules(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_cf_stats_computed() {
    const ret = wasm.session_cf_stats_computed();
    return ret;
}

export function session_chart_defs(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_chart_defs(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_chart_frames(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_chart_frames(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_chart_items(sheet, index, x, y, w, h) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_chart_items(sheet, index, x, y, w, h);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_clear_all_personal_views() {
    const ret = wasm.session_clear_all_personal_views();
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_cf(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_clear_cf(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_contents(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_clear_contents(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_filter(sheet) {
    const ret = wasm.session_clear_filter(sheet);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_filter_rules(sheet) {
    const ret = wasm.session_clear_filter_rules(sheet);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_formats(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_clear_formats(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_history() {
    wasm.session_clear_history();
}

export function session_clear_personal_view(sheet) {
    const ret = wasm.session_clear_personal_view(sheet);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_print_area(sheet) {
    const ret = wasm.session_clear_print_area(sheet);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_range(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_clear_range(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clear_time_budget() {
    wasm.session_clear_time_budget();
}

export function session_clear_validation(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_clear_validation(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clip_clear() {
    wasm.session_clip_clear();
}

export function session_clip_copy(sheet, r0, c0, r1, c1, cut) {
    wasm.session_clip_copy(sheet, r0, c0, r1, c1, cut);
}

export function session_clip_copy_grid(sheet, rows, cols) {
    const val3 = +sheet;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    wasm.session_clip_copy_grid(val3, ptr0, len0, ptr1, len1);
}

export function session_clip_has() {
    const ret = wasm.session_clip_has();
    return ret !== 0;
}

export function session_clip_paste(sheet, row, col) {
    const ret = wasm.session_clip_paste(sheet, row, col);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_clip_paste_mode(sheet, row, col, mode) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_clip_paste_mode(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_col_at_px(sheet, px) {
    const ret = wasm.session_col_at_px(sheet, px);
    return ret >>> 0;
}

export function session_col_has_width(sheet, col) {
    const ret = wasm.session_col_has_width(sheet, col);
    return ret !== 0;
}

export function session_col_offset_px(sheet, col) {
    const ret = wasm.session_col_offset_px(sheet, col);
    return ret;
}

export function session_col_px(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_col_px(sheet, first, count);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_col_width(sheet, col) {
    const ret = wasm.session_col_width(sheet, col);
    return ret;
}

export function session_col_width_chars(sheet, col) {
    const ret = wasm.session_col_width_chars(sheet, col);
    return ret;
}

export function session_column_stats(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_column_stats(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_comment_thread(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_comment_thread(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_comments(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_comments(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_convert_text_to_numbers(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_convert_text_to_numbers(sheet, r0, c0, r1, c1);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_copy_html(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_copy_html(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_copy_html_grid(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.session_copy_html_grid(val3, ptr0, len0, ptr1, len1);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

export function session_copy_style(sheet, src_row, src_col, r0, c0, r1, c1) {
    const ret = wasm.session_copy_style(sheet, src_row, src_col, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_copy_tsv(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_copy_tsv(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_copy_tsv_grid(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.session_copy_tsv_grid(val3, ptr0, len0, ptr1, len1);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

export function session_create_chart(sheet, r0, c0, r1, c1, kind) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_create_chart(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_create_pivot(source_sheet, r0, c0, r1, c1, dest, row, col, name) {
    const val2 = +source_sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const val7 = +dest;
    const val8 = +row;
    const val9 = +col;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_create_pivot(val2, val3, val4, val5, val6, val7, val8, val9, ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_create_table(sheet, r0, c0, r1, c1, name, has_headers) {
    let deferred9_0;
    let deferred9_1;
    try {
        const val2 = +sheet;
        const val3 = +r0;
        const val4 = +c0;
        const val5 = +r1;
        const val6 = +c1;
        const val7 = +has_headers;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_create_table(val2, val3, val4, val5, val6, ptr0, len0, val7);
        var ptr8 = ret[0];
        var len8 = ret[1];
        if (ret[3]) {
            ptr8 = 0; len8 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred9_0 = ptr8;
        deferred9_1 = len8;
        return getStringFromWasm0(ptr8, len8);
    } finally {
        wasm.__wbindgen_free(deferred9_0, deferred9_1, 1);
    }
}

export function session_custom_calls() {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_custom_calls();
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_custom_functions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_custom_functions();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_custom_status() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_custom_status();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_data_bar_style() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_data_bar_style();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_define_name(name, refers_to) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(refers_to, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_define_name(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_cf_rule(sheet, index) {
    const ret = wasm.session_delete_cf_rule(sheet, index);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_chart(sheet, index) {
    const ret = wasm.session_delete_chart(sheet, index);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_columns(sheet, at, count) {
    const ret = wasm.session_delete_columns(sheet, at, count);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_macro(guid) {
    const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_delete_macro(ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_name_in(name, sheet) {
    const val2 = +sheet;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_delete_name_in(ptr0, len0, val2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_pivot(sheet, index) {
    const ret = wasm.session_delete_pivot(sheet, index);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_rows(sheet, at, count) {
    const ret = wasm.session_delete_rows(sheet, at, count);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_delete_sheet(index) {
    const ret = wasm.session_delete_sheet(index);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_doc_properties() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_doc_properties();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_duplicate_sheet(index) {
    const ret = wasm.session_duplicate_sheet(index);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_edge(sheet, row, col, dr, dc) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_edge(sheet, row, col, dr, dc);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_edits_applied() {
    const ret = wasm.session_edits_applied();
    return ret;
}

export function session_evaluate(sheet, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_evaluate(val2, ptr0, len0);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function session_export_pdf(sheet_index) {
    const ret = wasm.session_export_pdf(sheet_index);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function session_export_pdf_font_needs(sheet_index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_export_pdf_font_needs(sheet_index);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_export_pdf_loss(sheet_index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_export_pdf_loss(sheet_index);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_fill(sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1) {
    const ret = wasm.session_fill(sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_fill_mode(sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1, mode) {
    const val2 = +sheet;
    const val3 = +sr0;
    const val4 = +sc0;
    const val5 = +sr1;
    const val6 = +sc1;
    const val7 = +dr0;
    const val8 = +dc0;
    const val9 = +dr1;
    const val10 = +dc1;
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_fill_mode(val2, val3, val4, val5, val6, val7, val8, val9, val10, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_filter_info(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_filter_info(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_filter_range_for(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_filter_range_for(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_filter_regions(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_filter_regions(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_filter_values(sheet, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_filter_values(sheet, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_find_ex(sheet, query, opts) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(query, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(opts, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.session_find_ex(val3, ptr0, len0, ptr1, len1);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

export function session_format() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_format();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_format_content_type() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_format_content_type();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_frozen(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_frozen(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_generation() {
    const ret = wasm.session_generation();
    return ret;
}

export function session_goal_seek(sheet, set_row, set_col, target, change_row, change_col) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_goal_seek(sheet, set_row, set_col, target, change_row, change_col);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_gridlines_hidden(sheet) {
    const ret = wasm.session_gridlines_hidden(sheet);
    return ret !== 0;
}

export function session_group(sheet, a, b, columns) {
    const ret = wasm.session_group(sheet, a, b, columns);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_group_undo_since(mark) {
    const ret = wasm.session_group_undo_since(mark);
    return ret !== 0;
}

export function session_has_autostart_macros() {
    const ret = wasm.session_has_autostart_macros();
    return ret !== 0;
}

export function session_has_personal_view(sheet) {
    const ret = wasm.session_has_personal_view(sheet);
    return ret !== 0;
}

export function session_headers_hidden(sheet) {
    const ret = wasm.session_headers_hidden(sheet);
    return ret !== 0;
}

export function session_hide_cols(sheet, c0, c1) {
    const ret = wasm.session_hide_cols(sheet, c0, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_hide_rows(sheet, r0, r1) {
    const ret = wasm.session_hide_rows(sheet, r0, r1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_hide_version(id) {
    const ret = wasm.session_hide_version(id);
    return ret !== 0;
}

export function session_hyperlink_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_hyperlink_at(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_hyperlink_cells(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_hyperlink_cells(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_image_data(part) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(part, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_image_data(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_images(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_images(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_import_summary() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_import_summary();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_insert_columns(sheet, at, count) {
    const ret = wasm.session_insert_columns(sheet, at, count);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_insert_rows(sheet, at, count) {
    const ret = wasm.session_insert_rows(sheet, at, count);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_load_snapshot(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_load_snapshot(ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_macros() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_macros();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_merge_cells(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_merge_cells(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_merge_cells_discarding(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_merge_cells_discarding(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_merge_hidden_count(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_merge_hidden_count(sheet, r0, c0, r1, c1);
    return ret >>> 0;
}

export function session_merges(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_merges(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_move_columns(sheet, at, count, before) {
    const ret = wasm.session_move_columns(sheet, at, count, before);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_move_rows(sheet, at, count, before) {
    const ret = wasm.session_move_rows(sheet, at, count, before);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_move_sheet(from, to) {
    const ret = wasm.session_move_sheet(from, to);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_names() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_names();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_needs_recalculation() {
    const ret = wasm.session_needs_recalculation();
    return ret !== 0;
}

export function session_new() {
    wasm.session_new();
}

export function session_open_as(ext, bytes) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_open_as(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_opened_report() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_opened_report();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_outline(sheet, first, count, columns) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_outline(sheet, first, count, columns);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_page_breaks(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_page_breaks(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_page_setup(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_page_setup(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_paste_html(sheet, row, col, cells) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(cells, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_paste_html(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_paste_tsv(sheet, row, col, tsv) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(tsv, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_paste_tsv(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_pivot_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_pivot_at(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_pivot_blocks(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_pivot_blocks(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_pivot_items(sheet, index, field) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_pivot_items(sheet, index, field);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_pivots(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_pivots(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_plan_restore(id) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_plan_restore(id);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_preview_line_size(sheet, index, px, columns) {
    const ret = wasm.session_preview_line_size(sheet, index, px, columns);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_print_html(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_print_html(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_print_scope(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_print_scope(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_protect_sheet(index, password, allowed) {
    const val3 = +index;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(password, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(allowed, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_protect_sheet(val3, ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_range_bold(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_range_bold(sheet, r0, c0, r1, c1);
    return ret !== 0;
}

export function session_range_protection(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_range_protection(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_range_stats(sheet, r0, c0, r1, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_range_stats(sheet, r0, c0, r1, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_read_only() {
    const ret = wasm.session_read_only();
    return ret !== 0;
}

export function session_recalculate() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_recalculate();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_receive_begin() {
    wasm.session_receive_begin();
}

export function session_receive_cancel() {
    wasm.session_receive_cancel();
}

export function session_receive_finish_copy(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_receive_finish_copy(ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_receive_finish_opened(ext, report, source) {
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(report, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passArray8ToWasm0(source, wasm.__wbindgen_malloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_receive_finish_opened(ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_receive_part(part) {
    const ptr0 = passArray8ToWasm0(part, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_receive_part(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0];
}

export function session_redo() {
    const ret = wasm.session_redo();
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_redo_label() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_redo_label();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_refresh_all_pivots() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_refresh_all_pivots();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_refresh_custom_functions() {
    wasm.session_refresh_custom_functions();
}

export function session_refresh_pivot(sheet, index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_refresh_pivot(sheet, index);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_remove_duplicates(sheet, first_row, c0, r1, c1) {
    const ret = wasm.session_remove_duplicates(sheet, first_row, c0, r1, c1);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_remove_table(sheet, row, col) {
    const ret = wasm.session_remove_table(sheet, row, col);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_rename_macro(guid, name) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_rename_macro(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_rename_sheet(index, name) {
    const val2 = +index;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_rename_sheet(val2, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_rename_table(sheet, row, col, name) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_rename_table(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_reorder_cf_rule(sheet, index, up) {
    const ret = wasm.session_reorder_cf_rule(sheet, index, up);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_replace_all_ex(sheet, find, replace, opts) {
    const val4 = +sheet;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(find, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(replace, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(opts, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_replace_all_ex(val4, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_replace_at_ex(sheet, row, col, find, replace, opts) {
    const val4 = +sheet;
    const val5 = +row;
    const val6 = +col;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(find, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(replace, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(opts, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_replace_at_ex(val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}

export function session_reply_comment(sheet, row, col, text, author, created) {
    const val4 = +sheet;
    const val5 = +row;
    const val6 = +col;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(author, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(created, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_reply_comment(val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_resolve_comment(sheet, row, col, resolved) {
    const ret = wasm.session_resolve_comment(sheet, row, col, resolved);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_resolve_location(sheet, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_resolve_location(val2, ptr0, len0);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

export function session_restore_version(id, at_ms) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.session_restore_version(id, at_ms);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_row_at_px(sheet, px) {
    const ret = wasm.session_row_at_px(sheet, px);
    return ret >>> 0;
}

export function session_row_height(sheet, row) {
    const ret = wasm.session_row_height(sheet, row);
    return ret;
}

export function session_row_height_points(sheet, row) {
    const ret = wasm.session_row_height_points(sheet, row);
    return ret;
}

export function session_row_offset_px(sheet, row) {
    const ret = wasm.session_row_offset_px(sheet, row);
    return ret;
}

export function session_row_pinned(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_row_pinned(sheet, first, count);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_row_px(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_row_px(sheet, first, count);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_rows_hidden_by_values(sheet, col, values) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val2 = +sheet;
        const val3 = +col;
        const ptr0 = passStringToWasm0(values, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_rows_hidden_by_values(val2, val3, ptr0, len0);
        deferred4_0 = ret[0];
        deferred4_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

export function session_save() {
    const ret = wasm.session_save();
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function session_save_as(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_save_as(ptr0, len0);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
}

export function session_save_delimited(sheet, delimiter) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_save_delimited(sheet, delimiter);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_save_is_verbatim(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_save_is_verbatim(ptr0, len0);
    return ret !== 0;
}

export function session_save_loss() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_save_loss();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_save_loss_for(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_save_loss_for(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_save_native() {
    const ret = wasm.session_save_native();
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function session_set_active_sheet(index) {
    const ret = wasm.session_set_active_sheet(index);
    return ret !== 0;
}

export function session_set_align(sheet, r0, c0, r1, c1, align) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(align, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_align(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_all_col_width(sheet, px) {
    const ret = wasm.session_set_all_col_width(sheet, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_all_row_height(sheet, px) {
    const ret = wasm.session_set_all_row_height(sheet, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_border(sheet, r0, c0, r1, c1, kind, style, color) {
    const val4 = +sheet;
    const val5 = +r0;
    const val6 = +c0;
    const val7 = +r1;
    const val8 = +c1;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(style, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(color, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_border(val4, val5, val6, val7, val8, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_calculation_mode(mode) {
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    wasm.session_set_calculation_mode(ptr0, len0);
}

export function session_set_cell(sheet, row, col, input) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(input, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_cell(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_cell_protection(sheet, r0, c0, r1, c1, which, on) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const val7 = +on;
    const ptr0 = passStringToWasm0(which, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_cell_protection(val2, val3, val4, val5, val6, ptr0, len0, val7);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_cf_stop(sheet, index, stop) {
    const ret = wasm.session_set_cf_stop(sheet, index, stop);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_chart(sheet, index, json) {
    let deferred5_0;
    let deferred5_1;
    try {
        const val2 = +sheet;
        const val3 = +index;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_set_chart(val2, val3, ptr0, len0);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

export function session_set_clock(now_serial, seed) {
    wasm.session_set_clock(now_serial, seed);
}

export function session_set_col_width(sheet, col, px) {
    const ret = wasm.session_set_col_width(sheet, col, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_col_width_chars_range(sheet, c0, c1, chars) {
    const ret = wasm.session_set_col_width_chars_range(sheet, c0, c1, chars);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_col_width_range(sheet, c0, c1, px) {
    const ret = wasm.session_set_col_width_range(sheet, c0, c1, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_comment(sheet, row, col, text, author, created) {
    const val4 = +sheet;
    const val5 = +row;
    const val6 = +col;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(author, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(created, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_comment(val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_custom_function_source(guid, name, source) {
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(source, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_custom_function_source(ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_custom_functions(json) {
    const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_custom_functions(ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_custom_results(json) {
    const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_custom_results(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

export function session_set_doc_properties(title, subject, description, keywords, creator) {
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
    try {
        ptr0 = passStringToWasm0(title, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(subject, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(description, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(keywords, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
        ptr4 = passStringToWasm0(creator, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len4 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_doc_properties(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_fill(sheet, r0, c0, r1, c1, hex, theme_slot, theme_tint) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const val7 = +theme_slot;
    const val8 = +theme_tint;
    const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_fill(val2, val3, val4, val5, val6, ptr0, len0, val7, val8);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_filter_custom(sheet, col, op, val, op2, val2, and) {
    const val5 = +sheet;
    const val6 = +col;
    const val7 = +and;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passStringToWasm0(op, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(val, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(op2, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(val2, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_filter_custom(val5, val6, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, val7);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_filter_range(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_set_filter_range(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_filter_values(sheet, col, values) {
    const val2 = +sheet;
    const val3 = +col;
    const ptr0 = passArrayJsValueToWasm0(values, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_filter_values(val2, val3, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_font_color(sheet, r0, c0, r1, c1, hex, theme_slot, theme_tint) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const val7 = +theme_slot;
    const val8 = +theme_tint;
    const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_font_color(val2, val3, val4, val5, val6, ptr0, len0, val7, val8);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_font_flags(sheet, r0, c0, r1, c1, bold, italic, underline, strike) {
    const ret = wasm.session_set_font_flags(sheet, r0, c0, r1, c1, bold, italic, underline, strike);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_font_name(sheet, r0, c0, r1, c1, name) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_font_name(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_font_size(sheet, r0, c0, r1, c1, points) {
    const ret = wasm.session_set_font_size(sheet, r0, c0, r1, c1, points);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_freeze(sheet, rows, cols) {
    const ret = wasm.session_set_freeze(sheet, rows, cols);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_gridlines_hidden(sheet, hidden) {
    const ret = wasm.session_set_gridlines_hidden(sheet, hidden);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_headers_hidden(sheet, hidden) {
    const ret = wasm.session_set_headers_hidden(sheet, hidden);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_hyperlink(sheet, row, col, target, location, tooltip, display) {
    const val5 = +sheet;
    const val6 = +row;
    const val7 = +col;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(location, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(tooltip, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(display, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_hyperlink(val5, val6, val7, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_list_validation(sheet, r0, c0, r1, c1, values) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passArrayJsValueToWasm0(values, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_list_validation(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_list_validation_range(sheet, r0, c0, r1, c1, source) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(source, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_list_validation_range(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_macro(guid, name, source, autostart) {
    const val4 = +autostart;
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(source, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_macro(ptr0, len0, ptr1, len1, ptr2, len2, val4);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_macro_autostart(guid, on) {
    const val2 = +on;
    const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_macro_autostart(ptr0, len0, val2);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_macro_source(guid, source) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(guid, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(source, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_macro_source(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_name(old_name, old_sheet, name, sheet, refers_to, comment) {
    const val5 = +old_sheet;
    const val6 = +sheet;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passStringToWasm0(old_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(refers_to, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(comment, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_name(ptr0, len0, val5, ptr1, len1, val6, ptr2, len2, ptr3, len3);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_number_format(sheet, r0, c0, r1, c1, code) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_number_format(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_page_setup(sheet, keys, values) {
    const val3 = +sheet;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArrayJsValueToWasm0(keys, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayJsValueToWasm0(values, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__externref_drop_slice(ptr1, len1); wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__externref_drop_slice(ptr0, len0); wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.session_set_page_setup(val3, ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_personal_filter(sheet, rows) {
    const val2 = +sheet;
    const ptr0 = passStringToWasm0(rows, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_personal_filter(val2, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_pivot(sheet, index, json) {
    let deferred5_0;
    let deferred5_1;
    try {
        const val2 = +sheet;
        const val3 = +index;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_set_pivot(val2, val3, ptr0, len0);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

export function session_set_print_area(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_set_print_area(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_print_title_rows(sheet, r0, r1) {
    const ret = wasm.session_set_print_title_rows(sheet, r0, r1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_read_only(on) {
    wasm.session_set_read_only(on);
}

export function session_set_rotation(sheet, r0, c0, r1, c1, rotation) {
    const ret = wasm.session_set_rotation(sheet, r0, c0, r1, c1, rotation);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_row_height(sheet, row, px) {
    const ret = wasm.session_set_row_height(sheet, row, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_row_height_points_range(sheet, r0, r1, points) {
    const ret = wasm.session_set_row_height_points_range(sheet, r0, r1, points);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_row_height_range(sheet, r0, r1, px) {
    const ret = wasm.session_set_row_height_range(sheet, r0, r1, px);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_sheet_protected(index, on) {
    const ret = wasm.session_set_sheet_protected(index, on);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_sheet_visibility(index, state) {
    const val2 = +index;
    const ptr0 = passStringToWasm0(state, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_sheet_visibility(val2, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_tab_color(sheet, hex) {
    const val2 = +sheet;
    const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_tab_color(val2, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_table_headers(sheet, row, col, on) {
    const ret = wasm.session_set_table_headers(sheet, row, col, on);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_table_style(sheet, row, col, style, flags) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const val5 = +flags;
    const ptr0 = passStringToWasm0(style, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_table_style(val2, val3, val4, ptr0, len0, val5);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_text_overflow(sheet, r0, c0, r1, c1, mode) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_text_overflow(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_time_budget_ms(ms) {
    wasm.session_set_time_budget_ms(ms);
}

export function session_set_totals_function(sheet, row, col, func) {
    const val2 = +sheet;
    const val3 = +row;
    const val4 = +col;
    const ptr0 = passStringToWasm0(func, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_totals_function(val2, val3, val4, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_validation(sheet, r0, c0, r1, c1, kind, op, f1, f2, allow_blank, error_text) {
    const val6 = +sheet;
    const val7 = +r0;
    const val8 = +c0;
    const val9 = +r1;
    const val10 = +c1;
    const val11 = +allow_blank;
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
    try {
        ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(op, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = passStringToWasm0(f1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = passStringToWasm0(f2, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
        ptr4 = passStringToWasm0(error_text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len4 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_validation(val6, val7, val8, val9, val10, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, val11, ptr4, len4);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_validation_messages(sheet, r0, c0, r1, c1, style, titles, hide_dropdown) {
    const val3 = +sheet;
    const val4 = +r0;
    const val5 = +c0;
    const val6 = +r1;
    const val7 = +c1;
    const val8 = +hide_dropdown;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(style, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArrayJsValueToWasm0(titles, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__externref_drop_slice(ptr1, len1); wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.session_set_validation_messages(val3, val4, val5, val6, val7, ptr0, len0, ptr1, len1, val8);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_valign(sheet, r0, c0, r1, c1, valign) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(valign, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_valign(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_view_option(sheet, which, on) {
    const val2 = +sheet;
    const val3 = +on;
    const ptr0 = passStringToWasm0(which, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_set_view_option(val2, ptr0, len0, val3);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_set_volatile(now, seed) {
    wasm.session_set_volatile(now, seed);
}

export function session_sheet_names() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_sheet_names();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_sheet_protected() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_sheet_protected();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_sheet_protection(index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_sheet_protection(index);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_sheet_visibility() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_sheet_visibility();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_shift_cells(sheet, r0, c0, r1, c1, insert, vertical) {
    const ret = wasm.session_shift_cells(sheet, r0, c0, r1, c1, insert, vertical);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_show_outline_level(sheet, level, columns) {
    const ret = wasm.session_show_outline_level(sheet, level, columns);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_snapshot() {
    const ret = wasm.session_snapshot();
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function session_sort_range_multi(sheet, r0, c0, r1, c1, key_cols, ascending) {
    const val3 = +sheet;
    const val4 = +r0;
    const val5 = +c0;
    const val6 = +r1;
    const val7 = +c1;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArray32ToWasm0(key_cols, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(ascending, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.session_sort_range_multi(val3, val4, val5, val6, val7, ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_special_cells(sheet, r0, c0, r1, c1, kind, types) {
    let deferred8_0;
    let deferred8_1;
    try {
        const val2 = +sheet;
        const val3 = +r0;
        const val4 = +c0;
        const val5 = +r1;
        const val6 = +c1;
        const val7 = +types;
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_special_cells(val2, val3, val4, val5, val6, ptr0, len0, val7);
        deferred8_0 = ret[0];
        deferred8_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred8_0, deferred8_1, 1);
    }
}

export function session_spill_owners(sheet, r0, r1, c0, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_spill_owners(sheet, r0, r1, c0, c1);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_tab_color(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_tab_color(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_table_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_table_at(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_table_autoexpand(sheet, row, col) {
    const ret = wasm.session_table_autoexpand(sheet, row, col);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_table_style_preview(style) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(style, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_table_style_preview(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function session_table_totals(sheet, row, col, on) {
    const ret = wasm.session_table_totals(sheet, row, col, on);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_tables(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_tables(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_toggle_bold(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_toggle_bold(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_italic(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_toggle_italic(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_outline(sheet, index, columns) {
    const ret = wasm.session_toggle_outline(sheet, index, columns);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_page_break(sheet, row, col) {
    const ret = wasm.session_toggle_page_break(sheet, row, col);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_strike(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_toggle_strike(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_underline(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_toggle_underline(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_vert_align(sheet, r0, c0, r1, c1, which) {
    const val2 = +sheet;
    const val3 = +r0;
    const val4 = +c0;
    const val5 = +r1;
    const val6 = +c1;
    const ptr0 = passStringToWasm0(which, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_toggle_vert_align(val2, val3, val4, val5, val6, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_toggle_wrap(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_toggle_wrap(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_totals_functions(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_totals_functions(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_trace(sheet, row, col, deps) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_trace(sheet, row, col, deps);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_transfer_begin() {
    const ret = wasm.session_transfer_begin();
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0];
}

export function session_transfer_cancel() {
    wasm.session_transfer_cancel();
}

export function session_transfer_next(max_items) {
    const ret = wasm.session_transfer_next(max_items);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v1;
}

export function session_transfer_sent() {
    const ret = wasm.session_transfer_sent();
    return ret;
}

export function session_undo() {
    const ret = wasm.session_undo();
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_undo_label() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_undo_label();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_undo_mark() {
    const ret = wasm.session_undo_mark();
    return ret;
}

export function session_ungroup(sheet, a, b, columns) {
    const ret = wasm.session_ungroup(sheet, a, b, columns);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_unhide_cols(sheet, c0, c1) {
    const ret = wasm.session_unhide_cols(sheet, c0, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_unhide_rows(sheet, r0, r1) {
    const ret = wasm.session_unhide_rows(sheet, r0, r1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_unmerge_cells(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_unmerge_cells(sheet, r0, c0, r1, c1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_unprotect_sheet(index, password) {
    const val2 = +index;
    const ptr0 = passStringToWasm0(password, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_unprotect_sheet(val2, ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

export function session_used_bounds(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_used_bounds(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_validation_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_validation_at(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_validation_error(sheet, row, col, input) {
    let deferred5_0;
    let deferred5_1;
    try {
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(input, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.session_validation_error(val2, val3, val4, ptr0, len0);
        deferred5_0 = ret[0];
        deferred5_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

export function session_validation_messages(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_validation_messages(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_validation_prompt(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_validation_prompt(sheet, row, col);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_vba_modules() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_vba_modules();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_versions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_versions();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function session_versions_bytes() {
    const ret = wasm.session_versions_bytes();
    return ret;
}

export function session_view_options(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.session_view_options(sheet);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function set_cjk_default_region(code) {
    const ptr0 = passStringToWasm0(code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.set_cjk_default_region(ptr0, len0);
    return ret !== 0;
}

export function sheet_name_quoted(name) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.sheet_name_quoted(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function theme_colors() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.theme_colors();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function validate_formula(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.validate_formula(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

export function version() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.version();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

export function writable_extensions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.writable_extensions();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_string_get_7ce8eee7fd327545: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_getRandomValues_2dd18d196cda08aa: function() { return handleError(function (arg0, arg1) {
            globalThis.crypto.getRandomValues(getArrayU8FromWasm0(arg0, arg1));
        }, arguments); },
        __wbg_now_fe2ecb8238df7da2: function() {
            const ret = performance.now();
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./misty_sheets_wasm_bg.js": import0,
    };
}

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    for (let i = 0; i < array.length; i++) {
        const add = addToExternrefTable0(array[i]);
        getDataViewMemory0().setUint32(ptr + 4 * i, add, true);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);
                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;

    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {
    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('misty_sheets_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
