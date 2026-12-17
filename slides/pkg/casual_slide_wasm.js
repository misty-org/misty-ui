/* @ts-self-types="./casual_slide_wasm.d.ts" */

/**
 * Add Animation: effect `kind` (0 Appear, 1 Fade, 2 Fly In, 3 Pulse, 4 Disappear,
 * 5 Fade Out) on shape `node`, starting `start` (0 on click, 1 with, 2 after previous).
 *
 * # Errors
 *
 * `CS-WSM-0006` for another number or a shape with no id; `CS-TXN-0008` for a
 * timing this build does not edit.
 * @param {number} index
 * @param {number} node
 * @param {number} kind
 * @param {number} start
 * @returns {boolean}
 */
export function add_animation(index, node, kind, start) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.add_animation(retptr, index, node, kind, start);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * New Comment on slide `index`: on shape `node`, or the slide with a negative `node`, at
 * `x`, `y` in EMU, by the author `author_id` named `author`, with the host's `id` and
 * `created` time. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for empty text, an id that is not a GUID or a time that is not
 * `xsd:dateTime`; the edit's own code.
 * @param {number} index
 * @param {number} node
 * @param {number} x
 * @param {number} y
 * @param {string} text
 * @param {string} author_id
 * @param {string} author
 * @param {string} id
 * @param {string} created
 * @returns {boolean}
 */
export function add_comment(index, node, x, y, text, author_id, author, id, created) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val6 = +index;
        const val7 = +node;
        const val8 = +x;
        const val9 = +y;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(author_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(author, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(created, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_export3(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.add_comment(retptr, val6, val7, val8, val9, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Arrange > Rotate > Flip Horizontal or Flip Vertical (`UX-006`): one undo step.
 *
 * # Errors
 *
 * `CS-TXN-0001` for no such shape.
 * @param {number} index
 * @param {number} node
 * @param {boolean} horizontal
 * @returns {boolean}
 */
export function arrange_flip(index, node, horizontal) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.arrange_flip(retptr, index, node, horizontal);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Arrange (`UX-006`): move shape `node` of slide `index` in z-order, `order` 0 Bring
 * to Front, 1 Bring Forward, 2 Send Backward, 3 Send to Back. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another number or a shape inside a group.
 * @param {number} index
 * @param {number} node
 * @param {number} order
 * @returns {boolean}
 */
export function arrange_order(index, node, order) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.arrange_order(retptr, index, node, order);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Put slide `index` on layout `layout`, an ordinal from `slide_layouts`, remapping its
 * placeholders (`PAR-07`, Home > Layout): one undo step. `false` when it is already on
 * it.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a part that is not a layout; `CS-TXN-0015` in a shared session.
 * @param {number} index
 * @param {number} layout
 * @returns {boolean}
 */
export function change_slide_layout(index, layout) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.change_slide_layout(retptr, index, layout);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * A chart's data as `[kind, categories, series, category…, (name, value…)…]`, every
 * item a string and a blank value empty. Names are document text.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a chart other than column, bar, line or pie.
 * @param {number} index
 * @param {number} node
 * @returns {string[]}
 */
export function chart_data(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.chart_data(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * How many shapes the engine's clipboard holds.
 * @returns {number}
 */
export function clipboard_shapes() {
    const ret = wasm.clipboard_shapes();
    return ret >>> 0;
}

/**
 * How many slides the engine's clipboard holds.
 * @returns {number}
 */
export function clipboard_slides() {
    const ret = wasm.clipboard_slides();
    return ret >>> 0;
}

/**
 * Close the open deck, dropping its bytes.
 */
export function close() {
    wasm.close();
}

/**
 * Own chunks through `through` are committed; the room is at `revision`.
 * @param {bigint} through
 * @param {bigint} revision
 */
export function collab_acknowledge(through, revision) {
    wasm.collab_acknowledge(through, revision);
}

/**
 * Start a shared session as participant `client` at `revision` (`COL-04`): the deck
 * open must be the room's, its seed with its log replayed.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-COL-0004` for a participant number out of range.
 * @param {bigint} client
 * @param {bigint} revision
 */
export function collab_begin(client, revision) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.collab_begin(retptr, client, revision);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * End the shared session.
 */
export function collab_end() {
    wasm.collab_end();
}

/**
 * The next submission to send, as its JSON message; empty when there is none.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-COL-0003` for an edit with no wire form.
 * @returns {string}
 */
export function collab_flush() {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.collab_flush(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Where a caret at `offset` in a shape moves to after the last arrival.
 * @param {number} part
 * @param {number} node
 * @param {number} offset
 * @returns {number}
 */
export function collab_map_offset(part, node, offset) {
    const ret = wasm.collab_map_offset(part, node, offset);
    return ret >>> 0;
}

/**
 * This participant's presence as the JSON message to send: the slide, the selected
 * shapes, and the caret (`node` 0 for none) with the selection's other end.
 * @param {number} slide
 * @param {Uint32Array | number[]} shapes
 * @param {number} node
 * @param {number} offset
 * @param {number} anchor
 * @returns {string}
 */
export function collab_presence(slide, shapes, node, offset, anchor) {
    let deferred6_0;
    let deferred6_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +slide;
        const val3 = +node;
        const val4 = +offset;
        const val5 = +anchor;
        const ptr0 = passArray32ToWasm0(shapes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.collab_presence(retptr, val2, ptr0, len0, val3, val4, val5);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred6_0 = r0;
        deferred6_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred6_0, deferred6_1, 1);
    }
}

/**
 * Apply another participant's operations, a JSON array, at `revision`. Returns the
 * slide indexes they touched, `-2` for one not named.
 *
 * # Errors
 *
 * `CS-COL-0002` when this copy no longer agrees and must join again; `CS-COL-0004`
 * for a malformed message.
 * @param {string} ops
 * @param {bigint} revision
 * @returns {Int32Array}
 */
export function collab_receive(ops, revision) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = BigInt.asIntN(64, revision);
        const ptr0 = passStringToWasm0(ops, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.collab_receive(retptr, ptr0, len0, val2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v3 = getArrayI32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Replay a room's log, a JSON array, on the deck just opened from its seed.
 *
 * # Errors
 *
 * `CS-COL-0002` when an operation does not apply.
 * @param {string} ops
 */
export function collab_replay(ops) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ops, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.collab_replay(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Whether any own edit is not yet acknowledged.
 * @returns {boolean}
 */
export function collab_unacknowledged() {
    const ret = wasm.collab_unacknowledged();
    return ret !== 0;
}

/**
 * How many comment threads each slide has, in slide order.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {Uint32Array}
 */
export function comment_counts() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.comment_counts(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Copy shapes `nodes` of slide `index` to the engine's clipboard, which outlives the
 * deck; how many it holds.
 *
 * # Errors
 *
 * `CS-WSM-0010` for a shape that cannot be copied yet.
 * @param {number} index
 * @param {Uint32Array | number[]} nodes
 * @returns {number}
 */
export function copy_shapes(index, nodes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passArray32ToWasm0(nodes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.copy_shapes(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Copy slides `indices` to the engine's clipboard for the thumbnail pane (`PAR-10`),
 * which outlives the deck; how many it holds.
 *
 * # Errors
 *
 * `CS-WSM-0006` for no slide, too many, or one that is not there.
 * @param {Uint32Array | number[]} indices
 * @returns {number}
 */
export function copy_slides(indices) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray32ToWasm0(indices, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.copy_slides(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete thread `thread`, or its reply `reply` when that is not empty. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a thread or reply the slide does not hold.
 * @param {number} index
 * @param {string} thread
 * @param {string} reply
 * @returns {boolean}
 */
export function delete_comment(index, thread, reply) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +index;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(thread, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(reply, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.delete_comment(retptr, val3, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete a shape: one edit, one undo step.
 *
 * # Errors
 *
 * `CS-WSM-0004` for a shape that cannot be removed from the file yet.
 * @param {number} index
 * @param {number} node
 */
export function delete_shape(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.delete_shape(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete several shapes at once, one undo step.
 *
 * # Errors
 *
 * `CS-WSM-0004` if any one cannot be deleted yet; nothing changes then.
 * @param {number} index
 * @param {Uint32Array | number[]} nodes
 */
export function delete_shapes(index, nodes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passArray32ToWasm0(nodes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.delete_shapes(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete slide `index`.
 *
 * # Errors
 *
 * `CS-TXN-0006` for a slide that does not exist.
 * @param {number} index
 */
export function delete_slide(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.delete_slide(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Apply built-in theme `theme`, colour variant `variant`; with `colors_only` the fonts
 * stay (the Variants gallery). Returns whether anything changed.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a theme or variant that is not there; `CS-TXN-0010` when no
 * master has a theme to change.
 * @param {number} theme
 * @param {number} variant
 * @param {boolean} colors_only
 * @returns {boolean}
 */
export function design_apply_theme(theme, variant, colors_only) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.design_apply_theme(retptr, theme, variant, colors_only);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Format Background for slide `index`, or every slide with -1: `kind` 0 solid in
 * colour `a`, 1 a linear gradient from `a` to `b` at `angle` degrees, 2 reset to the
 * layout's. Colours are `0xRRGGBB`.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a bad `kind`; the slide's own error past the last slide.
 * @param {number} index
 * @param {number} kind
 * @param {number} a
 * @param {number} b
 * @param {number} angle
 * @returns {boolean}
 */
export function design_background(index, kind, a, b, angle) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.design_background(retptr, index, kind, a, b, angle);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Change the slide size to `cx` by `cy` EMU; `fit` 0 ensures the content fits, 1
 * maximizes it.
 *
 * # Errors
 *
 * `CS-TXN-0011` for a size outside 914400 to 51206400 EMU; `CS-WSM-0006` for a bad `fit`.
 * @param {number} cx
 * @param {number} cy
 * @param {number} fit
 * @returns {boolean}
 */
export function design_slide_size(cx, cy, fit) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.design_slide_size(retptr, cx, cy, fit);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The first master's twelve theme colours now, `0xRRGGBB`; empty with no theme.
 * @returns {Uint32Array}
 */
export function design_theme_colors() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.design_theme_colors(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The built-in themes, one line each: `name|major|minor|variants`, the variants
 * separated by `;`, each twelve `RRGGBB` separated by `,`. Static data of our own;
 * nothing from the document.
 * @returns {string[]}
 */
export function design_themes() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.design_themes(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * File > Info: the open deck's properties, counts and custom properties, as JSON
 * (see [`Viewer::document_info`]). Values are document text.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {string}
 */
export function document_info() {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.document_info(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Drag handle `handle` of shape `node` to a point in slide EMU; `first` starts the
 * gesture, which `edit_break_typing` ends. Whether anything changed.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a shape or handle that is not there.
 * @param {number} index
 * @param {number} node
 * @param {number} handle
 * @param {number} x
 * @param {number} y
 * @param {boolean} first
 * @returns {boolean}
 */
export function drag_shape_handle(index, node, handle, x, y, first) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.drag_shape_handle(retptr, index, node, handle, x, y, first);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Duplicate shapes `nodes` of slide `index` beside themselves; the new nodes.
 *
 * # Errors
 *
 * `CS-WSM-0010` for a shape that cannot be copied yet.
 * @param {number} index
 * @param {Uint32Array | number[]} nodes
 * @returns {Uint32Array}
 */
export function duplicate_shapes(index, nodes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passArray32ToWasm0(nodes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.duplicate_shapes(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v3 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Duplicate slide `index`; returns the copy's place.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {number}
 */
export function duplicate_slide(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.duplicate_slide(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * End the typing burst: the next keystroke is its own undo step.
 */
export function edit_break_typing() {
    wasm.edit_break_typing();
}

/**
 * Insert a row (0) or column (2) at `at`, or delete one (1, 3): one undo step.
 *
 * # Errors
 *
 * `CS-TXN-0013` for an edit the table cannot take; `CS-WSM-0006` for another number.
 * @param {number} index
 * @param {number} node
 * @param {number} what
 * @param {number} at
 * @returns {boolean}
 */
export function edit_table(index, node, what, at) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.edit_table(retptr, index, node, what, at);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Edits applied since the deck opened; counts up, never down (autosave, `SAVE-01`).
 * @returns {number}
 */
export function edits_applied() {
    const ret = wasm.edits_applied();
    return ret;
}

/**
 * Every slide of the open deck as one PDF, a page per slide, with real text.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {Uint8Array}
 */
export function export_pdf() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.export_pdf(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Find (`UX-006`): every place `query` occurs, five numbers a match: `[slide, part,
 * node, start, end]`.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @param {string} query
 * @param {boolean} match_case
 * @returns {Uint32Array}
 */
export function find_text(query, match_case) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +match_case;
        const ptr0 = passStringToWasm0(query, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.find_text(retptr, ptr0, len0, val2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v3 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The CSS font stack a family is shown with: its bundled face first, as OpenCalc's.
 * @param {string} name
 * @returns {string}
 */
export function font_css_stack(name) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.font_css_stack(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred2_0 = r0;
        deferred2_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * The regular face of the bundled family `name` renders as, for the page to register
 * as a `FontFace` when the Font list first opens, so each name is shown in its face.
 * @param {string} name
 * @returns {Uint8Array}
 */
export function font_face_bytes(name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.font_face_bytes(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v2 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v2;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The Font box's list: OpenCalc's `font_families`, `[{n,f,k}, …]` as JSON.
 * @returns {string}
 */
export function font_families() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.font_families(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred1_0 = r0;
        deferred1_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred1_0, deferred1_1, 1);
    }
}

/**
 * Group the top-level shapes `nodes` of slide `index` (`PAR-03`, Ctrl+G): one undo
 * step. Returns the new group's node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for fewer than two shapes, a placeholder or a table; `CS-TXN-0015` in
 * a shared session.
 * @param {number} index
 * @param {Uint32Array | number[]} nodes
 * @returns {number}
 */
export function group_selection(index, nodes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passArray32ToWasm0(nodes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.group_selection(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The shapes directly inside group `group` of slide `index`, as [`slide_shapes`]
 * gives a slide's, each box on the slide: a second click in a group picks one
 * (`UX-015`). Empty for a node that is not a group.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {number} group
 * @returns {Float64Array}
 */
export function group_shapes(index, group) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.group_shapes(retptr, index, group);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > Header & Footer (`UX-006`) on slide `index`, or on every slide with `all`:
 * `date` and `footer` as fixed text (empty to take them away), the slide number, and
 * "Don't show on title slide". One undo step.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {boolean} all
 * @param {string} date
 * @param {string} footer
 * @param {boolean} slide_number
 * @param {boolean} not_on_title
 * @returns {boolean}
 */
export function header_footer(index, all, date, footer, slide_number, not_on_title) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +index;
        const val4 = +all;
        const val5 = +slide_number;
        const val6 = +not_on_title;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(date, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(footer, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.header_footer(retptr, val3, val4, ptr0, len0, ptr1, len1, val5, val6);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Which slides are hidden, one byte each, 1 for hidden.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {Uint8Array}
 */
export function hidden_slides() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.hidden_slides(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > Chart: column (0), bar (1), line (2) or pie (3), with sample data, in a box,
 * EMU; returns its node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another kind.
 * @param {number} index
 * @param {number} kind
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @returns {number}
 */
export function insert_chart(index, kind, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.insert_chart(retptr, index, kind, x, y, cx, cy);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > Picture: PNG or JPEG bytes on slide `index` at a box in EMU; returns its
 * node.
 *
 * # Errors
 *
 * `CS-WSM-0008` for bytes that are not a PNG or JPEG picture.
 * @param {number} index
 * @param {Uint8Array | number[]} bytes
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @returns {number}
 */
export function insert_picture(index, bytes, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +x;
        const val4 = +y;
        const val5 = +cx;
        const val6 = +cy;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.insert_picture(retptr, val2, ptr0, len0, val3, val4, val5, val6);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert gallery preset `preset` on slide `index` at a box in EMU; `flags` bit 0
 * flips it horizontally, bit 1 vertically, bits 2 and 3 give a line one arrowhead or
 * two. Named `label` and a number. Returns its node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a name the preset table lacks.
 * @param {number} index
 * @param {string} preset
 * @param {string} label
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @param {number} flags
 * @returns {number}
 */
export function insert_preset(index, preset, label, x, y, cx, cy, flags) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +index;
        const val4 = +x;
        const val5 = +y;
        const val6 = +cx;
        const val7 = +cy;
        const val8 = +flags;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(preset, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(label, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.insert_preset(retptr, val3, ptr0, len0, ptr1, len1, val4, val5, val6, val7, val8);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert a text box (0), rectangle (1), oval (2), line (3) or arrow (4) on slide
 * `index` at a box in EMU; returns its node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another kind.
 * @param {number} index
 * @param {number} kind
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @returns {number}
 */
export function insert_shape(index, kind, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.insert_shape(retptr, index, kind, x, y, cx, cy);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > Table: `rows` by `columns` on slide `index` in a box, EMU; returns its node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for no rows or columns, or more than 75.
 * @param {number} index
 * @param {number} rows
 * @param {number} columns
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @returns {number}
 */
export function insert_table(index, rows, columns, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.insert_table(retptr, index, rows, columns, x, y, cx, cy);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > WordArt (`UX-006`): style `style` of [`WORDART_STYLES`] at this box
 * (EMU) on slide `index`, on top: one undo step. Returns its node.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a style that is not one.
 * @param {number} index
 * @param {number} style
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @returns {number}
 */
export function insert_wordart(index, style, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.insert_wordart(retptr, index, style, x, y, cx, cy);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The width of the picture the last [`render_slide_rgba`] returned.
 * @returns {number}
 */
export function last_rgba_width() {
    const ret = wasm.last_rgba_width();
    return ret >>> 0;
}

/**
 * Move effect `from` of slide `index` to `to`.
 *
 * # Errors
 *
 * `CS-TXN-0004` for a place past the end.
 * @param {number} index
 * @param {number} from
 * @param {number} to
 * @returns {boolean}
 */
export function move_animation(index, from, to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.move_animation(retptr, index, from, to);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Move shape `node` of slide `index` to place `to` in z-order, 0 the back. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 * @param {number} index
 * @param {number} node
 * @param {number} to
 * @returns {boolean}
 */
export function move_shape_z(index, node, to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.move_shape_z(retptr, index, node, to);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Move slide `from` to place `to`.
 *
 * # Errors
 *
 * `CS-TXN-0006` for a place past the end.
 * @param {number} from
 * @param {number} to
 */
export function move_slide(from, to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.move_slide(retptr, from, to);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * New Slide on layout `layout` at place `at`; returns the place.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a layout that is not one; `CS-TXN-0006` for a bad place.
 * @param {number} at
 * @param {number} layout
 * @returns {number}
 */
export function new_slide(at, layout) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.new_slide(retptr, at, layout);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Slide `index`'s notes body, `[part, node]`, made first with `create`; empty when there
 * is none.
 *
 * # Errors
 *
 * `CS-WSM-0007` when the notes slide could not be built; the edit's own code.
 * @param {number} index
 * @param {boolean} create
 * @returns {Uint32Array}
 */
export function notes_body(index, create) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.notes_body(retptr, index, create);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Open a deck's bytes into the session, replacing any deck open before. A deck
 * that cannot be opened leaves the previous one in place.
 *
 * # Errors
 *
 * The reader's own code when the bytes cannot be read as a presentation at all.
 * @param {Uint8Array | number[]} bytes
 */
export function open(bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.open(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * File > New: open the built-in blank presentation, one Title Slide, replacing any
 * deck open before.
 *
 * # Errors
 *
 * `CS-WSM-0007` if the blank deck could not be built, which a correct build never does.
 */
export function open_blank() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.open_blank(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * File > New from a template (`PAR-18`): the blank presentation in built-in theme
 * `theme` (an index of `design_themes`), replacing any deck open before.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a theme that is not there; `CS-WSM-0007` if the blank deck could
 * not be built.
 * @param {number} theme
 */
export function open_template(theme) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.open_template(retptr, theme);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Animation Painter (`UX-006`): shape `to` on slide `index` gets shape `from`'s
 * effects in place of its own.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a shape with no id or a source with no effect to copy.
 * @param {number} index
 * @param {number} from
 * @param {number} to
 * @returns {boolean}
 */
export function paint_animation(index, from, to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.paint_animation(retptr, index, from, to);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Paste the engine's clipboard onto slide `index`, one undo step; the new nodes.
 *
 * # Errors
 *
 * `CS-WSM-0010` for a shape that cannot be pasted onto this slide.
 * @param {number} index
 * @returns {Uint32Array}
 */
export function paste_shapes(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.paste_shapes(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Paste the engine's slides at place `at`, one undo step: `[first place, how many,
 * objects left out]`, the last only when they came from another deck.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a place past the end; the edit's own code.
 * @param {number} at
 * @returns {Uint32Array}
 */
export function paste_slides(at) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.paste_slides(retptr, at);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Picture `node`'s crop: left, top, right, bottom, thousandths of a percent.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node that is not a picture.
 * @param {number} index
 * @param {number} node
 * @returns {Int32Array}
 */
export function picture_crop(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.picture_crop(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayI32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The Shapes gallery's icon for preset `name` at `w` by `h` units, as SVG path data
 * ([`preset_outline`]); empty for a name the table lacks (`SHAPE-01`).
 * @param {string} name
 * @param {number} w
 * @param {number} h
 * @returns {string}
 */
export function preset_icon(name, w, h) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +w;
        const val3 = +h;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.preset_icon(retptr, ptr0, len0, val2, val3);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred4_0 = r0;
        deferred4_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred4_0, deferred4_1, 1);
    }
}

/**
 * The names of every preset shape the geometry engine has, sorted, for the Shapes
 * gallery (`SHAPE-01`).
 * @returns {string[]}
 */
export function preset_names() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.preset_names(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The collaboration protocol's version.
 * @returns {number}
 */
export function protocol_version() {
    const ret = wasm.protocol_version();
    return ret >>> 0;
}

/**
 * Redo the latest undone edit. Returns the slide it changed, or -1.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {number}
 */
export function redo() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.redo(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Register one CJK font slice, as fetched: `variant` is its directory
 * (`jp-sans-400`), `bytes` the WOFF2 file. Returns how many characters it maps.
 *
 * # Errors
 *
 * An unknown variant, bytes that are not a readable face (a 404 page, a truncated
 * download), or a registry past its size cap: each refused rather than stored.
 * @param {string} variant
 * @param {Uint8Array | number[]} bytes
 * @returns {number}
 */
export function register_font_slice(variant, bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(variant, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.register_font_slice(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete effect `at` of slide `index`.
 *
 * # Errors
 *
 * `CS-TXN-0004` for a place past the end.
 * @param {number} index
 * @param {number} at
 * @returns {boolean}
 */
export function remove_animation(index, at) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.remove_animation(retptr, index, at);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Remove a custom property by name. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @param {string} name
 * @returns {boolean}
 */
export function remove_custom_property(name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.remove_custom_property(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Rename shape `node` of slide `index`. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 * @param {number} index
 * @param {number} node
 * @param {string} name
 * @returns {boolean}
 */
export function rename_shape(index, node, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.rename_shape(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Draw slide `index` (from 0) `width` pixels wide, as PNG bytes.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck, `CS-WSM-0002` for a width outside 1 to 4096,
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {number} width
 * @returns {Uint8Array}
 */
export function render_slide_png(index, width) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.render_slide_png(retptr, index, width);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Slide `index` as PNG with the shapes `nodes` hidden, for a show's animation steps.
 *
 * # Errors
 *
 * As [`render_slide_png`].
 * @param {number} index
 * @param {number} width
 * @param {Uint32Array | number[]} nodes
 * @returns {Uint8Array}
 */
export function render_slide_png_hiding(index, width, nodes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +width;
        const ptr0 = passArray32ToWasm0(nodes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.render_slide_png_hiding(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v4 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v4;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Draw slide `index` (from 0) about `width` pixels wide, as straight RGBA. The
 * width actually drawn is `pixels.length / 4 / height`; ask
 * [`last_rgba_width`] for it.
 *
 * # Errors
 *
 * As [`render_slide_png`], and `CS-WSM-0003` if the picture cannot be read back.
 * @param {number} index
 * @param {number} width
 * @returns {Uint8Array}
 */
export function render_slide_rgba(index, width) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.render_slide_rgba(retptr, index, width);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The Animation Styles gallery: shape `node`'s effects become `kind`; -1 removes them.
 *
 * # Errors
 *
 * As [`add_animation`].
 * @param {number} index
 * @param {number} node
 * @param {number} kind
 * @returns {boolean}
 */
export function replace_animation(index, node, kind) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.replace_animation(retptr, index, node, kind);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Replace All (`UX-006`): every match of `query` becomes `with`, one undo step;
 * returns the count.
 *
 * # Errors
 *
 * The edit's own `CS-TXN` code; nothing changes.
 * @param {string} query
 * @param {string} _with
 * @param {boolean} match_case
 * @returns {number}
 */
export function replace_text_all(query, _with, match_case) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +match_case;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(query, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(_with, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.replace_text_all(retptr, ptr0, len0, ptr1, len1, val3);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Replace (`UX-006`): the match at `[start, end)` of a shape becomes `with`.
 *
 * # Errors
 *
 * The edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {string} _with
 * @returns {boolean}
 */
export function replace_text_one(part, node, start, end, _with) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +start;
        const val5 = +end;
        const ptr0 = passStringToWasm0(_with, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.replace_text_one(retptr, val2, val3, val4, val5, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Reply to thread `thread` of slide `index`. One undo step.
 *
 * # Errors
 *
 * As [`add_comment`], and `CS-WSM-0006` for a thread the slide does not hold.
 * @param {number} index
 * @param {string} thread
 * @param {string} text
 * @param {string} author_id
 * @param {string} author
 * @param {string} id
 * @param {string} created
 * @returns {boolean}
 */
export function reply_comment(index, thread, text, author_id, author, id, created) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val7 = +index;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5;
        try {
            ptr0 = passStringToWasm0(thread, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(author_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(author, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len4 = WASM_VECTOR_LEN;
            ptr5 = passStringToWasm0(created, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len5 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr5) { wasm.__wbindgen_export3(ptr5, len5 * 1, 1); }
            if (ptr4) { wasm.__wbindgen_export3(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.reply_comment(retptr, val7, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Reset Picture, or with `and_size` Reset Picture & Size.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node that is not a picture.
 * @param {number} index
 * @param {number} node
 * @param {boolean} and_size
 * @returns {boolean}
 */
export function reset_picture(index, node, and_size) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.reset_picture(retptr, index, node, and_size);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Home > Reset (`UX-006`): slide `index`'s placeholders back to their layout's
 * position, size and look. One undo step.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {boolean}
 */
export function reset_slide(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.reset_slide(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Resolve thread `thread`, or reopen it. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a thread the slide does not hold.
 * @param {number} index
 * @param {string} thread
 * @param {boolean} resolved
 * @returns {boolean}
 */
export function resolve_comment(index, thread, resolved) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +resolved;
        const ptr0 = passStringToWasm0(thread, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.resolve_comment(retptr, val2, ptr0, len0, val3);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The open deck as a `.pptx` file, through the writer. Unedited, it is the file
 * that was opened, byte for byte.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; the writer's own code if it refuses.
 * @returns {Uint8Array}
 */
export function save_deck() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.save_deck(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The deck as a file of another type (File > Save As): `pptx`, `ppsx`, `potx`, or a
 * macro-enabled one. `drop_macros` is the user's yes to losing a macro project.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another extension; the writer's `CS-SAV-*` code for a pair it
 * refuses, or a macro project not confirmed for removal.
 * @param {string} extension
 * @param {boolean} drop_macros
 * @returns {Uint8Array}
 */
export function save_deck_as(extension, drop_macros) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +drop_macros;
        const ptr0 = passStringToWasm0(extension, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.save_deck_as(retptr, ptr0, len0, val2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v3 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Add Section at slide `index` (`UX-006`), with ids the page makes: `id` for it, and
 * `default_id` for the "Default Section" a deck with none gets before it.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a bad name or id, or a slide that already starts a section.
 * @param {number} index
 * @param {string} name
 * @param {string} id
 * @param {string} default_id
 * @returns {boolean}
 */
export function section_add(index, name, id, default_id) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +index;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(default_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.section_add(retptr, val4, ptr0, len0, ptr1, len1, ptr2, len2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Remove section `at` (`UX-006`); its slides join the section before it.
 *
 * # Errors
 *
 * `CS-WSM-0006` for no such section.
 * @param {number} at
 * @returns {boolean}
 */
export function section_remove(at) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.section_remove(retptr, at);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Rename section `at` (`UX-006`).
 *
 * # Errors
 *
 * `CS-WSM-0006` for no such section or a bad name.
 * @param {number} at
 * @param {string} name
 * @returns {boolean}
 */
export function section_rename(at, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +at;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.section_rename(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Slide `index`'s shapes for the Selection Pane, front first, JSON.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string}
 */
export function selection_list(index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.selection_list(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Effect Options, Duration and Delay of effect `at` on slide `index` (`UX-006`):
 * `option` as [`casual_slide_transaction::EffectOption::from_code`] numbers it (99
 * keeps the effect's own), `ms` and `delay` in milliseconds.
 *
 * # Errors
 *
 * `CS-WSM-0006` for an effect this build does not write.
 * @param {number} index
 * @param {number} at
 * @param {number} option
 * @param {number} ms
 * @param {number} delay
 * @returns {boolean}
 */
export function set_animation(index, at, option, ms, delay) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_animation(retptr, index, at, option, ms, delay);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Set when effect `at` of slide `index` starts.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another number.
 * @param {number} index
 * @param {number} at
 * @param {number} start
 * @returns {boolean}
 */
export function set_animation_start(index, at, start) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_animation_start(retptr, index, at, start);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Change a chart's data, in [`chart_data`]'s form: one undo step. A value that is not
 * a number is blank.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a malformed list, or a chart of the file given another shape.
 * @param {number} index
 * @param {number} node
 * @param {string[]} data
 * @returns {boolean}
 */
export function set_chart_data(index, node, data) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passArrayJsValueToWasm0(data, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_chart_data(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Set the region Han characters in a Latin-font run default to, as the system
 * locale does for PowerPoint. Accepts `jp`/`sc`/`tc`/`kr` or a language tag (`ja`,
 * `zh-CN`, `zh-TW`, `ko`). Returns whether it was understood; an unknown value
 * leaves the default as it was.
 * @param {string} code
 * @returns {boolean}
 */
export function set_cjk_default_region(code) {
    const ptr0 = passStringToWasm0(code, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.set_cjk_default_region(ptr0, len0);
    return ret !== 0;
}

/**
 * Add or change a custom property: `kind` 0 text, 1 number, 2 date (`YYYY-MM-DD`),
 * 3 yes or no. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for an empty name, an unknown kind, or a value not of the kind.
 * @param {string} name
 * @param {number} kind
 * @param {string} value
 * @returns {boolean}
 */
export function set_custom_property(name, kind, value) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +kind;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.set_custom_property(retptr, ptr0, len0, val3, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Give a File > Info property a value; empty removes it. One undo step. Whether
 * anything changed.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck, `CS-WSM-0006` for a key not in [`PROPERTY_KEYS`].
 * @param {string} key
 * @param {string} value
 * @returns {boolean}
 */
export function set_document_property(key, value) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(key, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.set_document_property(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Crop: picture `node` cropped to `l, t, r, b` and placed at `x, y, cx, cy`, as one
 * undo step (`UX-003`).
 *
 * # Errors
 *
 * `CS-WSM-0006` for a crop past the bounds, or a node that is not a picture.
 * @param {number} index
 * @param {number} node
 * @param {number} l
 * @param {number} t
 * @param {number} r
 * @param {number} b
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 */
export function set_picture_crop(index, node, l, t, r, b, x, y, cx, cy) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_picture_crop(retptr, index, node, l, t, r, b, x, y, cx, cy);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Picture Styles: one of [`PICTURE_STYLES`], by name.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a name the gallery lacks, or a node that is not a picture.
 * @param {number} index
 * @param {number} node
 * @param {string} name
 * @returns {boolean}
 */
export function set_picture_style(index, node, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_picture_style(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Give shape `node` of slide `index` this alt text (`PAR-44`); empty removes it. One
 * undo step.
 *
 * # Errors
 *
 * `CS-TXN-0001` for no such shape.
 * @param {number} index
 * @param {number} node
 * @param {string} text
 * @returns {boolean}
 */
export function set_shape_alt_text(index, node, text) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_shape_alt_text(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Shape Fill: `none` or a colour, as [`parse_color`] reads it.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a colour it cannot read, or a node that takes no fill.
 * @param {number} index
 * @param {number} node
 * @param {string} spec
 * @returns {boolean}
 */
export function set_shape_fill(index, node, spec) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(spec, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_shape_fill(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Hide shape `node` of slide `index`, or show it. One undo step.
 *
 * # Errors
 *
 * The edit's own code.
 * @param {number} index
 * @param {number} node
 * @param {boolean} hidden
 * @returns {boolean}
 */
export function set_shape_hidden(index, node, hidden) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_shape_hidden(retptr, index, node, hidden);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert > Link (`UX-006`): shape `node` of slide `index` links to `url` on a click,
 * or, with an empty `url`, its link is taken away. One undo step. Stored, never
 * fetched.
 *
 * # Errors
 *
 * `CS-WSM-0006` for an address other than `http:`, `https:` or `mailto:`.
 * @param {number} index
 * @param {number} node
 * @param {string} url
 * @returns {boolean}
 */
export function set_shape_link(index, node, url) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(url, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_shape_link(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Shape Outline: `what` 0 colour, 1 weight in EMU, 2 dash, 3 arrowheads.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a value it cannot read.
 * @param {number} index
 * @param {number} node
 * @param {number} what
 * @param {string} value
 * @returns {boolean}
 */
export function set_shape_outline(index, node, what, value) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const val4 = +what;
        const ptr0 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_shape_outline(retptr, val2, val3, val4, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Shape Styles: theme style `row`, `column` of the gallery.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a style the gallery lacks.
 * @param {number} index
 * @param {number} node
 * @param {number} row
 * @param {number} column
 * @returns {boolean}
 */
export function set_shape_style(index, node, row, column) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_shape_style(retptr, index, node, row, column);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Place a shape at a box, in EMU, rotated in 60000ths of a degree: one edit, one
 * undo step. A drag calls this once, at its end.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003`; `CS-TXN-0001` for no such shape.
 * @param {number} index
 * @param {number} node
 * @param {number} x
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @param {number} rotation
 */
export function set_shape_transform(index, node, x, y, cx, cy, rotation) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_shape_transform(retptr, index, node, x, y, cx, cy, rotation);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Place several shapes at once, one undo step: `boxes` is `node, x, y, cx, cy, rot`
 * for each, rotation in 60000ths of a degree.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a list not in sixes; the edit's own code.
 * @param {number} index
 * @param {Float64Array | number[]} boxes
 */
export function set_shape_transforms(index, boxes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passArrayF64ToWasm0(boxes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_shape_transforms(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Hide slide `index` in a slide show, or show it again.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {boolean} hidden
 */
export function set_slide_hidden(index, hidden) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_slide_hidden(retptr, index, hidden);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeFromExternrefTable0(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Give slide `index` a transition (0 none, 1 cut, 2 fade, 3 push, 4 wipe, 5 split,
 * 6 cover, 7 uncover, 8 zoom, 9 reveal) with Effect Options choice `option` (99, or
 * one the kind does not offer, for its default), lasting `ms` milliseconds.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another kind.
 * @param {number} index
 * @param {number} kind
 * @param {number} option
 * @param {number} ms
 * @returns {boolean}
 */
export function set_slide_transition(index, kind, option, ms) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_slide_transition(retptr, index, kind, option, ms);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Type a cell's text: one undo step. Returns whether anything changed.
 *
 * # Errors
 *
 * `CS-TXN-0013` for a cell that is not there.
 * @param {number} index
 * @param {number} node
 * @param {number} row
 * @param {number} column
 * @param {string} text
 * @returns {boolean}
 */
export function set_table_cell_text(index, node, row, column, text) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const val4 = +row;
        const val5 = +column;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_table_cell_text(retptr, val2, val3, val4, val5, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Give a table a style by id: one undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for an id that is not a GUID, or a node with no table.
 * @param {number} index
 * @param {number} node
 * @param {string} style
 * @returns {boolean}
 */
export function set_table_style(index, node, style) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const val3 = +node;
        const ptr0 = passStringToWasm0(style, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.set_table_style(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Advance Slide on slide `index` (`UX-004`): `on_click`, and after `after_ms`
 * milliseconds, `u32::MAX` for no timer.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {boolean} on_click
 * @param {number} after_ms
 * @returns {boolean}
 */
export function set_transition_advance(index, on_click, after_ms) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.set_transition_advance(retptr, index, on_click, after_ms);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Shape `node` of slide `index`'s alt text (`PAR-44`); empty when it has none.
 *
 * # Errors
 *
 * `CS-TXN-0001` for no such shape.
 * @param {number} index
 * @param {number} node
 * @returns {string}
 */
export function shape_alt_text(index, node) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.shape_alt_text(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Shape `node`'s yellow adjust handles on slide `index`: x and y in slide EMU, each.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node the slide's top level lacks.
 * @param {number} index
 * @param {number} node
 * @returns {Float64Array}
 */
export function shape_handles(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.shape_handles(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The address shape `node` of slide `index` links to; empty for a link from the file
 * and `undefined` for none.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @param {number} index
 * @param {number} node
 * @returns {string | undefined}
 */
export function shape_link(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.shape_link(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        let v1;
        if (r0 !== 0) {
            v1 = getStringFromWasm0(r0, r1);
            wasm.__wbindgen_export3(r0, r1 * 1, 1);
        }
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The name of shape `node` on slide `index`: document text, for `textContent` only.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {number} node
 * @returns {string}
 */
export function shape_name(index, node) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.shape_name(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * How each slide advances in a slide show (`UX-004`), two numbers a slide in order:
 * 1 when a click advances it (else 0), then Advance Slide After in milliseconds plus
 * one, 0 for none.
 *
 * # Errors
 *
 * `CS-WSM-0001` when no deck is open.
 * @returns {Uint32Array}
 */
export function show_advance() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.show_advance(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * How each slide takes part in a slide show, two numbers a slide in order:
 * flags (1: hidden, 2: has a transition, 4: the transition is played as it is,
 * not as a stand-in fade), then the transition's duration in milliseconds.
 *
 * # Errors
 *
 * `CS-WSM-0001` when no deck is open.
 * @returns {Uint32Array}
 */
export function show_plan() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.show_plan(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The Animation Pane's list for slide `index`: nine numbers an effect, `[node (-1
 * for none), kind (-1 for another), class, start, ms, x, y, cx, cy, option, delay]`,
 * class 1 entrance, 2 emphasis, 3 exit, 0 other; the box in EMU, zero for a shape
 * the editor cannot select; option as
 * [`casual_slide_transaction::EffectOption::code`], -1 for none; delay in ms.
 *
 * # Errors
 *
 * `CS-TXN-0008` for a timing this build does not edit.
 * @param {number} index
 * @returns {Float64Array}
 */
export function slide_animations(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_animations(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Slide `index`'s comment threads, JSON (`UX-011`).
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string}
 */
export function slide_comments(index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_comments(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * How many slides the open deck has.
 *
 * # Errors
 *
 * `CS-WSM-0001` when no deck is open.
 * @returns {number}
 */
export function slide_count() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_count(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The CJK slices the last drawn slide wanted and did not have, as JSON
 * `[{"chain":["jp-sans-400","sc-sans-400",…],"chars":"日本語"}]`, OpenCalc's shape.
 *
 * `chain` is where to look for each character, in order: the variant meant for
 * it, then the same style and weight in the other regions. A host fetches, for
 * each character, the slice of the first variant in the chain whose ranges hold
 * it, registers them, and draws again; an empty array means every character was
 * drawn in the face meant for it. Empty, too, when there is no deck.
 * @returns {string}
 */
export function slide_font_needs() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_font_needs(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred1_0 = r0;
        deferred1_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred1_0, deferred1_1, 1);
    }
}

/**
 * The layout ordinal slide `index` is on, or -1.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @param {number} index
 * @returns {bigint}
 */
export function slide_layout(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_layout(retptr, index);
        var r0 = getDataViewMemory0().getBigInt64(retptr + 8 * 0, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        return r0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The deck's layouts for the New Slide gallery: `[ordinal, name, ordinal, name, …]`.
 * A name is document text: the page shows it through `textContent` only.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {string[]}
 */
export function slide_layouts() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_layouts(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The speaker notes of slide `index` as plain text, for Presenter View; empty
 * when it has none.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string}
 */
export function slide_notes(index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_notes(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Slide `index` in Outline View (`UX-006`): `[part, title, body]`, a node being -1
 * where the slide has no such placeholder.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {BigInt64Array}
 */
export function slide_outline(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_outline(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayI64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Slide `index`'s ten theme colours, as the colour pickers show them.
 *
 * # Errors
 *
 * `CS-RND-*` for a slide that is not there.
 * @param {number} index
 * @returns {string[]}
 */
export function slide_palette(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_palette(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * What slide `index` left out when drawn, one line each: counts, feature names
 * and part names, never document content.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string[]}
 */
export function slide_report(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_report(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The deck's sections for the thumbnail pane (`UX-006`): two strings a section, its
 * name (document text) and the place of its first slide.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {string[]}
 */
export function slide_sections() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_sections(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The shapes on slide `index` the editor can select, back to front, seven numbers
 * each: node, x, y, cx, cy (EMU), rotation (60000ths of a degree), and flags
 * (`ShapeBox`'s bits). No document text crosses.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {Float64Array}
 */
export function slide_shapes(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_shapes(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The slide size in EMU, `[width, height]`.
 *
 * # Errors
 *
 * `CS-WSM-0001` when no deck is open.
 * @returns {Float64Array}
 */
export function slide_size() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_size(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The transition effect into slide `index`, by its element name (`push`), or
 * empty when it has none. For the show's report of what it played as a fade.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string}
 */
export function slide_transition(index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.slide_transition(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * A cell's plain text, a line feed between paragraphs. Document text: the page shows
 * it through a form field's value only.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a cell that is not there.
 * @param {number} index
 * @param {number} node
 * @param {number} row
 * @param {number} column
 * @returns {string}
 */
export function table_cell_text(index, node, row, column) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.table_cell_text(retptr, index, node, row, column);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * A table's rows, columns, each column's width and each row's height, EMU.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node that holds no table.
 * @param {number} index
 * @param {number} node
 * @returns {Float64Array}
 */
export function table_shape(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.table_shape(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The style id a table names, or empty.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node that holds no table.
 * @param {number} index
 * @param {number} node
 * @returns {string}
 */
export function table_style(index, node) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.table_style(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Table Design's styles: `[id, name, id, name, …]`. Names are document text.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {string[]}
 */
export function table_styles() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.table_styles(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * A text body's paragraphs and runs, JSON, for the notes editor.
 *
 * # Errors
 *
 * `CS-WSM-0005` when the shape has no text.
 * @param {number} part
 * @param {number} node
 * @returns {string}
 */
export function text_body_runs(part, node) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_body_runs(retptr, part, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * The caret at `offset`: `[x1, y1, x2, y2]`, its top and bottom in slide EMU.
 *
 * # Errors
 *
 * `CS-WSM-0004` when the shape has no text.
 * @param {number} index
 * @param {number} part
 * @param {number} node
 * @param {number} offset
 * @returns {Float64Array}
 */
export function text_caret(index, part, node, offset) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_caret(retptr, index, part, node, offset);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Change Case over `[start, end)` (`PAR-20`): `mode` `sentence`, `lower`, `upper`,
 * `title` or `toggle`. One undo step; each run keeps its look.
 *
 * # Errors
 *
 * `CS-WSM-0006` for another mode or a range past the text.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {string} mode
 * @returns {boolean}
 */
export function text_change_case(part, node, start, end, mode) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +start;
        const val5 = +end;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_change_case(retptr, val2, val3, val4, val5, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Delete `[start, end)`. Returns whether anything changed.
 *
 * # Errors
 *
 * The edit's own `CS-TXN` code; nothing changes.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @returns {boolean}
 */
export function text_delete(part, node, start, end) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_delete(retptr, part, node, start, end);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Bits 1, 2 and 4: bold, italic and underline of the character before `offset`.
 *
 * # Errors
 *
 * `CS-WSM-0004` when the shape has no text.
 * @param {number} part
 * @param {number} node
 * @param {number} offset
 * @returns {number}
 */
export function text_format_state(part, node, offset) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_format_state(retptr, part, node, offset);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Increase (`up`) or Decrease Font Size over `[start, end)`.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a range past the text; the edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {boolean} up
 * @returns {boolean}
 */
export function text_grow(part, node, start, end, up) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_grow(retptr, part, node, start, end, up);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The text box under a point of slide `index`, in slide EMU: `[part, node, offset]`,
 * or empty when there is none.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @param {number} x
 * @param {number} y
 * @returns {Float64Array}
 */
export function text_hit(index, x, y) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_hit(retptr, index, x, y);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Insert `text` at `at`. `typing` joins it to the keystrokes before it in one undo step.
 * Returns whether anything changed.
 *
 * # Errors
 *
 * The edit's own `CS-TXN` code; nothing changes.
 * @param {number} part
 * @param {number} node
 * @param {number} at
 * @param {string} text
 * @param {boolean} typing
 * @returns {boolean}
 */
export function text_insert(part, node, at, text, typing) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +at;
        const val5 = +typing;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_insert(retptr, val2, val3, val4, ptr0, len0, val5);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * A shape's text length in characters, a paragraph break counting one.
 *
 * # Errors
 *
 * `CS-WSM-0004` when the shape has no text.
 * @param {number} part
 * @param {number} node
 * @returns {number}
 */
export function text_length(part, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_length(retptr, part, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Where the caret goes on Home (0), End (1), Up (2) or Down (3).
 *
 * # Errors
 *
 * `CS-WSM-0005` for another number; `CS-WSM-0004` when the shape has no text.
 * @param {number} index
 * @param {number} part
 * @param {number} node
 * @param {number} offset
 * @param {number} how
 * @returns {number}
 */
export function text_navigate(index, part, node, offset, how) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_navigate(retptr, index, part, node, offset, how);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The offset in a shape's body nearest a point in slide EMU, for a drag.
 *
 * # Errors
 *
 * `CS-WSM-0004` when the shape has no text.
 * @param {number} index
 * @param {number} part
 * @param {number} node
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function text_offset_near(index, part, node, x, y) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_offset_near(retptr, index, part, node, x, y);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Paste formatted text from another application over `[start, end)` (`PAR-11`), one
 * undo step: `texts` the runs, `looks` five numbers a run (bold, italic, underline as
 * -1 unsaid, 0 or 1; size in hundredths of a point and colour as `0xRRGGBB`, -1
 * unsaid), `lists` two a pasted paragraph (0 plain, 1 bulleted, 2 numbered; level).
 * Where the caret lands.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a range past the text, lists not in twos or looks not in fives, or
 * past the paste bound of 262144 characters; the edit's own code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {string[]} texts
 * @param {Int32Array | number[]} looks
 * @param {Uint8Array | number[]} lists
 * @returns {number}
 */
export function text_paste_rich(part, node, start, end, texts, looks, lists) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +part;
        const val5 = +node;
        const val6 = +start;
        const val7 = +end;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passArrayJsValueToWasm0(texts, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(looks, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArray8ToWasm0(lists, wasm.__wbindgen_export);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export7(ptr0, len0); wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.text_paste_rich(retptr, val4, val5, val6, val7, ptr0, len0, ptr1, len1, ptr2, len2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 >>> 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Replace a shape's whole text, a line feed starting a paragraph, as one undo step
 * (`UX-006`, Outline View).
 *
 * # Errors
 *
 * `CS-WSM-0004` for a shape with no text; the edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {string} text
 * @returns {boolean}
 */
export function text_replace_all(part, node, text) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_replace_all(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * What the Font, Size, alignment and Bullets controls, and the Font dialog, show for
 * the character before `offset`, as [`Viewer::run_state`] lists them.
 *
 * # Errors
 *
 * `CS-WSM-0005` when the shape has no text.
 * @param {number} part
 * @param {number} node
 * @param {number} offset
 * @returns {string[]}
 */
export function text_run_state(part, node, offset) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_run_state(retptr, part, node, offset);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The selection `[start, end)` as quadrilaterals, eight numbers each, in slide EMU.
 *
 * # Errors
 *
 * `CS-WSM-0004` when the shape has no text.
 * @param {number} index
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @returns {Float64Array}
 */
export function text_selection(index, part, node, start, end) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_selection(retptr, index, part, node, start, end);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayF64FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 8, 8);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The Font dialog's OK over `[start, end)` (`PAR-20`): `fields` alternate a name and
 * its value, as [`Viewer::set_font`] reads them. One undo step.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a field or value it cannot read, or an odd count; the edit's own
 * `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {string[]} fields
 * @returns {boolean}
 */
export function text_set_font(part, node, start, end, fields) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +start;
        const val5 = +end;
        const ptr0 = passArrayJsValueToWasm0(fields, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_set_font(retptr, val2, val3, val4, val5, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Paragraph alignment (`what` 0: `l`, `ctr`, `r`, `just`), Bullets (`what` 1: `on`,
 * `off`, `toggle` or a gallery style), Numbering (`what` 2: `toggle`, `off` or a
 * scheme), List Level (`what` 3: `up`, `down`) or Line Spacing (`what` 4: lines) for
 * the paragraphs `[start, end)` touches (`PAR-06`).
 *
 * # Errors
 *
 * `CS-WSM-0006` for a value it cannot read; the edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {number} what
 * @param {string} value
 * @returns {boolean}
 */
export function text_set_paragraphs(part, node, start, end, what, value) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +start;
        const val5 = +end;
        const val6 = +what;
        const ptr0 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_set_paragraphs(retptr, val2, val3, val4, val5, val6, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Set a Font group value over `[start, end)`: `what` 0 font name, 1 size in points,
 * 2 font colour, 3 highlight (a colour as [`parse_color`] reads it, or empty to clear),
 * 4 character spacing in points (empty for normal), 5 clear all formatting.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a value it cannot read; the edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {number} what
 * @param {string} value
 * @returns {boolean}
 */
export function text_set_run(part, node, start, end, what, value) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +part;
        const val3 = +node;
        const val4 = +start;
        const val5 = +end;
        const val6 = +what;
        const ptr0 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.text_set_run(retptr, val2, val3, val4, val5, val6, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The plain text of `[start, end)`, for Copy and Cut.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a range past the text.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @returns {string}
 */
export function text_slice(part, node, start, end) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_slice(retptr, part, node, start, end);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Toggle bold (0), italic (1) or underline (2) over `[start, end)`.
 *
 * # Errors
 *
 * `CS-WSM-0005` for another number; the edit's own `CS-TXN` code.
 * @param {number} part
 * @param {number} node
 * @param {number} start
 * @param {number} end
 * @param {number} which
 * @returns {boolean}
 */
export function text_toggle(part, node, start, end, which) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.text_toggle(retptr, part, node, start, end, which);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The transition into slide `index` for the Transitions tab: `[kind, ms, option,
 * on_click, after]`. `kind` as [`casual_slide_transaction::TransitionKind::from_code`]
 * numbers it, 99 for an effect the tab does not offer; `option` as
 * [`casual_slide_transaction::TransitionOption::from_code`], 99 for none; `on_click`
 * 1 or 0; `after` the Advance Slide After time in milliseconds plus one, 0 for none.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {Uint32Array}
 */
export function transition_choice(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.transition_choice(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The direction of the transition into slide `index` (`l`, `u`, `horz out`), as
 * the show plays push, wipe and split; empty for an effect without one.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck; `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {string}
 */
export function transition_direction(index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.transition_direction(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr1 = r0;
        var len1 = r1;
        if (r3) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Apply To All: every slide gets slide `index`'s transition.
 *
 * # Errors
 *
 * `CS-RND-0003` for a slide that does not exist.
 * @param {number} index
 * @returns {boolean}
 */
export function transition_to_all(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.transition_to_all(retptr, index);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0 !== 0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Undo the latest edit. Returns the slide it changed, or -1.
 *
 * # Errors
 *
 * `CS-WSM-0001` with no deck.
 * @returns {number}
 */
export function undo() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.undo(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeFromExternrefTable0(r1);
        }
        return r0;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * `[can undo, can redo]`, each 0 or 1.
 * @returns {Uint8Array}
 */
export function undo_state() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.undo_state(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v1 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Ungroup group `node` of slide `index` (`PAR-03`, Ctrl+Shift+G): one undo step.
 * Returns the children's nodes, back to front.
 *
 * # Errors
 *
 * `CS-WSM-0006` for a node that is not a group; `CS-TXN-0015` in a shared session.
 * @param {number} index
 * @param {number} node
 * @returns {Uint32Array}
 */
export function ungroup_shape(index, node) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.ungroup_shape(retptr, index, node);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v1 = getArrayU32FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The engine's version.
 * @returns {string}
 */
export function version() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.version(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred1_0 = r0;
        deferred1_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred1_0, deferred1_1, 1);
    }
}

/**
 * The WordArt gallery's names, in order, for the page (`UX-006`).
 * @returns {string[]}
 */
export function wordart_styles() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.wordart_styles(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var v1 = getArrayJsValueFromWasm0(r0, r1);
        wasm.__wbindgen_export3(r0, r1 * 4, 4);
        return v1;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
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
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_export, wasm.__wbindgen_export2);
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
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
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
        "./casual_slide_wasm_bg.js": import0,
    };
}

function addToExternrefTable0(obj) {
    const idx = wasm.__wbindgen_export5();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayI64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getBigInt64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__wbindgen_export7(ptr, len);
    return result;
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedBigInt64ArrayMemory0 = null;
function getBigInt64ArrayMemory0() {
    if (cachedBigInt64ArrayMemory0 === null || cachedBigInt64ArrayMemory0.byteLength === 0) {
        cachedBigInt64ArrayMemory0 = new BigInt64Array(wasm.memory.buffer);
    }
    return cachedBigInt64ArrayMemory0;
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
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
        wasm.__wbindgen_export4(idx);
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

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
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
    wasm.__wbindgen_export6(idx);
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
    cachedBigInt64ArrayMemory0 = null;
    cachedDataViewMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedInt32ArrayMemory0 = null;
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
        module_or_path = new URL('casual_slide_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
