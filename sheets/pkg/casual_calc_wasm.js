/* @ts-self-types="./casual_calc_wasm.d.ts" */

/**
 * The region (`jp`, `sc`, `tc`, `kr`) `text` in a cell styled `family` is
 * drawn in: the font's own when it is an East Asian font, else kana → `jp`,
 * hangul → `kr`, bopomofo → `tc`, else the default region. The same rule the
 * exporters use, so the screen and the PDF draw a Han character in the same
 * regional form.
 * @param {string} family
 * @param {string} text
 * @returns {string}
 */
export function cjk_region_for(family, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(family, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.cjk_region_for(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Record that everything up to `through` was ordered, the last of it at
 * `revision`.
 *
 * **Cumulative**: chunks before `through` are settled by it without being
 * named, which is what lets a lost acknowledgement heal on the next one rather
 * than stranding a chunk in flight forever.
 * @param {number} through
 * @param {number} revision
 */
export function collab_acknowledge(through, revision) {
    wasm.collab_acknowledge(through, revision);
}

/**
 * Whether this participant is in a session.
 * @returns {boolean}
 */
export function collab_active() {
    const ret = wasm.collab_active();
    return ret !== 0;
}

/**
 * Join a collaborative session as `client`, starting from `revision`.
 *
 * The revision comes from the server's `Welcome`, alongside the snapshot the
 * document was loaded from: everyone in a session must start from the same
 * one, and a client that guessed would rebase against a history it never saw.
 * @param {number} client
 * @param {number} revision
 */
export function collab_begin(client, revision) {
    wasm.collab_begin(client, revision);
}

/**
 * Leave the session. Local edits stop being tracked for submission.
 */
export function collab_end() {
    wasm.collab_end();
}

/**
 * Take the next chunk of local edits to send, as a JSON `ClientMessage`.
 *
 * Empty string when there is nothing to send **or** a chunk is already in
 * flight — one at a time, by design, because a client with two outstanding
 * chunks cannot say which the server's acknowledgement was for.
 *
 * A whole `ClientMessage`, not the bare `Submission` inside it. The host
 * carries this string to a socket and no further, so the tag that tells the
 * server which message it is has to be put on here — a host that had to wrap
 * it would be reimplementing the protocol in whatever language it is written
 * in, and the first version of this returned the bare submission and produced
 * a chunk the server could not parse at all.
 * @returns {string}
 */
export function collab_flush() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.collab_flush(retptr);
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
 * Where this participant is looking, and what they are typing, as a JSON
 * `ClientMessage`.
 *
 * A whole message rather than a shape for the host to assemble, for the same
 * reason [`collab_flush`] returns one: the host carries the string to a socket
 * and no further, and a host that had to build the message would be
 * reimplementing the protocol in whatever language it happens to be written
 * in. That is not a hypothetical — the first version of `collab_flush` handed
 * out a bare `Submission` and the server could not parse a single edit any
 * browser ever made.
 *
 * `draft_text` is what is in the cell editor *right now*, or `None` when
 * nothing is being edited — which is how an abandoned edit is cleared
 * everywhere, since each participant owns one presence entry that is
 * overwritten whole. `draft_row`/`draft_col` name the cell the edit belongs
 * to, which is not always the selection: a formula being written wanders off
 * to pick references.
 *
 * The text is bounded here rather than left to the caller, because "the caller
 * remembers to truncate" is a rule with one keystroke between it and a
 * megabyte on the wire.
 *
 * **This does not touch the document.** No operation is recorded, nothing
 * enters the undo history, and nothing becomes outstanding work — a draft is
 * presence (ADR-011), and the whole point is that losing it costs nothing.
 * @param {number} sheet
 * @param {Uint32Array | number[]} selection
 * @param {number} draft_row
 * @param {number} draft_col
 * @param {string | null} [draft_text]
 * @returns {string}
 */
export function collab_presence(sheet, selection, draft_row, draft_col, draft_text) {
    let deferred6_0;
    let deferred6_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        const val4 = +draft_row;
        const val5 = +draft_col;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(selection, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(draft_text) ? 0 : passStringToWasm0(draft_text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.collab_presence(retptr, val3, ptr0, len0, val4, val5, ptr1, len1);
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
 * Apply an operation from another participant, arriving at `revision`.
 *
 * `wire` is one `WireOperation` as JSON. It is localised into this workbook's
 * own tables before anything is compared — an interned id is replica-local, so
 * another participant's style 7 is not this one's (COL-12) — and then rebased
 * against every local edit still outstanding, in both directions.
 *
 * # Errors
 *
 * If the JSON is not a `WireOperation`, if there is no session, or if the
 * transform refuses the pair.
 * @param {string} wire
 * @param {number} revision
 * @returns {string}
 */
export function collab_receive(wire, revision) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +revision;
        const ptr0 = passStringToWasm0(wire, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.collab_receive(retptr, ptr0, len0, val2);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr3 = r0;
        var len3 = r1;
        if (r3) {
            ptr3 = 0; len3 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred4_0 = ptr3;
        deferred4_1 = len3;
        return getStringFromWasm0(ptr3, len3);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred4_0, deferred4_1, 1);
    }
}

/**
 * Everything still outstanding, to send again after a reconnect.
 *
 * A JSON **array** of messages, oldest first, and the order is not cosmetic:
 * each chunk was written on top of the one before it and only the first names
 * a revision, so delivering them out of order asks the server to resolve a
 * chain whose start it has not seen.
 *
 * A resend reuses each chunk's original sequence number, so a server that
 * already applied one answers `Duplicate` rather than applying it twice. That
 * is what makes reconnecting safe rather than merely likely to work.
 *
 * An array rather than one chunk since ADR-016, which allows several in
 * flight: a client that reconnects mid-flight may have any number of them.
 * @returns {string}
 */
export function collab_resend() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.collab_resend(retptr);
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
 * Continue an existing session after a reconnect, keeping unsent work.
 *
 * The counterpart to [`collab_begin`], and using the wrong one is the bug this
 * exists to prevent: `collab_begin` starts a participant with nothing
 * outstanding, so calling it on a reconnect silently discards the edits made
 * just before the socket dropped — the ones most likely to be unacknowledged,
 * and the ones a user most recently watched themselves type.
 *
 * The document must **not** be reloaded around this. A resuming client's
 * workbook is continuous; the server sends only what was missed, precisely so
 * the local unsent operations still mean something against it.
 *
 * Returns `false` when there was no session to continue, in which case the
 * caller must join afresh.
 *
 * See [ADR-015](../../../docs/61-COLLABORATION-RESUME.md).
 * @param {number} client
 * @param {number} revision
 * @returns {boolean}
 */
export function collab_resume(client, revision) {
    const ret = wasm.collab_resume(client, revision);
    return ret !== 0;
}

/**
 * The revision this participant believes the document is at.
 * @returns {number}
 */
export function collab_revision() {
    const ret = wasm.collab_revision();
    return ret;
}

/**
 * Whether anything is written and not yet acknowledged.
 *
 * What a host shows as "saving", and what tells a user whether closing the tab
 * now would lose something.
 *
 * **Both** places have to be asked. Work made by the editor lands in the
 * session's applied log first and only moves into the collaborative session at
 * the next flush — so between an edit and that flush, which is where a
 * disconnected client spends all of its time, the collaborative session knows
 * nothing about it. Asking only that one reports "nothing unsaved" to somebody
 * who has been typing for a minute into a dropped connection.
 * @returns {boolean}
 */
export function collab_unacknowledged() {
    const ret = wasm.collab_unacknowledged();
    return ret !== 0;
}

/**
 * Default column width in device pixels at 96 dpi (for the canvas grid).
 * @returns {number}
 */
export function default_col_px() {
    const ret = wasm.default_col_px();
    return ret >>> 0;
}

/**
 * Default row height in device pixels at 96 dpi.
 * @returns {number}
 */
export function default_row_px() {
    const ret = wasm.default_row_px();
    return ret >>> 0;
}

/**
 * A short summary of an opened `.xlsx`.
 *
 * Stoppable: see [`render_xlsx`].
 *
 * # Errors
 *
 * If the bytes are not an admissible package, or the import was stopped.
 * @param {Uint8Array | number[]} bytes
 * @returns {string}
 */
export function describe_xlsx(bytes) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.describe_xlsx(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr2 = r0;
        var len2 = r1;
        if (r3) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Evaluate a single self-contained formula (e.g. `=1+2*3`, `=SUM(1,2,3)`).
 * @param {string} input
 * @returns {string}
 */
export function eval_formula(input) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(input, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.eval_formula(retptr, ptr0, len0);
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
 * The CSS font stack for a requested family (the deterministic bundled
 * substitute first, then the requested name, then the generic), from the shared
 * substitution table. The editor caches this per unique font name to build the
 * canvas font so families render as their metric-compatible bundled faces.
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
 * The CSS font stack for `name` when the cell's text belongs to `region`
 * (`jp`, `sc`, `tc`, `kr`): the Latin substitute, the requested name, then
 * the four CJK faces with `region` first. An unknown region code uses the
 * default region.
 * @param {string} name
 * @param {string} region
 * @returns {string}
 */
export function font_css_stack_for(name, region) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(region, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.font_css_stack_for(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * The font families to offer in a host's font picker, as JSON
 * `[{n,f,k}, …]` — name, the bundled family it renders as, and the fidelity
 * of that match (`"exact"` / `"metric"` / `"generic"`). Sourced from the
 * shared substitution table so the picker can never offer a family this build
 * cannot render faithfully; the editor still accepts any typed name.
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
 * The MIME type a file with this extension should be served as, or `""` when
 * this build does not know the extension.
 *
 * The counterpart of [`format_for_extension`] for a host that is *writing*:
 * `.tsv` is `text/tab-separated-values`, not `text/csv`. A page keeping its
 * own answer to this gets one of the three delimited types right.
 * @param {string} ext
 * @returns {string}
 */
export function format_content_type(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.format_content_type(retptr, ptr0, len0);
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
 * The canonical extension `ext` names, or `""` when this build cannot open it.
 *
 * `.tab` answers `tsv`, `.XLSX` answers `xlsx`. A host asks this instead of
 * keeping its own table of which extension is which format — the second table
 * is the defect, not the answer.
 * @param {string} ext
 * @returns {string}
 */
export function format_for_extension(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.format_for_extension(retptr, ptr0, len0);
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
 * Whether `ext` names a **text** format, whose bytes carry no encoding
 * declaration and so must be decoded to UTF-8 before the engine reads them.
 *
 * A package says its own encoding and must be handed over byte for byte;
 * delimited text does not, and a UTF-16 export read as UTF-8 is not slightly
 * wrong but unreadable.
 * @param {string} ext
 * @returns {boolean}
 */
export function format_is_text(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.format_is_text(ptr0, len0);
    return ret !== 0;
}

/**
 * Format `value` with `code`, for a live preview while a format is being
 * typed. Pure — it touches no session — so the dialog can call it per keystroke
 * and show the engine's real answer rather than an approximation of it.
 * @param {number} value
 * @param {string} code
 * @returns {string}
 */
export function format_preview(value, code) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +value;
        const ptr0 = passStringToWasm0(code, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.format_preview(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Likewise for a text value, so a preview shows what the `@` section does.
 * @param {string} text
 * @param {string} code
 * @returns {string}
 */
export function format_preview_text(text, code) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(code, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.format_preview_text(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * The cell references inside formula text, as JSON
 * `[{s,e,r0,c0,r1,c1,sh?}, …]` — the character span of each reference plus the
 * block it covers, in the order they appear. Drives the editor's range finder
 * (colored outlines on the grid while a formula is being edited).
 *
 * Shared with the parser rather than re-derived in the host: whether a name is
 * a reference or a function call, and what counts as inside a string literal,
 * must be the engine's answer.
 * @param {string} text
 * @returns {string}
 */
export function formula_ref_spans(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.formula_ref_spans(retptr, ptr0, len0);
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
 * The catalog of supported worksheet functions as JSON `[{n,sig}, …]`, sorted
 * by name — drives the editor's formula autocomplete. Kept in step with the
 * dispatch table in `casual-calc-eval::functions`.
 * @returns {string}
 */
export function function_catalog() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.function_catalog(retptr);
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
 * A General number shortened to at most `max_chars` characters — fewer
 * decimals, or scientific — as Excel does when the column is too narrow
 * (`XL-UX-152`). Empty when nothing fits, and the host shows `#####`. Pure, so
 * the painter can ask for successively shorter budgets until it fits.
 * @param {number} value
 * @param {number} max_chars
 * @returns {string}
 */
export function general_fit(value, max_chars) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.general_fit(retptr, value, max_chars);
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
 * Which scripts in `text` no available face can draw, as JSON:
 * `[{"script":"Thai","sample":"ไ"}]`, empty for the ordinary document.
 *
 * The counterpart to [`register_font`]. Registering is how a host fixes the
 * gap; this is how it finds out there is one, before a user sees a picture of
 * boxes and files a rendering bug.
 *
 * Answers for whatever is registered at the moment of the call, so ask after
 * registering. Only the headless PNG path needs it — the editor draws through
 * the browser, which brings its own faces.
 * @param {string} text
 * @returns {string}
 */
export function missing_font_scripts(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.missing_font_scripts(retptr, ptr0, len0);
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
 * The extensions this build can open, as a JSON array of `".ext"` strings.
 *
 * What a file picker's `accept` list should be. `SessionFormat` cannot
 * enumerate itself, so this **asks it about candidates** rather than
 * answering from a list of its own: every name below is a format some
 * spreadsheet engine writes, and which of them survive is the SDK's answer.
 * That is the difference that matters — a candidate the SDK does not know is
 * simply absent, and one it learns appears here the day it does.
 * @returns {string}
 */
export function openable_extensions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.openable_extensions(retptr);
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
 * The protocol version this engine speaks.
 *
 * Checked by the server on the first message, so a mismatched pair stops at
 * once rather than proceeding until a missing field produces something more
 * confusing. Exposed because the *client* has to state it, and hard-coding the
 * number in JavaScript is how the two drift.
 * @returns {number}
 */
export function protocol_version() {
    const ret = wasm.protocol_version();
    return ret >>> 0;
}

/**
 * Supply a font for rendering, ahead of the bundled ones.
 *
 * The bundled faces cover Latin, and the WebAssembly build carries one family
 * because they were 72% of the bundle and the editor draws its own text with
 * the browser's fonts. What they do not cover — Arabic, Devanagari, Thai, CJK —
 * is supplied here instead of embedded, for two reasons: megabytes in every
 * tab for scripts most deployments never see, and because which languages are
 * worth carrying is not this project's judgement to make on anybody's behalf.
 *
 * A host fetches the face it needs and hands over the bytes. It knows which
 * scripts its documents are in and already serves static assets.
 *
 * Returns `false` if the bytes are not a readable face — a caller that fetched
 * a 404 page should be told, rather than finding out from a thumbnail full of
 * boxes.
 * @param {Uint8Array | number[]} bytes
 * @returns {boolean}
 */
export function register_font(bytes) {
    const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.register_font(ptr0, len0);
    return ret !== 0;
}

/**
 * Register one CJK font slice, as fetched: `variant` is its directory
 * (`jp-sans-400`), `bytes` the WOFF2 file. Returns how many characters it
 * maps.
 *
 * # Errors
 *
 * An unknown variant, bytes that are not a readable face (a 404 page, a
 * truncated download), or a registry past its size cap — each refused rather
 * than stored.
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
 * How many fonts have been supplied at runtime.
 * @returns {number}
 */
export function registered_font_count() {
    const ret = wasm.registered_font_count();
    return ret >>> 0;
}

/**
 * Open an `.xlsx` and render a viewport of the first sheet to PNG bytes.
 *
 * Stoppable, like every other admission on this thread
 * ([`session_set_time_budget_ms`]): the landing page hands this a file its
 * visitor picked, so "enormous but admissible" is exactly as reachable here as
 * it is in the editor.
 *
 * # Errors
 *
 * If the bytes are not an admissible package, if the render fails, or if the
 * import was stopped.
 * @param {Uint8Array | number[]} bytes
 * @param {number} width_px
 * @param {number} height_px
 * @param {number} dpi
 * @returns {Uint8Array}
 */
export function render_xlsx(bytes, width_px, height_px, dpi) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +width_px;
        const val3 = +height_px;
        const val4 = +dpi;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.render_xlsx(retptr, ptr0, len0, val2, val3, val4);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v5 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v5;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The sheet the file was left open on — OOXML's `tabSelected` — or 0.
 *
 * A workbook remembers which tab its author was looking at, and opening every
 * file on the first sheet ignores that: a summary sheet at the end is the
 * whole point of putting it there. A hidden sheet is skipped, because a tab
 * that cannot be shown cannot be the one to open on.
 * @returns {number}
 */
export function session_active_sheet() {
    const ret = wasm.session_active_sheet();
    return ret >>> 0;
}

/**
 * Add a highlight-cells conditional-format rule over a range. `kind` is one of
 * `gt`/`lt`/`eq`/`between`/`contains`/`formula`; `a`/`b` are numeric operands
 * (b only for `between`), `text` the substring for `contains` or the formula
 * body for `formula`, `fill` the `RRGGBB` color.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @param {number} a
 * @param {number} b
 * @param {string} text
 * @param {string} fill
 */
export function session_add_cf(sheet, r02, c0, r12, c1, kind, a, b, text, fill) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        const val5 = +r02;
        const val6 = +c0;
        const val7 = +r12;
        const val8 = +c1;
        const val9 = +a;
        const val10 = +b;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(fill, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_add_cf(retptr, val4, val5, val6, val7, val8, ptr0, len0, val9, val10, ptr1, len1, ptr2, len2);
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
 * [`session_add_cf`] with a font colour as well as a fill. Excel's quick-rule
 * presets are mostly a pair — "Light Red Fill with Dark Red Text" is fill
 * `FFC7CE` and text `9C0006` — and the model, the renderer and the writer all
 * carry `font_color` already; only this door to it was missing. An empty or
 * malformed `font_color` leaves the text alone.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @param {number} a
 * @param {number} b
 * @param {string} text
 * @param {string} fill
 * @param {string} font_color
 */
export function session_add_cf_styled(sheet, r02, c0, r12, c1, kind, a, b, text, fill, font_color) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val5 = +sheet;
        const val6 = +r02;
        const val7 = +c0;
        const val8 = +r12;
        const val9 = +c1;
        const val10 = +a;
        const val11 = +b;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(fill, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(font_color, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_add_cf_styled(retptr, val5, val6, val7, val8, val9, ptr0, len0, val10, val11, ptr1, len1, ptr2, len2, ptr3, len3);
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
 * Append a new blank sheet, returning its index.
 * @returns {number}
 */
export function session_add_sheet() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_add_sheet(retptr);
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
 * Increase (`delta > 0`) or decrease (`delta < 0`) the number of decimal places
 * across a cell range (atomic undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} delta
 */
export function session_adjust_decimals(sheet, r02, c0, r12, c1, delta) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_adjust_decimals(retptr, sheet, r02, c0, r12, c1, delta);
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
 * Step the indent of a range by `delta` levels, clamped to Excel's 0–250.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} delta
 */
export function session_adjust_indent(sheet, r02, c0, r12, c1, delta) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_adjust_indent(retptr, sheet, r02, c0, r12, c1, delta);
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
 * [`session_set_clock`] for a session whose values were **already computed
 * under this clock by the editor's file worker** (`PERF-16`): the same
 * state, without repeating the full recalculation on the page's thread.
 * The worker calls `session_set_clock(now, seed)` on what it opened, sends
 * the result, and the page adopts the same two numbers.
 * @param {number} now_serial
 * @param {number} seed
 */
export function session_adopt_clock(now_serial, seed) {
    wasm.session_adopt_clock(now_serial, seed);
}

/**
 * Apply the named cell style `name` across a range (one undo step).
 *
 * The style's formatting is written onto each cell *and* the association is
 * recorded, so the cells still say which style they belong to after a save. An
 * unknown name is a no-op rather than an error — the gallery is the only caller
 * and it only offers names this returns.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} name
 */
export function session_apply_cell_style(sheet, r02, c0, r12, c1, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_apply_cell_style(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Every cell that could make its row taller than the engine's height — wrapped
 * text, rotated text, or a font larger than the default — as JSON
 * `{"truncated":0|1,"cells":[{r,c,t,w,rot,fs,b,i,fn}]}`.
 *
 * Row height for these can only be settled by measuring text, which is the
 * host's job. But if the host measures only the rows it can see, every offset
 * past the first grown row is wrong — scroll anchoring, the scrollbar extent
 * and scroll-into-view all read engine offsets that know nothing about the
 * growth. So this reports the candidates across the *whole* sheet, letting the
 * host build a complete picture once instead of a partial one per frame.
 *
 * Rows the workbook sized itself are excluded: an explicit height wins over
 * auto-fit, exactly as in Excel, so those rows cannot grow.
 * @param {number} sheet
 * @returns {string}
 */
export function session_autofit_candidates(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_autofit_candidates(retptr, sheet);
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
 * The contiguous block of populated cells around `(row, col)`, as JSON
 * `{r0,c0,r1,c1}`, or `null` when the cell is empty.
 *
 * What Ctrl+T uses when the selection is a single cell: asking someone to
 * select the whole table first is work the app can do, and doing it here means
 * the same rule applies wherever a block is needed.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_block_bounds(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_block_bounds(retptr, sheet, row, col);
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
 * The calculation mode in force: `"auto"` or `"manual"`.
 *
 * Resolved from the file's own `<calcPr calcMode>` on open, so a workbook
 * saved with calculation turned off opens that way.
 * @returns {string}
 */
export function session_calculation_mode() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_calculation_mode(retptr);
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
 * Whether an undone edit can be redone.
 * @returns {boolean}
 */
export function session_can_redo() {
    const ret = wasm.session_can_redo();
    return ret !== 0;
}

/**
 * Whether an edit can be undone.
 * @returns {boolean}
 */
export function session_can_undo() {
    const ret = wasm.session_can_undo();
    return ret !== 0;
}

/**
 * Capture the document as it stands now.
 *
 * `at_ms` is the host's clock. `name` is `Named`'s only reason to exist, and
 * an empty one is treated as absent rather than stored as `""` — a version
 * called "" reads as unnamed everywhere it is shown and cannot be told from
 * one.
 *
 * Returns `{ id, stored, evicted }`. **`stored: false` is not a failure**: the
 * store resolves a capture of an unchanged document to the version that
 * already holds that state, so an autosave cadence running against an idle
 * document writes nothing and says so.
 *
 * # Errors
 *
 * If there is no session, the kind is unknown, or the store refuses the
 * capture.
 * @param {string} kind
 * @param {string | null | undefined} name
 * @param {number} at_ms
 * @returns {string}
 */
export function session_capture_version(kind, name, at_ms) {
    let deferred5_0;
    let deferred5_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +at_ms;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(name) ? 0 : passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_capture_version(retptr, ptr0, len0, ptr1, len1, val3);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr4 = r0;
        var len4 = r1;
        if (r3) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred5_0, deferred5_1, 1);
    }
}

/**
 * The same, recording the collaboration revision the snapshot sits at.
 *
 * A collaborative host knows the revision and a local one does not. Recording
 * it is what makes a version answerable to "was this before or after the
 * change we are looking at", and it is the one fact the op log cannot supply
 * later, because the log will be gone (`SAVE-09`).
 *
 * # Errors
 *
 * As [`session_capture_version`].
 * @param {string} kind
 * @param {string | null | undefined} name
 * @param {number} at_ms
 * @param {number} revision
 * @returns {string}
 */
export function session_capture_version_at(kind, name, at_ms, revision) {
    let deferred6_0;
    let deferred6_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +at_ms;
        const val4 = +revision;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(name) ? 0 : passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_capture_version_at(retptr, ptr0, len0, ptr1, len1, val3, val4);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr5 = r0;
        var len5 = r1;
        if (r3) {
            ptr5 = 0; len5 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred6_0 = ptr5;
        deferred6_1 = len5;
        return getStringFromWasm0(ptr5, len5);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred6_0, deferred6_1, 1);
    }
}

/**
 * Who last changed a cell, or empty (`HIST-02`).
 *
 * Returns the display name. The host's opaque id is what the model *compares*
 * — two people called Alex are two authors — but it is not something to show
 * somebody, and a binding that returned it would invite a host to draw it.
 *
 * Empty in every local session, where there is one author and it is you, and
 * empty for every cell of a file just opened: attribution does not survive a
 * round-trip through `.xlsx`, because OOXML revision tracking is a different
 * and larger format. The editor says "since this file was opened" where it
 * shows the name, rather than letting an absence read as "nobody".
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_cell_author(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_author(retptr, sheet, row, col);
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
 * The active cell's formatting as JSON (drives the toolbar's active states):
 * `{ b, i, u, al, nf, fc, bg }` — flags present only when set.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_cell_format(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_format(retptr, sheet, row, col);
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
 * The editable input for a cell (formula text with `=`, or the raw value).
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_cell_input(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_input(retptr, sheet, row, col);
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
 * Whether every cell in a range is locked / formula-hidden, as JSON
 * `{locked, hidden}` — what the menu ticks.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_cell_protection(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_protection(retptr, sheet, row, col);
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
 * The cell styles to offer in a gallery, as JSON
 * `[{n,b,bold,fg,bg,sz}]` — name, builtin id, and enough formatting for the
 * host to preview each entry in its own look.
 *
 * The workbook's own styles come first; the stock gallery fills in the rest, so
 * a file that defines "Heading 1" shows *its* Heading 1.
 * @returns {string}
 */
export function session_cell_styles() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_styles(retptr);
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
 * What kind of value a cell holds: `"text"`, `"number"`, `"bool"`, `"error"`,
 * or `""` for an empty or missing cell. A formula cell answers for its result.
 *
 * The input text cannot say this. A date or a time edits as its typed form
 * (`1/5/2026`, `9:30`, see [`session_cell_input`]) and a boolean as `TRUE`, so
 * a host that guessed the type from that string would read all three as text.
 * AutoComplete and the column pick list (`XL-UX-017`) offer only text entries,
 * and offering a date there turned a typed `1` into the date it completed to.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_cell_value_kind(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cell_value_kind(retptr, sheet, row, col);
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
 * Visible cells in `[first_row..=last_row] × [first_col..=last_col]` as a JSON
 * array of `{ r, c, t, a }` (row, col, display text, align: "l"|"r").
 * @param {number} sheet
 * @param {number} first_row
 * @param {number} first_col
 * @param {number} last_row
 * @param {number} last_col
 * @returns {string}
 */
export function session_cells(sheet, first_row, first_col, last_row, last_col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cells(retptr, sheet, first_row, first_col, last_row, last_col);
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
 * The cells of several row bands crossed with several column bands, in one
 * call — what a window with frozen panes is (`PERF-23`).
 *
 * `rows` and `cols` are flat `[first, last, first, last, …]` pairs. A frozen
 * row and column make the window four rectangles — the corner, the frozen
 * row's scrolled part, the frozen column's scrolled part, and the body — and
 * asking for their bounding box instead fetched every cell scrolled past: at
 * row 20,000 a frame read 100k cells to draw a few hundred. Asked as one call
 * rather than four, so the per-call work (the rule order, the formula rules'
 * parse) is paid once.
 *
 * The answer has the same shape as [`session_cells`]: stored cells in row
 * order (bands are sorted and merged first, so overlapping or out-of-order
 * pairs cannot duplicate or reorder a cell), then the empty positions a
 * conditional format paints.
 * @param {number} sheet
 * @param {Uint32Array | number[]} rows
 * @param {Uint32Array | number[]} cols
 * @returns {string}
 */
export function session_cells_bands(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.session_cells_bands(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Every centre-across-selection run in rows `r0..=r1` that reaches columns
 * `c0..=c1`, as `[{"r":row,"c0":label,"c1":last}]`.
 *
 * A run is a label cell carrying `centerContinuous` followed by the empty
 * cells that also carry it; the label is centred over all of them. The host
 * asks for its window, and a run is usually wider than the part of it on
 * screen — so deciding the extent from the window's cells centred the label
 * over whatever happened to be visible, and lost it entirely once the label
 * cell scrolled out (`XL-UX-183`). Answered here from the row's own cells,
 * which is bounded by the populated cells of the visible rows, the same scan
 * [`session_spill_owners`] makes.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 * @param {number} c0
 * @param {number} c1
 * @returns {string}
 */
export function session_center_across_runs(sheet, r02, r12, c0, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_center_across_runs(retptr, sheet, r02, r12, c0, c1);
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
 * The sheet's conditional-format rules, in evaluation order, as JSON
 * `[{i,range,desc,fill,priority,stop}]` — for a Manage Rules list.
 *
 * `i` is the index in document order, which is what the mutators take; the
 * array itself is sorted the way the rules are actually evaluated, so the list
 * shows what wins.
 * @param {number} sheet
 * @returns {string}
 */
export function session_cf_rules(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_cf_rules(retptr, sheet);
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
 * How many times conditional-format range statistics have been computed in
 * this page (`PERF-24`). Diagnostics for a test: scrolling an unchanged sheet
 * must not move it, and any edit must.
 * @returns {number}
 */
export function session_cf_stats_computed() {
    const ret = wasm.session_cf_stats_computed();
    return ret;
}

/**
 * The topmost chart whose frame covers a cell, or `null`.
 *
 * Topmost rather than first: charts overlap, and the one drawn last is the one
 * a click lands on.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_chart_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_chart_at(retptr, sheet, row, col);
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
 * Every chart's *definition* on a sheet, as JSON.
 * @param {number} sheet
 * @returns {string}
 */
export function session_chart_defs(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_chart_defs(retptr, sheet);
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
 * Where each chart on a sheet is anchored, as JSON. **Anchors only.**
 *
 * `[{r0,c0,r1,c1,fx,fy,tx,ty}]` — the anchor cells and the EMU offsets into
 * them, which is the whole of what the host needs to turn a chart into a
 * rectangle. Nothing here is read from a cell, so the payload is a fixed size
 * per chart however much data the chart names.
 *
 * # Why this is not `session_charts` (`CHT-13`)
 *
 * It used to be, and it also carried `cats` and `series` with **every point
 * resolved**: `Sheet1!$B$2:$B$4` came back as numbers so the canvas would
 * never parse a formula. That was the right shape while the canvas drew its
 * own charts. It stopped being right at `RND-10`, which moved the picture into
 * [`session_chart_items`](crate::session_chart_items) — the canvas has drawn
 * from the engine's display list since, and the resolved values here have been
 * parsed and dropped on the floor by every frame.
 *
 * The cost was not small and it was not bounded by the data on the sheet.
 * Measured native, release:
 *
 * | sheet | old payload | now |
 * | --- | --- | --- |
 * | 10,000 rows x 6 series | 592,530 bytes, 4 ms | 61 bytes |
 * | **empty** sheet, 6 series naming whole columns | 2,162,988 bytes, 14 ms | 61 bytes |
 *
 * The second row is the one that matters: a series reference is a string out
 * of an untrusted `.xlsx`, so `$A$1:$A$1048576` costs
 * [`MAX_SERIES_POINTS`](casual_calc_layout::chart_data::MAX_SERIES_POINTS)
 * nulls per series per frame **on a sheet with nothing in it**.
 * [`SEC-024`'s bound](casual_calc_layout::chart_data::MAX_SERIES_POINTS)
 * stopped that being an out-of-memory kill; it did not stop it being two
 * megabytes a frame against a 16.7 ms budget.
 * @param {number} sheet
 * @returns {string}
 */
export function session_chart_frames(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_chart_frames(retptr, sheet);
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
 * One chart's paint items, for the frame the canvas has already computed.
 *
 * **The point of `RND-10`, made small enough to land.** The canvas painted
 * charts from its own JavaScript — `drawPie`, `drawBarChart`, `drawLineChart`,
 * `drawAxes`, `drawLegend` — while the PNG renderer painted the same charts
 * from `casual_calc_layout::chart::push_chart`. Two implementations of one
 * picture, so every fix had to be made twice and a divergence between them was
 * invisible until somebody compared a screen to an export.
 *
 * The frame comes *from* the caller rather than being derived here. A chart is
 * anchored in cells, and the canvas already resolves that to pixels every
 * frame — including the scroll offset, the frozen panes and the zoom. Deriving
 * it a second time in here would be a second thing to keep in step, which is
 * the exact fault this removes.
 * @param {number} sheet
 * @param {number} index
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @returns {string}
 */
export function session_chart_items(sheet, index, x, y, w, h) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_chart_items(retptr, sheet, index, x, y, w, h);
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
 * Drop every personal view.
 *
 * A first-class command because undo will not do it: a personal view is not a
 * document edit, so undo after applying one reverses the last change to the
 * *document* instead.
 */
export function session_clear_all_personal_views() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_all_personal_views(retptr);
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
 * Remove every conditional-format rule intersecting a range.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_clear_cf(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_cf(retptr, sheet, r02, c0, r12, c1);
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
 * Clear a column's explicit width, reverting it to the sheet default (undoable).
 * @param {number} sheet
 * @param {number} col
 */
export function session_clear_col_width(sheet, col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_col_width(retptr, sheet, col);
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
 * Clear the *contents* of a range (value + formula) while keeping each cell's
 * style — what the Delete key does in every spreadsheet. A cell with no style
 * is removed entirely; a styled cell is reset to an empty value so its fill,
 * borders and number format survive.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_clear_contents(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_contents(retptr, sheet, r02, c0, r12, c1);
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
 * Turn the autofilter off, releasing every row it hid.
 * @param {number} sheet
 */
export function session_clear_filter(sheet) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_filter(retptr, sheet);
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
 * Drop every column rule but keep the filter (and its buttons) in place.
 * @param {number} sheet
 */
export function session_clear_filter_rules(sheet) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_filter_rules(retptr, sheet);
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
 * Clear the *formats* of a range (fill, borders, number format, font) while
 * keeping each cell's value and formula — the complement of Clear Contents.
 * Cells that carry no style are left untouched, so the op is a no-op when the
 * range has nothing to strip.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_clear_formats(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_formats(retptr, sheet, r02, c0, r12, c1);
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
 * Make the current state the document's starting point, discarding the undo
 * history.
 *
 * For a host that has just populated a fresh session — the demo's seeded
 * sheet, or an embedder restoring a document from its own store. Those writes
 * are edits as far as the engine is concerned, and without this Ctrl+Z walks
 * backwards out of the document the user was handed, one cell at a time.
 */
export function session_clear_history() {
    wasm.session_clear_history();
}

/**
 * Drop this participant's view of one sheet.
 * @param {number} sheet
 */
export function session_clear_personal_view(sheet) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_personal_view(retptr, sheet);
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
 * Clear the sheet's print area, so the whole used region prints again.
 * @param {number} sheet
 */
export function session_clear_print_area(sheet) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_print_area(retptr, sheet);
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
 * Clear every cell in a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_clear_range(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_range(retptr, sheet, r02, c0, r12, c1);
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
 * Clear a row's explicit height, reverting it to the sheet default (undoable).
 * @param {number} sheet
 * @param {number} row
 */
export function session_clear_row_height(sheet, row) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_row_height(retptr, sheet, row);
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
 * Let long jobs run to completion again.
 */
export function session_clear_time_budget() {
    wasm.session_clear_time_budget();
}

/**
 * Remove any validation intersecting a range.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_clear_validation(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clear_validation(retptr, sheet, r02, c0, r12, c1);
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
 * Whether the internal clipboard currently holds a snapshot.
 * Forget what is on the clipboard.
 *
 * Esc after a cut has to reach the engine, not merely stop the marching ants.
 * Cancelling the animation alone left the pending cut armed, so Esc, a click
 * elsewhere, and Ctrl+V still **moved** the data and emptied the source the
 * user believed they had spared — the visible signal said cancelled and the
 * state said otherwise.
 */
export function session_clip_clear() {
    wasm.session_clip_clear();
}

/**
 * Snapshot a range onto the internal clipboard (value + style + formula AST).
 * `cut` marks the source to be cleared on the next paste. The OS clipboard TSV
 * is produced separately by [`session_copy_tsv`]. Which rows and columns go is
 * `copied_axes`'s answer (rows a filter hides are left out, rows and
 * columns hidden by hand are not — XL-UX-176).
 * @param {number} sheet
 * @param {number} r0
 * @param {number} c0
 * @param {number} r1
 * @param {number} c1
 * @param {boolean} cut
 */
export function session_clip_copy(sheet, r0, c0, r1, c1, cut) {
    wasm.session_clip_copy(sheet, r0, c0, r1, c1, cut);
}

/**
 * Snapshot exactly `rows × cols` — a multi-area selection whose areas form
 * one grid, as Go To Special ▸ Visible cells only leaves. Copy only: Excel
 * refuses to cut a multiple selection, and so does the host.
 * @param {number} sheet
 * @param {Uint32Array | number[]} rows
 * @param {Uint32Array | number[]} cols
 */
export function session_clip_copy_grid(sheet, rows, cols) {
    const val3 = +sheet;
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_export);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_export);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
        if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
        throw e;
    }
    wasm.session_clip_copy_grid(val3, ptr0, len0, ptr1, len1);
}

/**
 * @returns {boolean}
 */
export function session_clip_has() {
    const ret = wasm.session_clip_has();
    return ret !== 0;
}

/**
 * Paste the internal clipboard with its top-left at `(row, col)`: formulas are
 * reference-shifted by the paste delta (absolute `$` anchors held), styles are
 * reproduced, and — for a cut — the source cells are cleared in the same undo
 * step. The clipboard is consumed on a cut, retained on a copy.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 */
export function session_clip_paste(sheet, row, col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_clip_paste(retptr, sheet, row, col);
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
 * Paste-special: `mode` selects what is reproduced —
 * `"all"` (value + formula + style, and honors a cut),
 * `"values"` (the cached value only, keeping the target's formatting),
 * `"formats"` (the source style only, keeping the target's value),
 * `"formulas"` (value + formula, reference-shifted, keeping the target's
 * formatting), `"transpose"` (a full paste with rows and columns swapped), or
 * `"widths"` (the source columns' widths and nothing else — `UX-CLIP-02`).
 * A cut only takes effect for `"all"` (Excel disables cut with paste-special).
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} mode
 */
export function session_clip_paste_mode(sheet, row, col, mode) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_clip_paste_mode(retptr, val2, val3, val4, ptr0, len0);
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
 * The column containing absolute pixel position `px` (clamped at 0).
 * @param {number} sheet
 * @param {number} px
 * @returns {number}
 */
export function session_col_at_px(sheet, px) {
    const ret = wasm.session_col_at_px(sheet, px);
    return ret >>> 0;
}

/**
 * Whether a column carries its own width rather than the sheet default.
 *
 * The model does not keep OOXML's `customWidth` apart from an autofit width,
 * so an explicit width is treated as one the user chose: the editor's
 * widen-on-entry (`XL-UX-036`) leaves such a column alone.
 * @param {number} sheet
 * @param {number} col
 * @returns {boolean}
 */
export function session_col_has_width(sheet, col) {
    const ret = wasm.session_col_has_width(sheet, col);
    return ret !== 0;
}

/**
 * Absolute pixel offset (96 dpi) of a column's left edge from column 0.
 *
 * The twips-to-pixels conversion is done in `i64` and only then narrowed.
 * Done in `i32` it overflows: an axis offset is twips, and `twips * 96` passes
 * `i32::MAX` at 1,491,308 px — and because `overflow-checks` is on in the
 * release profile, that is not a wrong number, it is a **panic in the shipped
 * build**. A panicking `wasm_bindgen` export traps the module, so the whole
 * editor stops and the document goes with it.
 *
 * Columns cannot reach it at the default width, but they can be widened, and
 * a bound that holds only for the default is not a bound. See
 * [`session_row_offset_px`], where rows reach it at row 74,566.
 * @param {number} sheet
 * @param {number} col
 * @returns {number}
 */
export function session_col_offset_px(sheet, col) {
    const ret = wasm.session_col_offset_px(sheet, col);
    return ret;
}

/**
 * Column widths in device pixels (96 dpi) for `count` columns starting at
 * `first`, as a JSON array. Lets the editor draw real `.xlsx` column widths.
 * @param {number} sheet
 * @param {number} first
 * @param {number} count
 * @returns {string}
 */
export function session_col_px(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_col_px(retptr, sheet, first, count);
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
 * A column's width in device-independent pixels, explicit or default.
 * @param {number} sheet
 * @param {number} col
 * @returns {number}
 */
export function session_col_width(sheet, col) {
    const ret = wasm.session_col_width(sheet, col);
    return ret;
}

/**
 * A column's width as Excel's Column Width dialog states it: characters of the
 * default font's maximum digit width, to two decimals (`XL-UX-035`). The
 * default 64 px column reads 8.43.
 *
 * Through `casual_calc_model::units`, the reader's and writer's own
 * conversion, so the dialog and a saved `.xlsx` cannot disagree about a width.
 * @param {number} sheet
 * @param {number} col
 * @returns {number}
 */
export function session_col_width_chars(sheet, col) {
    const ret = wasm.session_col_width_chars(sheet, col);
    return ret;
}

/**
 * Summarise a column (or any range) the way Google Sheets' *Column stats* does:
 * how many rows, how many blanks, how many distinct values, the numeric
 * aggregate (sum/avg/median/min/max/deviation), the most frequent values, and
 * the mix of *kinds* — which is how the one text cell wrecking a SUM becomes
 * visible.
 *
 * Returns JSON:
 *
 * ```json
 * {
 *   "rows": 5, "cols": 1, "cells": 5, "count": 3, "empty": 2,
 *   "unique": 3, "uniqueExact": true, "truncated": false,
 *   "types": { "number": 2, "date": 0, "text": 1, "numberAsText": 1,
 *              "boolean": 0, "error": 0, "formula": 0 },
 *   "errors": { "#DIV/0!": 1 },
 *   "numeric": { "count": 2, "sum": 30.0, "avg": 15.0, "median": 15.0,
 *                "min": 10.0, "max": 20.0, "stdev": 7.07, "stdevp": 5.0 },
 *   "frequency": [ { "value": "007", "type": "text", "count": 1 } ],
 *   "frequencyOther": { "values": 0, "count": 0 }
 * }
 * ```
 *
 * `count` is non-empty cells and `empty` is the rest of the rectangle;
 * `types` partitions `count` (`formula` cuts across it, and `numberAsText` is
 * the subset of `text` that parses as a number). `numeric.count` is
 * `types.number + types.date` — a date is a number wearing a format, which is
 * how `session_range_stats` counts it for the status bar, and the panel must
 * not contradict the bar. Every `numeric` field is `null` when there is
 * nothing to report — including when one non-finite value poisons the
 * aggregate, since JSON has no other way to say so.
 *
 * `truncated` and `uniqueExact` say when a bound was hit rather than letting a
 * partial answer pass as a whole one: with `truncated` set, every count
 * describes the prefix that was scanned, and `empty` (which is arithmetic over
 * the rectangle) is then a ceiling rather than a fact.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_column_stats(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_column_stats(retptr, sheet, r02, c0, r12, c1);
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
 * A cell's comment text, or `""` if it has none.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_comment_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_comment_at(retptr, sheet, row, col);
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
 * A cell's whole thread as JSON, or `null` if it has none:
 * `{"text","author","created","resolved",replies:[{"text","author","created"}]}`.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_comment_thread(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_comment_thread(retptr, sheet, row, col);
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
 * The commented cells within a range as JSON `[{r,c}, …]` — the editor draws a
 * note indicator on each.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_comments(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_comments(retptr, sheet, r02, c0, r12, c1);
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
 * Turn numbers stored as text into numbers (`DATA-NT-01`).
 *
 * The counterpart to the `nt` flag `session_cells` emits. The engine is right
 * to keep `"10"` as text — coercing on the way in would silently change
 * somebody's data, and `="10"<"9"` being `TRUE` is the correct answer for a
 * string. What was missing is a way to say "these are meant to be numbers",
 * which is what Excel's *Convert to Number* does.
 *
 * Only literal strings that parse as finite numbers are touched. A formula is
 * left alone — its result is the author's choice — and so is anything that
 * does not parse, so running this over a mixed column converts the numbers and
 * leaves the labels.
 *
 * Returns how many cells changed, so the host can say so rather than leaving
 * the user to look.
 *
 * # Errors
 *
 * If there is no session, or the edit is refused (a protected sheet).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {number}
 */
export function session_convert_text_to_numbers(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_convert_text_to_numbers(retptr, sheet, r02, c0, r12, c1);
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
 * Copy a range as an HTML `<table>` so external apps (Excel, Sheets, mail,
 * docs) receive formatted cells. Paired with the plain-text TSV payload on the
 * OS clipboard; the in-app rich paste still uses the internal clipboard.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_copy_html(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_copy_html(retptr, sheet, r02, c0, r12, c1);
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
 * [`session_copy_html`] over exactly the rows and columns given; see
 * [`session_copy_tsv_grid`].
 * @param {number} sheet
 * @param {Uint32Array | number[]} rows
 * @param {Uint32Array | number[]} cols
 * @returns {string}
 */
export function session_copy_html_grid(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.session_copy_html_grid(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Copy one cell's whole style onto a range, leaving values and formulas alone
 * — the format painter. Copying the *resolved* style rather than replaying
 * individual toolbar ops is what makes it faithful: number format, font, fill,
 * borders, alignment and wrap all travel together.
 * @param {number} sheet
 * @param {number} src_row
 * @param {number} src_col
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_copy_style(sheet, src_row, src_col, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_copy_style(retptr, sheet, src_row, src_col, r02, c0, r12, c1);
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
 * Copy a range as tab-separated text (for the clipboard).
 *
 * Which rows and columns go is `copied_axes`'s answer: everything in the
 * range except rows a filter has filtered out — a row or column hidden by
 * hand is copied, as in Excel (XL-UX-176).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_copy_tsv(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_copy_tsv(retptr, sheet, r02, c0, r12, c1);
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
 * [`session_copy_tsv`] over exactly the rows and columns given — the copy of
 * a multi-area selection whose areas form one grid, such as Go To Special ▸
 * Visible cells only leaves. Nothing is skipped: the caller chose the cells.
 * @param {number} sheet
 * @param {Uint32Array | number[]} rows
 * @param {Uint32Array | number[]} cols
 * @returns {string}
 */
export function session_copy_tsv_grid(sheet, rows, cols) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(rows, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(cols, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.session_copy_tsv_grid(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Create a chart over a data range — Excel's Insert ▸ Chart.
 *
 * The range is read the way Excel reads it: the first column is the category
 * labels when it holds text, and each remaining column is a series named by
 * its header. Guessing this is the difference between one click and a dialog
 * asking four questions the data already answers.
 *
 * Returns the new chart's index.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @returns {number}
 */
export function session_create_chart(sheet, r02, c0, r12, c1, kind) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_create_chart(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Create a pivot over `source`, anchored at `(row, col)` on `dest`.
 *
 * Nothing is on any axis yet, so nothing is written: an empty pivot is a
 * placeholder for the panel to fill in, and writing a report before the user
 * has chosen a measure would put a block of nothing on their sheet.
 * Returns the new pivot's index.
 * @param {number} source_sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} dest
 * @param {number} row
 * @param {number} col
 * @param {string} name
 * @returns {number}
 */
export function session_create_pivot(source_sheet, r02, c0, r12, c1, dest, row, col, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +source_sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +dest;
        const val8 = +row;
        const val9 = +col;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_create_pivot(retptr, val2, val3, val4, val5, val6, val7, val8, val9, ptr0, len0);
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
 * Create a table over a range — Excel's Ctrl+T.
 *
 * The header row's cells become the column names, because a structured
 * reference resolves by name: `Sales[Amount]` finds its column through the
 * header text, so a table whose columns disagree with their headers has
 * formulas pointing at nothing. Empty or duplicate headers are filled in, for
 * the same reason.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} name
 * @param {boolean} has_headers
 * @returns {string}
 */
export function session_create_table(sheet, r02, c0, r12, c1, name, has_headers) {
    let deferred9_0;
    let deferred9_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +has_headers;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_create_table(retptr, val2, val3, val4, val5, val6, ptr0, len0, val7);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr8 = r0;
        var len8 = r1;
        if (r3) {
            ptr8 = 0; len8 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred9_0 = ptr8;
        deferred9_1 = len8;
        return getStringFromWasm0(ptr8, len8);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred9_0, deferred9_1, 1);
    }
}

/**
 * Take the calls recalculation wanted: `[{ticket, name, address, args,
 * argAddresses}]`. Each is handed out once; answer it with
 * [`session_set_custom_results`].
 * @returns {string}
 */
export function session_custom_calls() {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_custom_calls(retptr);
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
 * The registered functions, for Insert Function, the argument hint and
 * autocomplete: `[{name, description, params:[{name,type,optional,description}],
 * returns, volatile, minArgs, maxArgs}]`, by name.
 * @returns {string}
 */
export function session_custom_functions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_custom_functions(retptr);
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
 * Cheap enough to ask after every draw: `{instance, generation, pending,
 * inFlight, registered}`. `instance` changes when the workbook is replaced
 * (an open, File ▸ New, a collaboration join) and `generation` when its
 * custom-function sources change — either means register again.
 * @returns {string}
 */
export function session_custom_status() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_custom_status(retptr);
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
 * How a data bar is drawn, so the canvas need not decide for itself.
 *
 * The editor paints its own data bars — there is no display list across this
 * boundary, and building one is a much larger change than `RND-08` reads as.
 * What that row is really about is the two renderers being able to drift
 * apart, and they could: the inset, the alpha and the default colour were
 * written out twice and agreed only because somebody had copied them.
 *
 * This makes `casual-calc-render` the one place they are decided. The canvas
 * still does its own painting; it no longer does its own deciding.
 * @returns {string}
 */
export function session_data_bar_style() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_data_bar_style(retptr);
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
 * Define (or replace) a workbook-scoped named range — the name box's verb.
 * `refers_to` is a formula such as `Sheet1!A1:B2` or `A1`. Rejects empty
 * names and names that collide with a cell reference. Recalculates so
 * name-using formulas update.
 * @param {string} name
 * @param {string} refers_to
 */
export function session_define_name(name, refers_to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(refers_to, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_define_name(retptr, ptr0, len0, ptr1, len1);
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
 * Delete the rule at document index `index`.
 * @param {number} sheet
 * @param {number} index
 */
export function session_delete_cf_rule(sheet, index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_cf_rule(retptr, sheet, index);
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
 * Remove a chart, and its retained part if it had one.
 * @param {number} sheet
 * @param {number} index
 */
export function session_delete_chart(sheet, index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_chart(retptr, sheet, index);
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
 * Delete `count` columns starting at `at` (undoable; rewrites formula refs).
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 */
export function session_delete_columns(sheet, at, count) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_columns(retptr, sheet, at, count);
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
 * Delete one macro (or custom-function source).
 * @param {string} guid
 */
export function session_delete_macro(guid) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_delete_macro(retptr, ptr0, len0);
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
 * Delete a defined name in every scope (undoable); recalculates so dependents
 * become `#NAME?`.
 * @param {string} name
 */
export function session_delete_name(name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_delete_name(retptr, ptr0, len0);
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
 * Delete the one defined name `name` of scope `sheet` (`-1` the workbook) —
 * the Name Manager's Delete, which acts on a row, not on every same-spelled
 * name in the file.
 * @param {string} name
 * @param {number} sheet
 */
export function session_delete_name_in(name, sheet) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_delete_name_in(retptr, ptr0, len0, val2);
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
 * Remove a pivot, clearing the block it wrote.
 * @param {number} sheet
 * @param {number} index
 */
export function session_delete_pivot(sheet, index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_pivot(retptr, sheet, index);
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
 * Delete `count` rows starting at `at` (undoable; rewrites formula refs).
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 */
export function session_delete_rows(sheet, at, count) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_rows(retptr, sheet, at, count);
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
 * Delete a sheet (never the last remaining one).
 * @param {number} index
 */
export function session_delete_sheet(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_delete_sheet(retptr, index);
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
 * One viewport's worth of paint instructions, as JSON.
 *
 * **Measurement first, bridge second.** `RND-10` defers sharing the display
 * list between the canvas and the PNG renderer on the grounds that "a naive
 * per-frame serialisation would be slower than what it replaces". The native
 * half of that is now measured — `display-list-frame-serialise`, a median
 * 178 µs against a 16.67 ms frame — and the half that was still a guess is the
 * WASM→JS crossing itself, which nothing could measure because nothing crossed.
 *
 * This is the smallest thing that makes that measurable: the same
 * `layout_viewport` the PNG renderer uses, serialised once. It is deliberately
 * **not** wired into the canvas — the editor still paints from its per-cell
 * payload, so this changes no drawing and cannot regress a frame. Whether the
 * canvas moves onto it is the decision this exists to inform, not one it makes.
 *
 * Pixels and a dpi rather than the layout's own units, because every other
 * geometry binding here takes pixels and a caller that had to convert would be
 * the one place that did.
 * @param {number} sheet
 * @param {number} width_px
 * @param {number} height_px
 * @param {number} dpi
 * @returns {string}
 */
export function session_display_list(sheet, width_px, height_px, dpi) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_display_list(retptr, sheet, width_px, height_px, dpi);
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
 * The workbook's document properties, as JSON.
 *
 * **Modelled, imported, exported — and unreachable.** `DocumentProperties`
 * carries nine fields, `docProps/core.xml` round-trips them faithfully, and no
 * binding existed to read one. So a workbook opened here kept its title and
 * author perfectly while the person editing it could not see either, and a
 * workbook created here went out with none (`UX-META-01`).
 *
 * Dates are ISO 8601 strings exactly as the file carries them; they are not
 * reformatted for display here, because a host that wants a local format needs
 * the instant, not somebody else's rendering of it.
 * @returns {string}
 */
export function session_doc_properties() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_doc_properties(retptr);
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
 * Duplicate a sheet (inserted right after the source), returning its index.
 * @param {number} index
 * @returns {number}
 */
export function session_duplicate_sheet(index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_duplicate_sheet(retptr, index);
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
 * The data-edge cell reached by Ctrl+Arrow from `(row,col)` moving by
 * `(dr,dc)` ∈ {-1,0,1}, using Excel's block-jump rule. Returns JSON `{row,col}`.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {number} dr
 * @param {number} dc
 * @returns {string}
 */
export function session_edge(sheet, row, col, dr, dc) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_edge(retptr, sheet, row, col, dr, dc);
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
 * How many edits have ever been applied, counting up and never down.
 *
 * The host records this at each save and compares it afterwards, which is how
 * "you have unsaved changes" is answered without the editor keeping its own
 * tally of every mutation it can perform — a tally that would be wrong the
 * first time somebody added a write path and forgot to touch it.
 * @returns {number}
 */
export function session_edits_applied() {
    const ret = wasm.session_edits_applied();
    return ret;
}

/**
 * What `text` evaluates to on `sheet`, written the way Excel's Name Manager
 * and Function Arguments show a value: `12`, `"abc"`, `TRUE`, `#DIV/0!`, an
 * array as `{1,2;3,4}`. Nothing is stored and nothing recalculates. Text that
 * does not parse answers the empty string — the dialogs show no value while
 * an argument is half typed, as Excel's do.
 * @param {number} sheet
 * @param {string} text
 * @returns {string}
 */
export function session_evaluate(sheet, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_evaluate(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * A compatibility report as the one sentence a person reads before a download.
 *
 * Shared by [`session_save_loss`] and [`session_save_loss_for`] so the two
 * cannot phrase the same loss differently — the second was written as a copy
 * of the first exactly once, in the draft of this change.
 * One sheet as a PDF, laid out the way it would print.
 *
 * `IO-14`. The paginator and the PDF writer have been finished and tested
 * since `IO-03`/`IO-10` — print area, print titles, headers and footers, the
 * field-code language, repeated rows — and **none of it reached anybody**.
 * `casual-calc-sdk` is `publish = false`, the server has no PDF route, and
 * this crate, which already compiles `export_pdf` into every build because it
 * depends on that crate, never exposed it. Work that is done and unreachable
 * is indistinguishable from work that was never done, from where a user
 * stands.
 *
 * The sheet index is explicit rather than "the active one": a host exporting
 * in the background has no active sheet, and the editor knows which one it
 * means.
 *
 * # Errors
 *
 * When there is no session, when `sheet_index` is out of range, or when the
 * writer refuses the page — each carried through as the SDK worded it, since
 * this layer knows nothing the SDK does not.
 * @param {number} sheet_index
 * @returns {Uint8Array}
 */
export function session_export_pdf(sheet_index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_export_pdf(retptr, sheet_index);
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
 * The CJK slices a PDF of `sheet_index` wants and does not have, as JSON
 * `[{"chain":["jp-sans-400","sc-sans-400",…],"chars":"日本語"}]`.
 *
 * `chain` is where to look for each character, in order — the variant meant
 * for it, then the same style and weight in the other regions — exactly the
 * walk the canvas's CSS stack makes. A host fetches, for each character, the
 * slice of the first variant in the chain whose ranges hold it, registers
 * them, and asks again; an empty array means the export will draw every
 * character in the face meant for it. Empty, too, when there is no session.
 * @param {number} sheet_index
 * @returns {string}
 */
export function session_export_pdf_font_needs(sheet_index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_export_pdf_font_needs(retptr, sheet_index);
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
 * What the printout could not carry, as one sentence, or empty when it carried
 * everything.
 *
 * Deliberately a second call rather than a tuple (`IO-14`). Every other loss in
 * this module is asked for the same way — `session_save_loss`,
 * `session_loss_for` — and a host that shows loss has one place to read it
 * from. The PDF backend draws no pictures, so a sheet with images is the
 * ordinary case for this returning something.
 * @param {number} sheet_index
 * @returns {string}
 */
export function session_export_pdf_loss(sheet_index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_export_pdf_loss(retptr, sheet_index);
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
 * Drag-fill: fill the destination box from the source box, tiling the source
 * pattern and shifting relative formula references by each cell's offset
 * (one undo step). Cells inside the source box are left untouched.
 * @param {number} sheet
 * @param {number} sr0
 * @param {number} sc0
 * @param {number} sr1
 * @param {number} sc1
 * @param {number} dr0
 * @param {number} dc0
 * @param {number} dr1
 * @param {number} dc1
 */
export function session_fill(sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_fill(retptr, sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1);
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
 * Fill with an explicit mode, for the fill-options popup and the Ctrl toggle.
 *
 * - `auto` — detect a series, else tile (what dragging the handle does)
 * - `copy` — always tile, even where a series was detectable
 * - `series` — force a linear series, stepping by 1 from a single cell
 * - `growth` — geometric: continue by ratio rather than by difference
 * - `formats` — carry only the styling
 * - `values` — carry only the values, leaving the target's styling alone
 * @param {number} sheet
 * @param {number} sr0
 * @param {number} sc0
 * @param {number} sr1
 * @param {number} sc1
 * @param {number} dr0
 * @param {number} dc0
 * @param {number} dr1
 * @param {number} dc1
 * @param {string} mode
 */
export function session_fill_mode(sheet, sr0, sc0, sr1, sc1, dr0, dc0, dr1, dc1, mode) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +sr0;
        const val4 = +sc0;
        const val5 = +sr1;
        const val6 = +sc1;
        const val7 = +dr0;
        const val8 = +dc0;
        const val9 = +dr1;
        const val10 = +dc1;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_fill_mode(retptr, val2, val3, val4, val5, val6, val7, val8, val9, val10, ptr0, len0);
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
 * The sheet's autofilter as JSON `{r0,c0,r1,c1,cols:[…]}` — the header range
 * plus which column offsets currently carry a rule — or `null` if the sheet
 * has no filter. The host draws a filter button on every header cell in the
 * range and a "filtered" variant on the columns listed.
 * @param {number} sheet
 * @returns {string}
 */
export function session_filter_info(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_filter_info(retptr, sheet);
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
 * The range a filter should actually cover for a selection, as JSON
 * `{r0,c0,r1,c1}`, or `null` when there is nothing to filter.
 *
 * A selection that is genuinely two-dimensional is taken as given. Anything
 * thinner — one cell, one row, one column, the whole sheet — is grown to the
 * contiguous block around the first populated cell inside it, which is what
 * Excel does and what the user means.
 *
 * Without this, the ordinary way to reach the feature broke it: clicking the
 * row 1 header and pressing Filter asks, literally, for one row spanning all
 * 16384 columns. That is a filter with no rows beneath its header — every
 * checklist empty — and a button on every column of the sheet, blank ones
 * included.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_filter_range_for(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_filter_range_for(retptr, sheet, r02, c0, r12, c1);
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
 * Every filter region on the sheet, as JSON
 * `{hidden, regions:[{r0,c0,c1,cols:[absCol,…]}, …]}` — the sheet's own filter
 * first, then each table's.
 *
 * `hidden` is how many rows the sheet's filters hide between them. It belongs
 * here rather than on `session_filter_info`, which reports nothing at all when
 * the sheet has no filter of its own: a table's filter would then be reported
 * as hiding nothing, and the status line said "filter cleared" on the edit
 * that had just hidden two rows.
 *
 * The host draws a button on every header cell in each region and a "filtered"
 * variant on the columns listed. It needs all of them together: a table's
 * buttons are indistinguishable from the sheet's on screen, and drawing a
 * table's from table geometry alone left them unable to say which of its
 * columns carried a rule.
 * @param {number} sheet
 * @returns {string}
 */
export function session_filter_regions(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_filter_regions(retptr, sheet);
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
 * The distinct values to offer in column `col`'s checklist, as JSON
 * `{"values":[{"v":…,"c":0|1}],"truncated":0|1,"custom":0|1}`.
 *
 * `c` is whether the value is currently checked. The list reflects the rows
 * left by the *other* columns' rules, which is what makes chained filtering
 * behave: filtering Region to "West" leaves only West's cities on offer.
 * `custom` flags that this column carries a condition rather than a checklist,
 * so the host can say so instead of showing every box ticked.
 *
 * The order is `filter_value_order`'s, and it is part of the contract: the
 * host draws the array as given. It used to be the order of a
 * `BTreeSet<String>` of display text — byte order — which is alphabetical
 * order applied to digits, so a column holding 9, 10, 100 and 2 listed as
 * `10, 100, 2, 9` and read as broken.
 * @param {number} sheet
 * @param {number} col
 * @returns {string}
 */
export function session_filter_values(sheet, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_filter_values(retptr, sheet, col);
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
 * All cells whose display text contains `query`, as JSON `[{r,c}, …]`.
 * @param {number} sheet
 * @param {string} query
 * @param {boolean} match_case
 * @returns {string}
 */
export function session_find(sheet, query, match_case) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +match_case;
        const ptr0 = passStringToWasm0(query, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_find(retptr, val2, ptr0, len0, val3);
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
 * Excel's Find and Replace search, as JSON
 * `[{"s","r","c","v","f"}, …]` in the order Find Next walks: `v` is the cell
 * as displayed and `f` what you would type into it (Find All's **Value** and
 * **Formula** columns). `opts` is described at [`session_replace_all_ex`].
 * @param {number} sheet
 * @param {string} query
 * @param {string} opts
 * @returns {string}
 */
export function session_find_ex(sheet, query, opts) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(query, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(opts, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_find_ex(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Search a sheet — or the whole workbook — with the options a find bar offers,
 * as JSON `[{r,c,s}, …]`.
 *
 * - `whole_cell`: the cell must equal the query, not merely contain it.
 * - `in_values`: match what the cell *displays* (Excel's "Values" look-in)
 *   rather than what you would type into it.
 * - `all_sheets`: search every sheet, tagging each hit with its sheet index.
 *
 * A wrapper over [`session_find_ex`]'s search, kept for callers of the older
 * signature; there is one matcher.
 * @param {number} sheet
 * @param {string} query
 * @param {boolean} match_case
 * @param {boolean} whole_cell
 * @param {boolean} in_values
 * @param {boolean} all_sheets
 * @param {boolean} wildcards
 * @returns {string}
 */
export function session_find_opts(sheet, query, match_case, whole_cell, in_values, all_sheets, wildcards) {
    let deferred8_0;
    let deferred8_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +match_case;
        const val4 = +whole_cell;
        const val5 = +in_values;
        const val6 = +all_sheets;
        const val7 = +wildcards;
        const ptr0 = passStringToWasm0(query, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_find_opts(retptr, val2, ptr0, len0, val3, val4, val5, val6, val7);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred8_0 = r0;
        deferred8_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred8_0, deferred8_1, 1);
    }
}

/**
 * The format the session saves as: `xlsx`, `csv`, `tsv`, `psv` or `txt`.
 *
 * A host names the file it downloads and picks a content type from this. Bytes
 * that are CSV under a name ending `.xlsx` are the same lie as the one this
 * row exists to fix, pointing the other way.
 * @returns {string}
 */
export function session_format() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_format(retptr);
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
 * The MIME type [`session_save`]'s bytes should be served as.
 * @returns {string}
 */
export function session_format_content_type() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_format_content_type(retptr);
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
 * The frozen-pane counts of a sheet as JSON `{ rows, cols }`.
 * @param {number} sheet
 * @returns {string}
 */
export function session_frozen(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_frozen(retptr, sheet);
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
 * The session's generation: a number that changes whenever the session could
 * have (see `SessionCell`). For a host caching something it derived from the
 * document — compare, and rebuild on any difference. Not a count of edits and
 * not comparable across page loads; only equality means anything.
 * @returns {number}
 */
export function session_generation() {
    const ret = wasm.session_generation();
    return ret;
}

/**
 * Excel's Goal Seek (XL-FEAT-032): the number for the cell at
 * `(change_row, change_col)` that makes the formula at `(set_row, set_col)`
 * evaluate to `target`, both on `sheet`.
 *
 * **Changes nothing.** Every trial runs on a scratch copy of the workbook, so
 * the search makes no undo step and no collaboration operation; the editor
 * commits `input` with one ordinary edit if the person keeps it. Returns JSON
 * `{"found","input","inputText","value","display","iterations"}` — `display`
 * is the target cell's value at `input` with the cell's number format, as
 * Excel's Goal Seek Status shows it, and `inputText` is `input` written out
 * in full for the edit. Errors carry Excel's message ("Cell must contain a
 * formula.", "Cell must contain a value.").
 * @param {number} sheet
 * @param {number} set_row
 * @param {number} set_col
 * @param {number} target
 * @param {number} change_row
 * @param {number} change_col
 * @returns {string}
 */
export function session_goal_seek(sheet, set_row, set_col, target, change_row, change_col) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_goal_seek(retptr, sheet, set_row, set_col, target, change_row, change_col);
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
 * Whether a sheet hides its grid lines.
 * @param {number} sheet
 * @returns {boolean}
 */
export function session_gridlines_hidden(sheet) {
    const ret = wasm.session_gridlines_hidden(sheet);
    return ret !== 0;
}

/**
 * Nest lines `a..=b` one level deeper (`columns` picks the axis).
 * @param {number} sheet
 * @param {number} a
 * @param {number} b
 * @param {boolean} columns
 */
export function session_group(sheet, a, b, columns) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_group(retptr, sheet, a, b, columns);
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
 * Make everything applied since [`session_undo_mark`] one undo step — the
 * value typed and the column widening it caused (`XL-UX-036`). Returns
 * whether the history was regrouped.
 * @param {number} mark
 * @returns {boolean}
 */
export function session_group_undo_since(mark) {
    const ret = wasm.session_group_undo_since(mark);
    return ret !== 0;
}

/**
 * Whether any macro asks to run when the workbook opens — the question the
 * editor asks before offering to run them.
 * @returns {boolean}
 */
export function session_has_autostart_macros() {
    const ret = wasm.session_has_autostart_macros();
    return ret !== 0;
}

/**
 * Whether this participant has a personal view on `sheet`, for chrome that
 * offers to clear it.
 * @param {number} sheet
 * @returns {boolean}
 */
export function session_has_personal_view(sheet) {
    const ret = wasm.session_has_personal_view(sheet);
    return ret !== 0;
}

/**
 * Whether the open workbook carries a VBA project — the question the
 * Developer tab asks before offering **View VBA**. True for a project that
 * will not decode too: the dialog then says why.
 * @returns {boolean}
 */
export function session_has_vba_project() {
    const ret = wasm.session_has_vba_project();
    return ret !== 0;
}

/**
 * Whether a sheet hides its row and column headers.
 * @param {number} sheet
 * @returns {boolean}
 */
export function session_headers_hidden(sheet) {
    const ret = wasm.session_headers_hidden(sheet);
    return ret !== 0;
}

/**
 * Hide columns `c0..=c1` on a sheet.
 * @param {number} sheet
 * @param {number} c0
 * @param {number} c1
 */
export function session_hide_cols(sheet, c0, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_hide_cols(retptr, sheet, c0, c1);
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
 * Hide rows `r0..=r1` on a sheet.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 */
export function session_hide_rows(sheet, r02, r12) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_hide_rows(retptr, sheet, r02, r12);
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
 * Hide a version from the list, keeping its bytes.
 * @param {number} id
 * @returns {boolean}
 */
export function session_hide_version(id) {
    const ret = wasm.session_hide_version(id);
    return ret !== 0;
}

/**
 * The hyperlink covering a cell as JSON, or `null`.
 *
 * A stored hyperlink answers first. Otherwise a cell whose formula is a
 * `HYPERLINK()` call answers with its **evaluated** link argument
 * (`XL-FEAT-139`) — the cell displays the friendly name, so its value cannot
 * say where it goes. A target starting `#` is a place in this workbook and is
 * reported as `location`, without the `#`; anything else is `target`.
 * `formula` is `true` for that second kind, so the dialog does not offer to
 * edit or remove a link that lives in the formula.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_hyperlink_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_hyperlink_at(retptr, sheet, row, col);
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
 * The linked cells within a range as JSON `[{r,c}, …]`, so the grid can
 * underline them without asking cell by cell.
 *
 * Stored hyperlinks and `HYPERLINK()` formula cells both: a link is clickable
 * whichever way it was made, and the underline is the only cue that it is.
 * The formula test reads the tree and never evaluates it, and a stored link's
 * range is clamped to the window before it is walked — a link over a whole
 * column must not cost a million iterations per frame.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_hyperlink_cells(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_hyperlink_cells(retptr, sheet, r02, c0, r12, c1);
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
 * One picture as a `data:` URL, or `""` when the part is missing.
 *
 * The media bytes live in the retained parts — the same bytes that get written
 * back — so a picture is never stored twice and what is drawn is always what
 * the file holds.
 * @param {string} part
 * @returns {string}
 */
export function session_image_data(part) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(part, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_image_data(retptr, ptr0, len0);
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
 * The pictures on a sheet as JSON `[{r0,c0,r1,c1,part}]`.
 *
 * The bytes are fetched separately by `session_image_data`, because a sheet
 * with a dozen photographs would otherwise send megabytes of base64 on every
 * frame the host asks where things are.
 * @param {number} sheet
 * @returns {string}
 */
export function session_images(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_images(retptr, sheet);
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
 * A one-line summary of what the importer could not fully represent, or empty
 * when the file came through clean.
 *
 * The report has existed since the importer did; nothing surfaced it, so a
 * lossy import looked identical to a faithful one. Anything not fully mapped is
 * something the user is about to save over, and they should hear it now rather
 * than discover it when the file reopens elsewhere.
 * @returns {string}
 */
export function session_import_summary() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_import_summary(retptr);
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
 * Insert `count` blank columns before `at` (undoable; rewrites formula refs).
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 */
export function session_insert_columns(sheet, at, count) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_insert_columns(retptr, sheet, at, count);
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
 * Insert `count` blank rows before `at` (undoable; rewrites formula refs).
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 */
export function session_insert_rows(sheet, at, count) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_insert_rows(retptr, sheet, at, count);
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
 * Replace the workbook with a normalized-model snapshot.
 *
 * What a joining participant is given, and **not** the file: everyone in a
 * session must start from the same revision, and a client that fetched the
 * document itself would arrive at revision zero while the session was at five
 * hundred.
 *
 * # Errors
 *
 * If the bytes are not a snapshot this engine can read — including one written
 * by a different `SCHEMA_VERSION`, which is refused rather than half-loaded.
 * @param {Uint8Array | number[]} bytes
 */
export function session_load_snapshot(bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_load_snapshot(retptr, ptr0, len0);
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
 * Whether the macro with this guid asks to run on open.
 * @param {string} guid
 * @returns {boolean}
 */
export function session_macro_autostart(guid) {
    const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_macro_autostart(ptr0, len0);
    return ret !== 0;
}

/**
 * One macro's source, or `None` when no macro has that guid.
 * @param {string} guid
 * @returns {string | undefined}
 */
export function session_macro_source(guid) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_macro_source(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        let v2;
        if (r0 !== 0) {
            v2 = getStringFromWasm0(r0, r1);
            wasm.__wbindgen_export3(r0, r1 * 1, 1);
        }
        return v2;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * The library as JSON: `{"macros":[{guid,name,source,autostart}],
 * "customFunctions":[{guid,name,source}]}`. Every key is always present, so
 * the page never has to guess at a default.
 * @returns {string}
 */
export function session_macros() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_macros(retptr);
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
 * Merge a range into one cell (drops any merges it overlaps).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_merge_cells(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_merge_cells(retptr, sheet, r02, c0, r12, c1);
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
 * Merge a range **and** clear every value it covers except the top-left, in
 * one undoable step.
 *
 * The plain merge only records the range, which leaves the other values in the
 * document: invisible on screen, still in the file, and back again the moment
 * the merge is removed. Excel discards them, and so does this — but only after
 * the host has warned, which is why the destructive form is a separate entry
 * point rather than the default.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_merge_cells_discarding(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_merge_cells_discarding(retptr, sheet, r02, c0, r12, c1);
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
 * How many cells in a range, other than its top-left, hold a value.
 *
 * Merging keeps only the top-left value, so the host asks this first: a
 * non-zero answer means the merge would destroy data and the user has to be
 * told before it happens.
 * @param {number} sheet
 * @param {number} r0
 * @param {number} c0
 * @param {number} r1
 * @param {number} c1
 * @returns {number}
 */
export function session_merge_hidden_count(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_merge_hidden_count(sheet, r0, c0, r1, c1);
    return ret >>> 0;
}

/**
 * The merged ranges of a sheet as JSON `[{r0,c0,r1,c1}, …]`.
 * @param {number} sheet
 * @returns {string}
 */
export function session_merges(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_merges(retptr, sheet);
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
 * Move the columns `[at, at + count)` so they sit before column `before` —
 * dragging a column header (undoable; formula references follow).
 *
 * `before` is in the coordinates the user can see, i.e. before the move: the
 * drop indicator sits between two of the columns currently on screen. Dropping
 * inside the dragged band changes nothing.
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 * @param {number} before
 */
export function session_move_columns(sheet, at, count, before) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_move_columns(retptr, sheet, at, count, before);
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
 * Move the rectangle `(r0,c0)..(r1,c1)` so its top-left lands on
 * `(to_row, to_col)`, leaving the source empty — dragging a selection's
 * border (undoable; formula references follow).
 *
 * The destination rectangle is overwritten, blanks included. A destination
 * that would run off the grid is refused by doing nothing.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} to_row
 * @param {number} to_col
 */
export function session_move_range(sheet, r02, c0, r12, c1, to_row, to_col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_move_range(retptr, sheet, r02, c0, r12, c1, to_row, to_col);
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
 * Move the rows `[at, at + count)` so they sit above row `before` — dragging a
 * row header (undoable; formula references follow).
 * @param {number} sheet
 * @param {number} at
 * @param {number} count
 * @param {number} before
 */
export function session_move_rows(sheet, at, count, before) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_move_rows(retptr, sheet, at, count, before);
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
 * Move a sheet from index `from` to index `to` (tab reorder).
 * @param {number} from
 * @param {number} to
 */
export function session_move_sheet(from, to) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_move_sheet(retptr, from, to);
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
 * The target range of a defined name as JSON `{r0,c0,r1,c1}`, or `null` if the
 * name is unknown or refers to something other than a cell/range.
 * @param {string} name
 * @returns {string}
 */
export function session_name_target(name) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_name_target(retptr, ptr0, len0);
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
 * Give a version a name, which also promotes nothing — the kind is unchanged.
 *
 * Returns `false` if there is no such version.
 * @param {number} id
 * @param {string} name
 * @returns {boolean}
 */
export function session_name_version(id, name) {
    const val2 = +id;
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_name_version(val2, ptr0, len0);
    return ret !== 0;
}

/**
 * All defined names as JSON `[{name, refersTo, sheet, scope, comment, hidden}, …]`:
 * `sheet` is the scope's sheet index (`-1` for the workbook) and `scope` what
 * Excel's Scope column shows — the sheet's name, or `Workbook`.
 *
 * Hidden names are reported, not left out, and marked `hidden` (`XL-FEAT-124`):
 * they are still defined and still resolve, so a caller resolving a typed name
 * needs them. Excel's lists — Name Manager, the name box, Go To — filter them.
 * @returns {string}
 */
export function session_names() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_names(retptr);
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
 * Whether an edit has changed a value that has not been recalculated — what
 * Excel shows as "Calculate" in the status bar. Always false in automatic
 * mode.
 * @returns {boolean}
 */
export function session_needs_recalculation() {
    const ret = wasm.session_needs_recalculation();
    return ret !== 0;
}

/**
 * Start a new blank session with one sheet.
 */
export function session_new() {
    wasm.session_new();
}

/**
 * Open an `.xlsx` into the editor session.
 *
 * Stoppable: see [`session_set_time_budget_ms`]. A cancelled open reports
 * `OC-IMP-0007` and leaves whatever session was already loaded untouched,
 * because a half-built workbook under the old one's name is worse than no
 * workbook at all.
 *
 * # Errors
 *
 * If the bytes are not a package this build admits, or the open was stopped.
 * @param {Uint8Array | number[]} bytes
 */
export function session_open(bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_open(retptr, ptr0, len0);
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
 * Open bytes whose format is named by a filename extension.
 *
 * **The SDK decides what `ext` means**
 * ([`casual_calc_sdk::SessionFormat::for_extension`]) — not this bridge, and
 * not the page. An editor carrying its own extension table opens exactly the
 * formats it was last told about, which is how a `.csv` came to be openable
 * through the WOPI service and not in the editor itself (`WASM-01`). Anything
 * the SDK learns to read becomes openable here with no change to this
 * function.
 *
 * The session **remembers** the format, so [`session_save_native`] writes the
 * same kind of file back and [`session_format`] /
 * [`session_format_content_type`] name what those bytes are.
 *
 * Delimited text has no encoding declaration, so its bytes must already be
 * UTF-8 — ask [`format_is_text`] and decode before calling this.
 *
 * # Errors
 *
 * If `ext` is not a format this build can open, if the bytes are not that
 * format, or if the open was stopped ([`session_set_time_budget_ms`]).
 * @param {string} ext
 * @param {Uint8Array | number[]} bytes
 */
export function session_open_as(ext, bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_open_as(retptr, ptr0, len0, ptr1, len1);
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
 * Open delimited text (CSV/TSV/PSV) into the editor session. `delimiter` is the
 * separator byte (e.g. `,`, tab, `|`).
 *
 * Goes through the SDK rather than building a workbook and handing it over,
 * because that is what makes the session **remember it opened a `.csv`** —
 * and so what makes [`session_save`] write one back instead of a package with
 * a `.csv` name on it (`WOPI-05`).
 * @param {Uint8Array | number[]} bytes
 * @param {number} delimiter
 */
export function session_open_delimited(bytes, delimiter) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +delimiter;
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_open_delimited(retptr, ptr0, len0, val2);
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
 * The session's import report, as JSON for [`session_receive_finish_opened`]:
 * `[[feature, model, retention, count], …]`.
 * @returns {string}
 */
export function session_opened_report() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_opened_report(retptr);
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
 * The outline for `count` lines from `first`, as JSON
 * `{"max":N,"lines":[{"l":level,"c":0|1,"b":0|1}, …]}` — nesting level, whether
 * that line's group is collapsed, and whether a group hangs off it at all (so
 * the host knows where to draw a toggle).
 *
 * `max` is the deepest level on the sheet, which sizes the gutter. Asking for
 * `count` 0 returns just that, which is how the host decides whether to reserve
 * any gutter at all — so a sheet with no outline costs one cheap call a frame.
 * @param {number} sheet
 * @param {number} first
 * @param {number} count
 * @param {boolean} columns
 * @returns {string}
 */
export function session_outline(sheet, first, count, columns) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_outline(retptr, sheet, first, count, columns);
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
 * A sheet's manual page breaks as JSON `{rows:[…],cols:[…]}` — zero-based
 * indices of the row/column each break sits *before*.
 *
 * OOXML stores `<brk id>` one-based, matching the row number a user sees;
 * everything else here is zero-based, so the conversion happens at this
 * boundary rather than being repeated by each caller.
 * @param {number} sheet
 * @returns {string}
 */
export function session_page_breaks(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_page_breaks(retptr, sheet);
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
 * A sheet's page setup as JSON, flattened to `group.attribute` keys.
 *
 * Every one of these was read, written and carried verbatim with nothing able
 * to change it: a sheet imported as landscape could only ever be saved as
 * landscape. The groups are the OOXML elements — `page` is `<pageSetup>`,
 * `margins` is `<pageMargins>`, `options` is `<printOptions>`, `setupPr` is
 * `<pageSetUpPr>`, and `hf` is `<headerFooter>`'s child *text*.
 * @param {number} sheet
 * @returns {string}
 */
export function session_page_setup(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_page_setup(retptr, sheet);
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
 * Paste a parsed clipboard table: values, spans and the styles that survive
 * the clipboard, as **one** transaction.
 *
 * One `Batch` because a paste is one thing a person did: one undo takes all of
 * it back, and a collaborator receives it as a unit rather than watching a
 * grid fill in cell by cell.
 *
 * The markup itself never reaches here — see
 * [68](../../../docs/68-CLIPBOARD-HTML-PASTE.md) for why the browser parses it
 * and what that costs.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} cells
 */
export function session_paste_html(sheet, row, col, cells) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(cells, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_paste_html(retptr, val2, val3, val4, ptr0, len0);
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
 * Paste tab/newline-separated text starting at a cell (one undo step).
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} tsv
 */
export function session_paste_tsv(sheet, row, col, tsv) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(tsv, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_paste_tsv(retptr, val2, val3, val4, ptr0, len0);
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
 * The pivot whose report covers a cell, as JSON, or `null`.
 *
 * This is what makes the panel follow the cursor: clicking anywhere in a
 * report opens that pivot rather than making the user find it in a list.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_pivot_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_pivot_at(retptr, sheet, row, col);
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
 * Whether a cell is inside a pivot's report, and so must not be typed into.
 *
 * Excel refuses the edit rather than letting it stand until the next refresh
 * wipes it, and so does this: a value that survives until an unrelated action
 * erases it is worse than one that was never accepted. Returns the pivot's
 * name, or `""` when the cell is free.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_pivot_blocks(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_pivot_blocks(retptr, sheet, row, col);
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
 * The source header names for a range, before any pivot exists over it — what
 * the "create pivot" dialog lists.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_pivot_fields_for(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_pivot_fields_for(retptr, sheet, r02, c0, r12, c1);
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
 * The distinct values of one source field, in the order the pivot groups them
 * — the checklist a page filter shows.
 * @param {number} sheet
 * @param {number} index
 * @param {number} field
 * @returns {string}
 */
export function session_pivot_items(sheet, index, field) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_pivot_items(retptr, sheet, index, field);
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
 * Every pivot on a sheet, as JSON.
 * @param {number} sheet
 * @returns {string}
 */
export function session_pivots(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_pivots(retptr, sheet);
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
 * What restoring `id` would do, without doing it.
 *
 * For the confirmation a restore deserves: "this will change 412 cells" is a
 * different sentence from "this will change 412 cells and cannot bring back
 * two images", and only the second one lets a user decline for the right
 * reason. `unexpressed` is the list the operation set cannot carry.
 *
 * # Errors
 *
 * If there is no session or no such version.
 * @param {number} id
 * @returns {string}
 */
export function session_plan_restore(id) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_plan_restore(retptr, id);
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
 * Set a line's size for a **drag in progress**, recording nothing.
 *
 * A resize already previewed live in the *geometry* — the client overrides the
 * dragged line's width in its own layout — but the cell text did not move with
 * it, because the text comes from the engine and the engine still held the old
 * width. So the column edge slid under stationary content and everything
 * snapped into place only on release, which is what "not fluid" meant.
 *
 * Deliberately **not** `session_set_col_width` on every mouse move: that
 * records an undoable transaction each time, so one drag would bury the undo
 * stack under a hundred entries and a single Ctrl+Z would step back one pixel.
 *
 * This writes straight to the sheet instead — no transaction, no history, and
 * nothing to relay to a collaborator, because a drag nobody has finished is not
 * an edit anyone else should see. The caller restores the original size before
 * committing the real, undoable change, so the recorded operation still has the
 * size the drag started from as its inverse.
 *
 * Refuses on a protected sheet for the same reason the real setter does; a
 * preview that works where the edit does not is a lie about what will happen.
 * @param {number} sheet
 * @param {number} index
 * @param {number} px
 * @param {boolean} columns
 */
export function session_preview_line_size(sheet, index, px, columns) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_preview_line_size(retptr, sheet, index, px, columns);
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
 * A printable HTML document for a sheet, honouring its page setup.
 *
 * # Why HTML, and who decides where the pages break
 *
 * The host prints this by writing it into a window and calling `print()`, so
 * the **browser** breaks it into pages. That is a choice with a cost, and the
 * cost was measured before it was accepted: a printout whose page breaks
 * disagree with a preview is its own defect.
 *
 * The alternative is for the engine to paginate — to decide which rows and
 * which columns land on page 3 and emit one positioned block per page. It was
 * rejected here, on three grounds:
 *
 * 1. **There is nothing for the browser to disagree *with*.** `casual-calc-layout`
 *    does not paginate. It computes axes, viewports, display lists and charts;
 *    `grep -rn paginat crates/` finds one comment. The claim in
 *    `docs/12` §6 that "`casual-calc-layout` + `render` paginate" is not true
 *    of the code, and this function could not have wired up something that
 *    does not exist. There is also no print preview and no page-layout view
 *    (`docs/12` §3.17), so the only thing a user compares the paper against is
 *    **the screen grid** — and screen fidelity is what column widths, merges
 *    and borders buy.
 * 2. **A paginator here would be a second layout engine for the same grid.**
 *    That is the exact fault `RND-10` removed when the canvas stopped drawing
 *    charts its own way; re-introducing it for printing would mean every
 *    layout fix had to be made twice, with the divergence invisible until
 *    somebody held a printout against a screenshot.
 * 3. **It would still print through the browser**, so its breaks would have to
 *    be forced against the browser's own — solving a disagreement by creating
 *    one.
 *
 * So the browser paginates, and the engine's job is to hand it the numbers
 * rather than leave it guessing: real column widths and row heights from
 * [`casual_calc_layout::GridGeometry`], the paper and margins as an `@page`
 * rule, and the scale as a `zoom` on the table.
 *
 * **The one thing the browser cannot work out is the scale**, because CSS has
 * no fit-to-page primitive: "fit this on one page wide" is arithmetic over the
 * grid's own widths against the printable area, and only the engine has both.
 * [`casual_calc_layout::print::effective_scale`] computes it, and the same
 * function will answer for the PDF writer (`IO-03`).
 *
 * `zoom` and not `transform: scale()`: a transform does not affect layout, so
 * the browser would paginate the *unscaled* box and the shrunken content would
 * sit in the corner of full-size pages. `zoom` reflows, which is what makes
 * "fit to one page wide" actually produce one page.
 *
 * # What is carried
 *
 * Paper size and orientation, the four margins, column widths, row heights,
 * merges as `colspan`/`rowspan`, per-cell borders, bold/italic/colour/fill and
 * number-formatted text, print gridlines and row/column headings, the print
 * area, repeat-rows-at-top, manual row breaks, the three scale settings, and
 * the header/footer field codes — including `&P`, as a CSS page counter.
 *
 * Rows and columns the sheet hides are left out, as they are when Excel
 * prints. The range is the used region unless `Print_Area` names one.
 *
 * # What is not
 *
 * Charts, images and conditional formatting do not print; nor do manual
 * *column* breaks, which need the pagination this deliberately does not do.
 * Header and footer come from `oddHeader`/`oddFooter` only — the
 * `differentFirst` and `differentOddEven` variants are not read.
 * @param {number} sheet
 * @returns {string}
 */
export function session_print_html(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_print_html(retptr, sheet);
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
 * The sheet's print area and title rows as JSON, for the panel.
 * @param {number} sheet
 * @returns {string}
 */
export function session_print_scope(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_print_scope(retptr, sheet);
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
 * Excel's Protect Sheet: protect sheet `index` with `password` (empty for
 * none — only its legacy hash is stored) allowing the comma-separated
 * `allowed` options. Undoable like any sheet edit.
 * @param {number} index
 * @param {string} password
 * @param {string} allowed
 */
export function session_protect_sheet(index, password, allowed) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +index;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(password, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(allowed, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_protect_sheet(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Whether every cell in a range is bold (used for the toolbar toggle state).
 * @param {number} sheet
 * @param {number} r0
 * @param {number} c0
 * @param {number} r1
 * @param {number} c1
 * @returns {boolean}
 */
export function session_range_bold(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_range_bold(sheet, r0, c0, r1, c1);
    return ret !== 0;
}

/**
 * Whether every cell in a range carries a full (four-edge) border.
 * @param {number} sheet
 * @param {number} r0
 * @param {number} c0
 * @param {number} r1
 * @param {number} c1
 * @returns {boolean}
 */
export function session_range_bordered(sheet, r0, c0, r1, c1) {
    const ret = wasm.session_range_bordered(sheet, r0, c0, r1, c1);
    return ret !== 0;
}

/**
 * `locked` / `formula_hidden` across a whole range, as JSON
 * `{locked, hidden}` where each is `true`, `false` or `null` for a mixed
 * range — what Format Cells ▸ Protection shows as checked, clear or
 * indeterminate (`XL-UX-044`).
 *
 * Walks the stored cells rather than the rectangle, so a whole-column
 * selection costs what the sheet holds, not a million lookups; a rectangle
 * with any cell that is not stored also holds the default (locked, shown).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_range_protection(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_range_protection(retptr, sheet, r02, c0, r12, c1);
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
 * Aggregate stats over a range for the status bar, as JSON
 * `{ count, numeric, sum, avg, min, max }` (count = non-empty cells; the rest
 * cover numeric cells only; `avg/min/max` are null when there are none).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {string}
 */
export function session_range_stats(sheet, r02, c0, r12, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_range_stats(retptr, sheet, r02, c0, r12, c1);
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
 * Whether this session refuses edits.
 * @returns {boolean}
 */
export function session_read_only() {
    const ret = wasm.session_read_only();
    return ret !== 0;
}

/**
 * Recalculate every formula — Excel's F9.
 *
 * Deliberately **not** an undoable edit and it does not dirty the document:
 * recalculating produces the values the formulas already imply, so there is
 * nothing to undo and nothing new to save. Putting it through `session.edit`
 * would fill the undo stack with steps that change nothing visible.
 *
 * Stoppable: see [`session_set_time_budget_ms`]. Returns what happened —
 * `"full"`, `"cancelled"`, `"over-budget"`, or `"none"` when there is no
 * session. A cancelled recalculation **keeps what it computed** and leaves the
 * workbook stale, which is why the answer is returned rather than swallowed: a
 * host that presents a half-fresh sheet as final is showing numbers that do
 * not follow from the formulas above them.
 * @returns {string}
 */
export function session_recalculate() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_recalculate(retptr);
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
 * Start receiving a transfer. One already under way is abandoned; the
 * session is not touched.
 */
export function session_receive_begin() {
    wasm.session_receive_begin();
}

/**
 * Abandon the incoming transfer, if any. The session is not touched.
 */
export function session_receive_cancel() {
    wasm.session_receive_cancel();
}

/**
 * Install the received workbook as a **copy to be written** in `ext`'s
 * format: no opened file behind it, so every `session_save_*` runs the
 * writer. What the editor's save worker calls.
 *
 * # Errors
 *
 * If no complete transfer was received, or `ext` is not a format.
 * @param {string} ext
 */
export function session_receive_finish_copy(ext) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_receive_finish_copy(retptr, ptr0, len0);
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
 * Install the received workbook as **the file a worker opened**: what
 * [`session_open_as`](crate::session_open_as)`(ext, source)` would have left,
 * given the workbook and `report` (from [`session_opened_report`]) the
 * worker's open produced.
 *
 * `source` is the bytes the worker opened, kept so an unedited save returns
 * them unchanged. The host's read-only setting and clock apply, as on any
 * open.
 *
 * # Errors
 *
 * If no complete transfer was received, `ext` is not an openable format, or
 * `report` is not a report.
 * @param {string} ext
 * @param {string} report
 * @param {Uint8Array | number[]} source
 */
export function session_receive_finish_opened(ext, report, source) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(report, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArray8ToWasm0(source, wasm.__wbindgen_export);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_receive_finish_opened(retptr, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Read one part. Returns the formulas plus cells received so far.
 *
 * # Errors
 *
 * If no transfer is being received, or the part is refused (malformed, out
 * of order, over a limit, naming something the workbook lacks). A refusal
 * ends the transfer; the session is not touched.
 * @param {Uint8Array | number[]} part
 * @returns {number}
 */
export function session_receive_part(part) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passArray8ToWasm0(part, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_receive_part(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getFloat64(retptr + 8 * 0, true);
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
 * Redo the last undone edit.
 */
export function session_redo() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_redo(retptr);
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
 * What redo would reapply, or empty.
 * @returns {string}
 */
export function session_redo_label() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_redo_label(retptr);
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
 * Recompute every pivot in the workbook — Excel's Refresh All.
 *
 * Deliberately a command rather than something an edit triggers, which is also
 * Excel's behaviour: a pivot summarizes a snapshot, and having the report move
 * under the cursor while its source is being typed makes both unreadable.
 *
 * Returns the pivots that refused, one `name: reason` per line, so the host can
 * say which and why instead of failing the whole command over one collision.
 * @returns {string}
 */
export function session_refresh_all_pivots() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_refresh_all_pivots(retptr);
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
 * Forget every custom-function answer and ask again (`MACRO-19`): Excel's
 * Enable Content recomputes what the unblocked content feeds.
 */
export function session_refresh_custom_functions() {
    wasm.session_refresh_custom_functions();
}

/**
 * Recompute a pivot from its source and rewrite the report.
 * @param {number} sheet
 * @param {number} index
 * @returns {string}
 */
export function session_refresh_pivot(sheet, index) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_refresh_pivot(retptr, sheet, index);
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
 * Delete duplicate rows within a range, keeping the first occurrence of each,
 * and return how many were removed.
 *
 * Rows are compared on their *displayed* values across the range's columns —
 * what the user sees is what "duplicate" means; two cells reading `1.50` are
 * the same row even if one is a formula. Later rows shift up, as with a row
 * delete, so a table stays contiguous. `first_row` lets the caller exclude a
 * header.
 * @param {number} sheet
 * @param {number} first_row
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @returns {number}
 */
export function session_remove_duplicates(sheet, first_row, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_remove_duplicates(retptr, sheet, first_row, c0, r12, c1);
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
 * Remove the table covering a cell, leaving its values in place — Excel's
 * "Convert to Range".
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 */
export function session_remove_table(sheet, row, col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_remove_table(retptr, sheet, row, col);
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
 * Rename one macro (or custom-function source).
 * @param {string} guid
 * @param {string} name
 */
export function session_rename_macro(guid, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_rename_macro(retptr, ptr0, len0, ptr1, len1);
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
 * Rename a sheet (names must be unique and non-empty).
 * @param {number} index
 * @param {string} name
 */
export function session_rename_sheet(index, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_rename_sheet(retptr, val2, ptr0, len0);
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
 * Rename the table under a cell.
 *
 * A structured reference resolves by name alone, so the new name has to be
 * unique across the workbook or `Sales[Amount]` starts pointing at whichever
 * table the resolver reaches first. A clash is rejected rather than silently
 * suffixed: the user typed a specific name and deserves to be told.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} name
 */
export function session_rename_table(sheet, row, col, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_rename_table(retptr, val2, val3, val4, ptr0, len0);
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
 * Move the rule at `index` earlier (`up`) or later in evaluation order.
 *
 * Rewrites every rule's priority to a dense 1..n afterwards, so the order is
 * unambiguous rather than depending on ties broken by document position.
 * @param {number} sheet
 * @param {number} index
 * @param {boolean} up
 */
export function session_reorder_cf_rule(sheet, index, up) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_reorder_cf_rule(retptr, sheet, index, up);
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
 * Replace `find` with `replace` in every cell of one sheet, returning the
 * count (one undo step). Literal text, substring match — the older signature,
 * now a wrapper over [`session_replace_all_ex`].
 * @param {number} sheet
 * @param {string} find
 * @param {string} replace
 * @param {boolean} match_case
 * @returns {number}
 */
export function session_replace_all(sheet, find, replace, match_case) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        const val4 = +match_case;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(find, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(replace, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_replace_all(retptr, val3, ptr0, len0, ptr1, len1, val4);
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
 * Replace every match, workbook-wide if asked, as **one** undo step; returns
 * how many cells changed.
 *
 * `opts` is JSON: `matchCase`, `wholeCell` (booleans, default false),
 * `allSheets` (Within: Workbook), `byColumns`, `wildcards` (default true —
 * Excel always reads `?` and `*` as wildcards) and `range` (`[r0,c0,r1,c1]`,
 * the selection to stay inside). `lookIn` is ignored: Replace reads formulas.
 *
 * Refused as a whole if any sheet it would write is protected over the cells
 * it would change, so a replace never lands half done.
 * @param {number} sheet
 * @param {string} find
 * @param {string} replace
 * @param {string} opts
 * @returns {number}
 */
export function session_replace_all_ex(sheet, find, replace, opts) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(find, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(replace, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(opts, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_replace_all_ex(retptr, val4, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Replace occurrences of `find` in a single cell's editable text, re-parsing
 * the result. Returns whether the cell changed. A wrapper over
 * [`session_replace_at_ex`].
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} find
 * @param {string} replace
 * @param {boolean} match_case
 * @returns {boolean}
 */
export function session_replace_at(sheet, row, col, find, replace, match_case) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        const val4 = +row;
        const val5 = +col;
        const val6 = +match_case;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(find, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(replace, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_replace_at(retptr, val3, val4, val5, ptr0, len0, ptr1, len1, val6);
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
 * Replace the matches in one cell under the same options as
 * [`session_replace_all_ex`]; returns whether the cell changed. The dialog's
 * **Replace** button.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} find
 * @param {string} replace
 * @param {string} opts
 * @returns {boolean}
 */
export function session_replace_at_ex(sheet, row, col, find, replace, opts) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        const val5 = +row;
        const val6 = +col;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(find, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(replace, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(opts, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_replace_at_ex(retptr, val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Append a reply to the thread on a cell. A no-op if the cell has no thread —
 * a reply without an opening remark has nothing to attach to.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} text
 * @param {string} author
 * @param {string} created
 */
export function session_reply_comment(sheet, row, col, text, author, created) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        const val5 = +row;
        const val6 = +col;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(author, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(created, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_reply_comment(retptr, val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Mark a cell's thread resolved or reopened.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {boolean} resolved
 */
export function session_resolve_comment(sheet, row, col, resolved) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_resolve_comment(retptr, sheet, row, col, resolved);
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
 * Resolve a link's in-document location from `sheet`, as JSON
 * `{sheet,r0,c0,r1,c1}`, or `null` for Excel's "Reference isn't valid."
 *
 * Cells and ranges (`Sheet2!B3:D5`, `'It''s'!A1`) and defined names —
 * workbook-scoped, or `Sheet!Local` — compared case-insensitively. One parser
 * for following a link and for validating one in the dialog, so the dialog
 * cannot accept a place that clicking the link then refuses.
 * @param {number} sheet
 * @param {string} text
 * @returns {string}
 */
export function session_resolve_location(sheet, text) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_resolve_location(retptr, val2, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred3_0 = r0;
        deferred3_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Restore the document to `id`, capturing the present first.
 *
 * Two things the SDK guarantees and this binding must not obscure. The restore
 * arrives as **one `Operation::Batch` of ordinary edits**, so it travels to
 * collaborators as edits and costs exactly one undo step — a batch has one
 * combined inverse. And the present is captured as a `Saved` version *before*
 * the restore lands; if that capture cannot be stored the restore is refused
 * rather than proceeding with no way back.
 *
 * `preserved` in the result is that capture's id, which is what a host shows
 * as "your work before this restore".
 *
 * # Errors
 *
 * If there is no session, no such version, or the present could not be kept.
 * @param {number} id
 * @param {number} at_ms
 * @returns {string}
 */
export function session_restore_version(id, at_ms) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_restore_version(retptr, id, at_ms);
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
 * The row containing absolute pixel position `px` (clamped at 0).
 * @param {number} sheet
 * @param {number} px
 * @returns {number}
 */
export function session_row_at_px(sheet, px) {
    const ret = wasm.session_row_at_px(sheet, px);
    return ret >>> 0;
}

/**
 * A row's height in device-independent pixels, explicit or default.
 *
 * The read to go with [`session_set_row_height`]. Added because a test could
 * not otherwise ask what autofit had done — the height is written into the
 * document and there was no way to read it back, so the only thing that could
 * be asserted about autofit was that it did not crash.
 * @param {number} sheet
 * @param {number} row
 * @returns {number}
 */
export function session_row_height(sheet, row) {
    const ret = wasm.session_row_height(sheet, row);
    return ret;
}

/**
 * A row's height in points, as Excel's Row Height dialog states it. The
 * default 20 px row reads 15.
 * @param {number} sheet
 * @param {number} row
 * @returns {number}
 */
export function session_row_height_points(sheet, row) {
    const ret = wasm.session_row_height_points(sheet, row);
    return ret;
}

/**
 * Absolute pixel offset (96 dpi) of a row's top edge from row 0.
 * @param {number} sheet
 * @param {number} row
 * @returns {number}
 */
export function session_row_offset_px(sheet, row) {
    const ret = wasm.session_row_offset_px(sheet, row);
    return ret;
}

/**
 * Which of `count` rows starting at `first` carry an explicit height, as a
 * JSON array of 0/1. A row the workbook sized itself is *pinned*: the editor's
 * auto row-height must not grow it, or an imported `ht="7.5"` would silently
 * become the editor's own idea of how tall the row should be (Excel likewise
 * stops auto-fitting a row once its height is set).
 * @param {number} sheet
 * @param {number} first
 * @param {number} count
 * @returns {string}
 */
export function session_row_pinned(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_row_pinned(retptr, sheet, first, count);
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
 * Row heights in device pixels (96 dpi) for `count` rows starting at `first`.
 * @param {number} sheet
 * @param {number} first
 * @param {number} count
 * @returns {string}
 */
export function session_row_px(sheet, first, count) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_row_px(retptr, sheet, first, count);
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
 * Which rows a value-set would hide on `col` — **without applying anything**
 * (`COL-32`).
 *
 * The personal half of filtering needs the same answer the shared path gets,
 * and must not reach it the same way: `session_set_filter_values` writes
 * `filter_hidden` onto the sheet, which is document state and goes to every
 * participant. This computes the rows and hands them back, leaving the
 * document untouched, so the caller can put them in a personal view instead.
 *
 * Deliberately reuses `filter_at_col` and `filter_operands`, the same helpers
 * the shared path uses. Two implementations of "which rows does this value-set
 * hide" would drift, and the drift would show up as a personal filter hiding
 * different rows from the shared one for the same tick-boxes.
 *
 * `values` is a JSON array of kept display strings; empty keeps everything.
 * Returns a JSON array of zero-based row indices.
 * @param {number} sheet
 * @param {number} col
 * @param {string} values
 * @returns {string}
 */
export function session_rows_hidden_by_values(sheet, col, values) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +col;
        const ptr0 = passStringToWasm0(values, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_rows_hidden_by_values(retptr, val2, val3, ptr0, len0);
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
 * Save the session workbook to `.xlsx` bytes.
 *
 * **Always a package, whatever the session was opened from** — the editor's
 * "Save as Excel" writes these bytes to a name ending `.xlsx`, and a session
 * that opened a `.csv` handing back CSV here would put one format's bytes
 * under another's name. That is the defect `WOPI-05` exists to remove, and
 * making this method format-native would have reintroduced it pointing the
 * other way. [`session_save_native`] is the one that follows the format.
 * @returns {Uint8Array}
 */
export function session_save() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_save(retptr);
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
 * Save as a **named** format, whatever the session was opened from: the bytes
 * behind "Save a copy as…".
 *
 * The third of the three, and the reason the other two exist. Until it,
 * [`session_save_native`] followed the session's *opened* format and
 * [`session_save_delimited`] wrote text, so a build that could
 * [`export_ods`](casual_calc_sdk::WorkbookSession::save_as) had no route to
 * ODS bytes at all — the engine was capable and no binding could reach it
 * (`IO-07`).
 *
 * The order a host calls these in:
 *
 * 1. [`writable_extensions`] — what to offer.
 * 2. [`session_save_loss_for`] — what the chosen one costs, shown **before**
 *    the download, because afterwards the file is already on disk.
 * 3. this — the bytes.
 * 4. [`format_content_type`] — what to serve them as.
 *
 * Saving under the session's own format returns the opened file byte for byte
 * when nothing has been edited, exactly as [`session_save_native`] does; they
 * are the same call underneath.
 *
 * # Errors
 *
 * If `ext` is not a format this build can write, if there is no session, or
 * if the workbook cannot be serialized.
 * @param {string} ext
 * @returns {Uint8Array}
 */
export function session_save_as(ext) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_save_as(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeFromExternrefTable0(r2);
        }
        var v2 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export3(r0, r1 * 1, 1);
        return v2;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Serialize a sheet to delimited text (CSV/TSV/PSV) using the cached values.
 * @param {number} sheet
 * @param {number} delimiter
 * @returns {string}
 */
export function session_save_delimited(sheet, delimiter) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_save_delimited(retptr, sheet, delimiter);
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
 * Whether saving as `ext` now hands back the opened file unchanged — in
 * which case there is nothing to write and no reason to start a worker.
 * @param {string} ext
 * @returns {boolean}
 */
export function session_save_is_verbatim(ext) {
    const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.session_save_is_verbatim(ptr0, len0);
    return ret !== 0;
}

/**
 * What saving in the session's own format cannot carry, as one sentence — or
 * empty when it carries everything.
 *
 * The counterpart of [`session_import_summary`] on the way out: a `.csv`
 * session holds one sheet of values, so a workbook that has grown a second
 * sheet, a formula or any formatting is about to lose it. Said **before** the
 * download, because afterwards the file is already on disk.
 * @returns {string}
 */
export function session_save_loss() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_save_loss(retptr);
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
 * The same question asked of a format the session was **not** opened from:
 * what saving this document as `.ext` would cost, as one sentence, or empty
 * when it costs nothing.
 *
 * The half of "Save a copy as…" that has to come before the download. A `.csv`
 * chosen from that menu drops every sheet but the first whether or not the
 * file on disk was ever a `.csv`, and an `.xlsx` chosen for a macro-enabled
 * workbook leaves the macros behind — so the question is about the format the
 * person picked, not the one they opened.
 *
 * An `ext` this build cannot write answers with the empty string, the same as
 * a format that loses nothing; ask [`writable_extensions`] which is which
 * before offering it.
 * @param {string} ext
 * @returns {string}
 */
export function session_save_loss_for(ext) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(ext, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_save_loss_for(retptr, ptr0, len0);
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
 * Save in the format the session was **opened from**: a `.csv` back as CSV.
 *
 * Paired with [`session_format`] and [`session_format_content_type`], which
 * name what these bytes are, and with [`session_save_loss`], which says what
 * the format could not carry. A caller that writes these bytes without asking
 * the last of those is dropping part of a document silently.
 * @returns {Uint8Array}
 */
export function session_save_native() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_save_native(retptr);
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
 * Record that `index` is the sheet on screen, so a saved file opens on it
 * (`PIPE-05`). Returns whether anything changed.
 *
 * Not an edit: no undo step, no unsaved-work signal, nothing sent to
 * collaborators, and an opened file nobody edited still saves back as itself
 * — see `WorkbookSession::set_active_sheet`. Allowed in a read-only session
 * for the same reason scrolling is: it changes what is looked at, not what is
 * in the document.
 * @param {number} index
 * @returns {boolean}
 */
export function session_set_active_sheet(index) {
    const ret = wasm.session_set_active_sheet(index);
    return ret !== 0;
}

/**
 * Set horizontal alignment across a range: `left`/`center`/`right`, or empty to
 * clear (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} align
 */
export function session_set_align(sheet, r02, c0, r12, c1, align) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(align, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_align(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Set every column's width to `px` (the sheet default, clearing overrides).
 * @param {number} sheet
 * @param {number} px
 */
export function session_set_all_col_width(sheet, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_all_col_width(retptr, sheet, px);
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
 * Set every row's height to `px` (the sheet default, clearing overrides).
 * @param {number} sheet
 * @param {number} px
 */
export function session_set_all_row_height(sheet, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_all_row_height(retptr, sheet, px);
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
 * Tell the engine who this session's edits are by (`HIST-02`).
 *
 * `id` is the host's own opaque key — its user id, a JWT subject, anything —
 * and is what identity is decided by. `name` is for display only. A host that
 * has no id passes an empty one, and the name becomes the identity, which is
 * exactly what a host supplying nothing has today.
 *
 * Passing an empty name clears the author, which is what a session that stops
 * being collaborative should do rather than keep stamping a stale name.
 * @param {string} id
 * @param {string} name
 */
export function session_set_author(id, name) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
        throw e;
    }
    wasm.session_set_author(ptr0, len0, ptr1, len1);
}

/**
 * Apply a border placement across a range (one undo step) with a chosen line
 * `style` and `color`. `kind` is one of `all`, `inner`, `outer`, `horizontal`,
 * `vertical`, `top`, `bottom`, `left`, `right`, or `none` (clear). `style` is
 * an OOXML line style (`thin`/`medium`/`thick`/`dashed`/`dotted`/`double`);
 * `color` is an `RRGGBB` hex or empty for automatic. Placements other than
 * `none` are additive — they set only the edges they name, leaving the rest.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @param {string} style
 * @param {string} color
 */
export function session_set_border(sheet, r02, c0, r12, c1, kind, style, color) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        const val5 = +r02;
        const val6 = +c0;
        const val7 = +r12;
        const val8 = +c1;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(style, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(color, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_border(retptr, val4, val5, val6, val7, val8, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Switch calculation mode — Excel's Formulas ▸ Calculation Options.
 *
 * Switching to automatic settles anything outstanding at once, and either way
 * the choice is recorded so a save carries it.
 * @param {string} mode
 */
export function session_set_calculation_mode(mode) {
    const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    wasm.session_set_calculation_mode(ptr0, len0);
}

/**
 * Set a cell from user input (a formula `=…`, a number, or text), then recalc.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} input
 */
export function session_set_cell(sheet, row, col, input) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(input, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_cell(retptr, val2, val3, val4, ptr0, len0);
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
 * Set `locked` / `formula_hidden` on a range (one undo step).
 *
 * `which` is `locked` or `hidden`. Both only bite while the sheet is
 * protected, which is why the menu says so — a checkbox that appears to do
 * nothing is worse than no checkbox.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} which
 * @param {boolean} on
 */
export function session_set_cell_protection(sheet, r02, c0, r12, c1, which, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +on;
        const ptr0 = passStringToWasm0(which, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_cell_protection(retptr, val2, val3, val4, val5, val6, ptr0, len0, val7);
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
 * Turn `stopIfTrue` on or off for the rule at `index`.
 * @param {number} sheet
 * @param {number} index
 * @param {boolean} stop
 */
export function session_set_cf_stop(sheet, index, stop) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_cf_stop(retptr, sheet, index, stop);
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
 * Replace a chart's definition.
 *
 * This is what detaches an imported chart: the retained part described the
 * chart as it was, and keeping it would leave the file disagreeing with
 * itself. Returns the part path dropped, or `""`.
 *
 * **A field the host did not send keeps the value the chart already had**
 * (`CHT-05`). This call replaces the whole chart, and it is what a retitle, a
 * drag and a resize all route through — so reading an absent `grouping` as
 * "no grouping" would convert a stacked chart into a clustered one because
 * somebody moved it two cells to the left. The panel that cannot yet say
 * "stacked" must not be able to say "not stacked" by staying quiet.
 * @param {number} sheet
 * @param {number} index
 * @param {string} json
 * @returns {string}
 */
export function session_set_chart(sheet, index, json) {
    let deferred5_0;
    let deferred5_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +index;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_chart(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr4 = r0;
        var len4 = r1;
        if (r3) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Tell the engine what "now" is, as a date serial, and reseed the random
 * functions.
 *
 * The engine reads no clock of its own — a calc engine that does cannot be
 * tested or replayed — so the host supplies it. Called before each
 * recalculation the user asks for; leaving the seed alone reproduces the
 * previous `RAND` values exactly, which is what makes an undo of a
 * recalculation possible.
 * @param {number} now_serial
 * @param {number} seed
 */
export function session_set_clock(now_serial, seed) {
    wasm.session_set_clock(now_serial, seed);
}

/**
 * Set a column's width to `px` device pixels (undoable).
 * @param {number} sheet
 * @param {number} col
 * @param {number} px
 */
export function session_set_col_width(sheet, col, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_col_width(retptr, sheet, col, px);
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
 * Set columns `c0..=c1` to `chars` characters wide (one undo step) — Excel's
 * Column Width dialog. `chars` must be in Excel's `(0, 255]`; zero is the
 * caller's to treat as Hide, which is what Excel does with it.
 * @param {number} sheet
 * @param {number} c0
 * @param {number} c1
 * @param {number} chars
 */
export function session_set_col_width_chars_range(sheet, c0, c1, chars) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_col_width_chars_range(retptr, sheet, c0, c1, chars);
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
 * Set the width of columns `c0..=c1` to `px` (one undo step).
 * @param {number} sheet
 * @param {number} c0
 * @param {number} c1
 * @param {number} px
 */
export function session_set_col_width_range(sheet, c0, c1, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_col_width_range(retptr, sheet, c0, c1, px);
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
 * Set (or, with empty text, remove) a cell's comment. Replaces the whole
 * thread, so any replies go with it — this is the "edit the note" path.
 *
 * `author` and `created` may be empty, which leaves a plain note. `created` is
 * passed in as an ISO 8601 string rather than read from a clock here so the
 * core stays deterministic: the same sequence of edits produces the same bytes.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} text
 * @param {string} author
 * @param {string} created
 */
export function session_set_comment(sheet, row, col, text, author, created) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +sheet;
        const val5 = +row;
        const val6 = +col;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(author, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(created, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_comment(retptr, val4, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Create the custom-function source `guid` (`MACRO-04`), or replace its name
 * and source if it exists. One edit, like every library change: undoable,
 * sent to collaborators, refused read-only.
 * @param {string} guid
 * @param {string} name
 * @param {string} source
 */
export function session_set_custom_function_source(guid, name, source) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(source, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_custom_function_source(retptr, ptr0, len0, ptr1, len1, ptr2, len2);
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
 * Register the workbook's custom functions, replacing any registered before.
 *
 * `json`: `[{name, version, minArgs, maxArgs, volatile, description,
 * params: [{name, type, optional, description}], returns}]`. Every formula is
 * recalculated: a cell that was `#NAME?` now asks for its function.
 * @param {string} json
 */
export function session_set_custom_functions(json) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_custom_functions(retptr, ptr0, len0);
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
 * Hand back answers, `[{ticket, value}]`, and recalculate the cells that
 * asked and everything that reads them. Returns how many tickets were
 * recognised; a stale one is ignored.
 * @param {string} json
 * @returns {number}
 */
export function session_set_custom_results(json) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_custom_results(retptr, ptr0, len0);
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
 * Set the editable document properties.
 *
 * Only the five a person can meaningfully author: `created` and `modified` are
 * the file's own history, `lastModifiedBy` is set by whoever saves, and
 * language belongs to the content. Offering those as text boxes would invite
 * somebody to write a false history into a document, which is worse than not
 * offering them.
 *
 * Keywords arrive as one comma-separated string because that is how every
 * spreadsheet asks for them, and are split here so the model keeps the list it
 * is documented to keep.
 * @param {string} title
 * @param {string} subject
 * @param {string} description
 * @param {string} keywords
 * @param {string} creator
 */
export function session_set_doc_properties(title, subject, description, keywords, creator) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(title, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(subject, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(description, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(keywords, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(creator, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_export3(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_doc_properties(retptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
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
 * Set (or clear, with empty hex) the solid fill across a range (one undo step).
 * See [`session_set_font_color`] for `theme_slot`.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} hex
 * @param {number} theme_slot
 * @param {number} theme_tint
 */
export function session_set_fill(sheet, r02, c0, r12, c1, hex, theme_slot, theme_tint) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +theme_slot;
        const val8 = +theme_tint;
        const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_fill(retptr, val2, val3, val4, val5, val6, ptr0, len0, val7, val8);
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
 * Set column `col` to a condition: `op`/`val` and an optional second
 * `op2`/`val2` joined by AND (`and`) or OR.
 *
 * `op` names are the OOXML ones (`equal`, `notEqual`, `greaterThan`,
 * `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`); "contains",
 * "begins with" and "ends with" are `equal` with the host supplying the
 * wildcards, exactly as Excel stores them. An empty `op` clears the column.
 * @param {number} sheet
 * @param {number} col
 * @param {string} op
 * @param {string} val
 * @param {string} op2
 * @param {string} val2
 * @param {boolean} and
 */
export function session_set_filter_custom(sheet, col, op, val, op2, val2, and) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val5 = +sheet;
        const val6 = +col;
        const val7 = +and;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(op, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(val, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(op2, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(val2, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_filter_custom(retptr, val5, val6, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, val7);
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
 * Turn an autofilter on over `r0..=r1 × c0..=c1`, treating the first row as
 * the header. Replaces any existing filter, dropping its rules.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_set_filter_range(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_filter_range(retptr, sheet, r02, c0, r12, c1);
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
 * Set column `col` to a checklist of `values`. An
 * empty array clears the column's rule rather than hiding every row — a
 * checklist that selects nothing is a user mistake, not an instruction to
 * blank the sheet.
 * @param {number} sheet
 * @param {number} col
 * @param {string[]} values
 */
export function session_set_filter_values(sheet, col, values) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +col;
        const ptr0 = passArrayJsValueToWasm0(values, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_filter_values(retptr, val2, val3, ptr0, len0);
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
 * Set (or clear, with empty hex) the font color across a range (one undo step).
 *
 * `theme_slot` is the `theme="N"` index the colour was picked from, or `-1` for
 * a colour with no theme behind it. Passing the slot is what lets the cell move
 * when the workbook is re-themed; a colour picked off the theme row but stored
 * as bare `RRGGBB` stays put forever.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} hex
 * @param {number} theme_slot
 * @param {number} theme_tint
 */
export function session_set_font_color(sheet, r02, c0, r12, c1, hex, theme_slot, theme_tint) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +theme_slot;
        const val8 = +theme_tint;
        const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_font_color(retptr, val2, val3, val4, val5, val6, ptr0, len0, val7, val8);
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
 * Set the four font flags explicitly across a range (one undo step).
 *
 * The toolbar toggles are relative — they flip whatever the range currently is
 * — which a dialog cannot use: it shows checkboxes with definite states and has
 * to be able to apply them as such.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {boolean} bold
 * @param {boolean} italic
 * @param {boolean} underline
 * @param {boolean} strike
 */
export function session_set_font_flags(sheet, r02, c0, r12, c1, bold, italic, underline, strike) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_font_flags(retptr, sheet, r02, c0, r12, c1, bold, italic, underline, strike);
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
 * Set (or clear, with empty) the font family across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} name
 */
export function session_set_font_name(sheet, r02, c0, r12, c1, name) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_font_name(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Set (or clear, with 0) the font size in points across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} points
 */
export function session_set_font_size(sheet, r02, c0, r12, c1, points) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_font_size(retptr, sheet, r02, c0, r12, c1, points);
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
 * Set the number of frozen rows/columns on a sheet.
 * @param {number} sheet
 * @param {number} rows
 * @param {number} cols
 */
export function session_set_freeze(sheet, rows, cols) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_freeze(retptr, sheet, rows, cols);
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
 * Show or hide a sheet's grid lines (undoable). Returns the new hidden state.
 * @param {number} sheet
 * @param {boolean} hidden
 */
export function session_set_gridlines_hidden(sheet, hidden) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_gridlines_hidden(retptr, sheet, hidden);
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
 * Show or hide a sheet's row and column headers (undoable). Persisted as
 * OOXML's `showRowColHeaders`, so the choice survives a save.
 * @param {number} sheet
 * @param {boolean} hidden
 */
export function session_set_headers_hidden(sheet, hidden) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_headers_hidden(retptr, sheet, hidden);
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
 * Set (or, with an empty target and location, remove) the hyperlink on a cell.
 *
 * `target` is an external URI and `location` an anchor inside this workbook;
 * either may be empty, and a link with both means "open that document at this
 * anchor". Goes through the metadata log, so it is undoable like any edit.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} target
 * @param {string} location
 * @param {string} tooltip
 * @param {string} display
 */
export function session_set_hyperlink(sheet, row, col, target, location, tooltip, display) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val5 = +sheet;
        const val6 = +row;
        const val7 = +col;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(target, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(location, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(tooltip, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(display, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_hyperlink(retptr, val5, val6, val7, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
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
 * Add a dropdown-list data-validation rule over a range. Any existing rule
 * intersecting the range is dropped first so a cell has at most one list.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string[]} values
 */
export function session_set_list_validation(sheet, r02, c0, r12, c1, values) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passArrayJsValueToWasm0(values, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_list_validation(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Add a dropdown list whose options come from a **range**, the way most real
 * Excel dropdowns are written.
 *
 * The values are not copied. `source` is kept as the rule's `formula1` and
 * resolved whenever the list is asked for, so editing the source range changes
 * the dropdown — which is the reason to use a range rather than an inline list
 * in the first place, and what Excel does.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} source
 */
export function session_set_list_validation_range(sheet, r02, c0, r12, c1, source) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(source, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_list_validation_range(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Create the macro `guid`, or replace its name, source and flag if it exists.
 * A new macro goes to the end of the list.
 * @param {string} guid
 * @param {string} name
 * @param {string} source
 * @param {boolean} autostart
 */
export function session_set_macro(guid, name, source, autostart) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val4 = +autostart;
        let ptr0, len0, ptr1, len1, ptr2, len2;
        try {
            ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(source, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_macro(retptr, ptr0, len0, ptr1, len1, ptr2, len2, val4);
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
 * Turn one macro's run-on-open request on or off.
 * @param {string} guid
 * @param {boolean} on
 */
export function session_set_macro_autostart(guid, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +on;
        const ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_macro_autostart(retptr, ptr0, len0, val2);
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
 * Replace one macro's (or custom-function source's) source.
 * @param {string} guid
 * @param {string} source
 */
export function session_set_macro_source(guid, source) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(guid, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(source, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_macro_source(retptr, ptr0, len0, ptr1, len1);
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
 * Create or change a defined name — Excel's New Name and Edit Name.
 *
 * `old_name` is the name being edited (empty for a new one) and `old_sheet`
 * its scope; `sheet` is the scope of a new name; `-1` is the workbook.
 * Refuses, in Excel's words, an invalid name or one already defined in that
 * scope. A rename carries every formula that used the old spelling, in the
 * same undo step.
 * @param {string} old_name
 * @param {number} old_sheet
 * @param {string} name
 * @param {number} sheet
 * @param {string} refers_to
 * @param {string} comment
 */
export function session_set_name(old_name, old_sheet, name, sheet, refers_to, comment) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val5 = +old_sheet;
        const val6 = +sheet;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(old_name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(refers_to, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(comment, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_name(retptr, ptr0, len0, val5, ptr1, len1, val6, ptr2, len2, ptr3, len3);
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
 * Set (or clear, with empty code) the number format across a range (one undo
 * step). Codes are OOXML format strings, e.g. `0.00`, `0%`, `$#,##0.00`.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} code
 */
export function session_set_number_format(sheet, r02, c0, r12, c1, code) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(code, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_number_format(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Write page-setup attributes (one undo step).
 *
 * `keys` are the same `group.attribute` names `session_page_setup` reports; an
 * empty value removes the attribute, because OOXML's defaults are meaningful
 * and writing `orientation=""` is not the same as leaving it out.
 * @param {number} sheet
 * @param {string[]} keys
 * @param {string[]} values
 */
export function session_set_page_setup(sheet, keys, values) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArrayJsValueToWasm0(keys, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayJsValueToWasm0(values, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export7(ptr1, len1); wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export7(ptr0, len0); wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.session_set_page_setup(retptr, val3, ptr0, len0, ptr1, len1);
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
 * Hide `rows` on `sheet` **for this participant only** (`COL-32`, docs/71).
 *
 * Not an edit: no operation is relayed, nothing enters the undo history,
 * nothing is saved, and no cell value moves — the `SUBTOTAL` under a personal
 * view reads the same number here as on every co-editor's screen.
 *
 * `rows` is a JSON array of zero-based row indices.
 * @param {number} sheet
 * @param {string} rows
 */
export function session_set_personal_filter(sheet, rows) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(rows, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_personal_filter(retptr, val2, ptr0, len0);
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
 * Replace a pivot's definition and rewrite its report, as one undoable step.
 *
 * Definition and figures travel together: taking a field off the row axis and
 * leaving the old rows on screen would show a report that answers a question
 * nobody asked any more.
 * @param {number} sheet
 * @param {number} index
 * @param {string} json
 * @returns {string}
 */
export function session_set_pivot(sheet, index, json) {
    let deferred5_0;
    let deferred5_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +index;
        const ptr0 = passStringToWasm0(json, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_pivot(retptr, val2, val3, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr4 = r0;
        var len4 = r1;
        if (r3) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0(r2);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0(ptr4, len4);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Set the sheet's print area to a range.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_set_print_area(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_print_area(retptr, sheet, r02, c0, r12, c1);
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
 * Repeat rows `r0..=r1` at the top of every printed page — Excel's
 * "Print Titles". Pass `r1 < r0` to clear.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 */
export function session_set_print_title_rows(sheet, r02, r12) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_print_title_rows(retptr, sheet, r02, r12);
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
 * Open the workbook for reading only, or release it.
 *
 * Enforced in the engine, not by hiding chrome: the host hides what it likes,
 * but an edit that reaches the session is refused whatever the UI is showing.
 * @param {boolean} on
 */
export function session_set_read_only(on) {
    wasm.session_set_read_only(on);
}

/**
 * Set text rotation over a range, in OOXML's `textRotation` encoding (0–90
 * counter-clockwise, 91–180 for `value - 90` clockwise, 255 stacked).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} rotation
 */
export function session_set_rotation(sheet, r02, c0, r12, c1, rotation) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_rotation(retptr, sheet, r02, c0, r12, c1, rotation);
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
 * Set a row's height to `px` device pixels (undoable).
 * @param {number} sheet
 * @param {number} row
 * @param {number} px
 */
export function session_set_row_height(sheet, row, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_row_height(retptr, sheet, row, px);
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
 * Set rows `r0..=r1` to `points` tall (one undo step) — Excel's Row Height
 * dialog. `points` must be in Excel's `(0, 409.5]`.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 * @param {number} points
 */
export function session_set_row_height_points_range(sheet, r02, r12, points) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_row_height_points_range(retptr, sheet, r02, r12, points);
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
 * Set the height of rows `r0..=r1` to `px` (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 * @param {number} px
 */
export function session_set_row_height_range(sheet, r02, r12, px) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_row_height_range(retptr, sheet, r02, r12, px);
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
 * Turn sheet protection on or off.
 *
 * Turning it on sets only the master flag: this cannot invent a password hash,
 * and a UI that pretended to would be claiming a security property it has not
 * got. Turning it off clears the element — including any hash that came from
 * the file, which is the honest reading of "unprotect".
 * @param {number} index
 * @param {boolean} on
 */
export function session_set_sheet_protected(index, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_sheet_protected(retptr, index, on);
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
 * Show or hide a sheet's tab. Hiding the last visible sheet is refused — a
 * workbook with nothing on screen has no way back.
 * @param {number} index
 * @param {string} state
 */
export function session_set_sheet_visibility(index, state) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passStringToWasm0(state, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_sheet_visibility(retptr, val2, ptr0, len0);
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
 * Apply bold + an optional solid fill (`RRGGBB` hex, empty for none) to a cell,
 * preserving its value/formula and number format.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {boolean} bold
 * @param {string} fill
 */
export function session_set_style(sheet, row, col, bold, fill) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const val5 = +bold;
        const ptr0 = passStringToWasm0(fill, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_style(retptr, val2, val3, val4, val5, ptr0, len0);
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
 * Set (or, with an empty/invalid string, clear) a sheet's tab color. Accepts
 * `RRGGBB` or `#RRGGBB`; stored uppercased without the `#`.
 * @param {number} sheet
 * @param {string} hex
 */
export function session_set_tab_color(sheet, hex) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const ptr0 = passStringToWasm0(hex, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_tab_color(retptr, val2, ptr0, len0);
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
 * Turn a table's header row on or off.
 *
 * The range does not move: Excel's "Header Row" checkbox decides whether the
 * table's first row is read as headers, not where the table sits. Shifting the
 * range here would either swallow a row of data or leave one stranded outside
 * the table.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {boolean} on
 */
export function session_set_table_headers(sheet, row, col, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_set_table_headers(retptr, sheet, row, col, on);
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
 * Set the style name and banding flags on the table under a cell.
 *
 * The name is what every colour is derived from — Excel stores no fills for a
 * table, only this name — so changing it is what restyles the table.
 *
 * `flags` is a bitmask: 1 banded rows, 2 banded columns, 4 emphasise the first
 * column, 8 emphasise the last. One argument rather than four booleans so the
 * whole change stays a single undo step.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} style
 * @param {number} flags
 */
export function session_set_table_style(sheet, row, col, style, flags) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const val5 = +flags;
        const ptr0 = passStringToWasm0(style, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_table_style(retptr, val2, val3, val4, ptr0, len0, val5);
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
 * Set how a range's text behaves when it does not fit its column:
 * `"overflow"` (spill into empty neighbours — the default and what Excel
 * always does), `"wrap"`, or `"clip"` (stop at the cell edge).
 *
 * These are one three-way choice, not two independent flags, which is why they
 * are set together: wrap and clip cannot both be on.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} mode
 */
export function session_set_text_overflow(sheet, r02, c0, r12, c1, mode) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(mode, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_text_overflow(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Give the next long job a wall-clock budget, in milliseconds.
 *
 * **A deadline, not a flag, because a flag cannot work here.** JavaScript and
 * WebAssembly share the one thread a tab has, so nothing outside a running job
 * can raise anything while it runs: a `stop()` call would not execute until
 * the job it was meant to stop had already returned. The only token that can
 * fire *during* a long call is one the job evaluates itself, and that is a
 * clock.
 *
 * The budget stays in force until it is changed or cleared, and it bounds each
 * job separately — the deadline is taken when the job starts, not when the
 * budget was set. It applies to [`session_open`] / [`session_open_as`] (a
 * cancelled open loads **nothing** and leaves any previous session in place)
 * and to [`session_recalculate`] (a cancelled recalculation keeps what it
 * computed and reports that it did).
 *
 * A negative or non-finite budget means the same as
 * [`session_clear_time_budget`].
 * @param {number} ms
 */
export function session_set_time_budget_ms(ms) {
    wasm.session_set_time_budget_ms(ms);
}

/**
 * Set a column's totals-row function, writing the formula the choice means.
 *
 * Excel stores both: `totalsRowFunction="sum"` on the column *and* a real
 * `SUBTOTAL(109, Table[Column])` in the cell. Recording only the attribute —
 * which is all the model did — leaves the totals row blank on screen and in
 * every other reader; writing only the formula loses the choice on save. The
 * two go together, in one undo step, or an undo leaves them disagreeing.
 *
 * `func` is an OOXML name (`sum`, `average`, `count`, `countNums`, `max`,
 * `min`, `stdDev`, `var`) or empty to clear the cell back to nothing.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} func
 */
export function session_set_totals_function(sheet, row, col, func) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(func, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_totals_function(retptr, val2, val3, val4, ptr0, len0);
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
 * Set a non-list validation over a range: `kind` and `op` are the OOXML tokens,
 * `f1`/`f2` the operands, plus the author's own message wording.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @param {string} op
 * @param {string} f1
 * @param {string} f2
 * @param {boolean} allow_blank
 * @param {string} error_text
 */
export function session_set_validation(sheet, r02, c0, r12, c1, kind, op, f1, f2, allow_blank, error_text) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val6 = +sheet;
        const val7 = +r02;
        const val8 = +c0;
        const val9 = +r12;
        const val10 = +c1;
        const val11 = +allow_blank;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(op, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(f1, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(f2, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(error_text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_export3(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_export3(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_export3(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_validation(retptr, val6, val7, val8, val9, val10, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, val11, ptr4, len4);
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
 * Set the messages and the dropdown flag on the rules covering a range,
 * leaving the rule itself alone.
 *
 * Separate from `session_set_validation` because they are separate decisions:
 * Excel has an "Input Message" and an "Error Alert" tab precisely so wording
 * can be changed without redefining what is allowed.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} style
 * @param {string[]} titles
 * @param {boolean} hide_dropdown
 */
export function session_set_validation_messages(sheet, r02, c0, r12, c1, style, titles, hide_dropdown) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        const val4 = +r02;
        const val5 = +c0;
        const val6 = +r12;
        const val7 = +c1;
        const val8 = +hide_dropdown;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(style, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArrayJsValueToWasm0(titles, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export7(ptr1, len1); wasm.__wbindgen_export3(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_set_validation_messages(retptr, val3, val4, val5, val6, val7, ptr0, len0, ptr1, len1, val8);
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
 * Set vertical alignment across a range: `top`/`middle`/`bottom`, or empty to
 * clear (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} valign
 */
export function session_set_valign(sheet, r02, c0, r12, c1, valign) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(valign, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_valign(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Set one of those switches (undoable). `which` is `formulas` or `zeros`; `on`
 * is what the user asked for, so `zeros` means *show* zeros and is stored
 * inverted, matching the OOXML attribute rather than the checkbox.
 * @param {number} sheet
 * @param {string} which
 * @param {boolean} on
 */
export function session_set_view_option(sheet, which, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +on;
        const ptr0 = passStringToWasm0(which, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_set_view_option(retptr, val2, ptr0, len0, val3);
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
 * Supply the clock and the random seed the volatile functions read
 * (`CALC-VOL-01`).
 *
 * `TODAY`, `NOW`, `RAND` and `RANDBETWEEN` read `Workbook::volatile_now` and
 * `volatile_seed`, which the engine never sets: a calc engine that reaches for
 * the wall clock cannot be tested or replayed, and `AGENTS.md` puts time and
 * I/O in the host. The engine has always been right about that — and **no host
 * ever supplied either value**, so `TODAY()` returned 0 and `RAND()` returned
 * the same sequence in every session, in every host, since the functions were
 * written.
 *
 * `now` is an Excel serial: whole days since 1899-12-30, with the time of day
 * as the fraction. It is **local** time, because that is what `TODAY` means to
 * a person — a spreadsheet that rolls over at midnight UTC is wrong for most
 * of the world for part of every day.
 *
 * The host calls this before recalculating rather than once at load, which is
 * what makes `NOW()` current and `RAND()` reroll the way Excel's does.
 * @param {number} now
 * @param {number} seed
 */
export function session_set_volatile(now, seed) {
    wasm.session_set_volatile(now, seed);
}

/**
 * The sheet names as a JSON array of strings.
 * @returns {string}
 */
export function session_sheet_names() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_sheet_names(retptr);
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
 * Whether each sheet is protected, as a JSON array of 0/1.
 * @returns {string}
 */
export function session_sheet_protected() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_sheet_protected(retptr);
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
 * A sheet's protection as Excel's Protect Sheet dialog reads it, as JSON
 * `{"on":bool,"password":bool,"allow":{"selectLockedCells":bool,…}}` — the
 * allow list in the dialog's order. An unprotected sheet reports Excel's
 * defaults: the two Select options ticked, nothing else.
 * @param {number} index
 * @returns {string}
 */
export function session_sheet_protection(index) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_sheet_protection(retptr, index);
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
 * Each sheet's visibility as JSON `["visible"|"hidden"|"veryHidden", …]`, so
 * the host can leave hidden tabs out of the strip while still offering them in
 * an unhide list.
 * @returns {string}
 */
export function session_sheet_visibility() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_sheet_visibility(retptr);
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
 * Insert or delete a *block* of cells, shifting the rest along one axis —
 * Excel's Insert ▸ Shift cells down / right and Delete ▸ Shift cells up / left.
 *
 * One [`EditOperation::ShiftCells`] (`XL-UX-173`): references to the moved
 * cells follow them, a reference to a deleted cell reads `#REF!`, and the
 * operation travels to collaborators as itself, so every replica rewrites the
 * same references. A shift that would cut a merged cell, a table or a pivot,
 * or push content off the grid, is refused by the engine with its own code.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {boolean} insert
 * @param {boolean} vertical
 */
export function session_shift_cells(sheet, r02, c0, r12, c1, insert, vertical) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_shift_cells(retptr, sheet, r02, c0, r12, c1, insert, vertical);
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
 * Show outline levels up to `level` and collapse everything deeper — the
 * numbered level buttons. `level` 0 collapses every group.
 * @param {number} sheet
 * @param {number} level
 * @param {boolean} columns
 */
export function session_show_outline_level(sheet, level, columns) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_show_outline_level(retptr, sheet, level, columns);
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
 * The workbook as a snapshot, for handing to a joining participant.
 * @returns {Uint8Array}
 */
export function session_snapshot() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_snapshot(retptr);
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
 * Sort the rows of a range `[r0..=r1] × [c0..=c1]` by the values in column
 * `key_col`, moving each whole row (values + styles + formula handles) as a
 * unit — one undo step. Blanks sort last in both directions; otherwise numbers
 * order before text, text case-insensitively. Formula handles move verbatim
 * (their references are not re-anchored — sorting a data range is the intent).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {number} key_col
 * @param {boolean} ascending
 */
export function session_sort_range(sheet, r02, c0, r12, c1, key_col, ascending) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_sort_range(retptr, sheet, r02, c0, r12, c1, key_col, ascending);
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
 * Sort a range by up to several key columns, each with its own direction.
 *
 * `key_cols[i]` is compared before `key_cols[i + 1]`, so later keys only break
 * ties in the earlier ones — the "then by" of a sort dialog. `ascending[i]` is
 * 0 or 1 for the matching key. Callers exclude a header row by passing `r0`
 * one below it; this deliberately knows nothing about headers, because whether
 * the first row is one is a question about the *sheet*, not the sort.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {Uint32Array | number[]} key_cols
 * @param {Uint8Array | number[]} ascending
 */
export function session_sort_range_multi(sheet, r02, c0, r12, c1, key_cols, ascending) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val3 = +sheet;
        const val4 = +r02;
        const val5 = +c0;
        const val6 = +r12;
        const val7 = +c1;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passArray32ToWasm0(key_cols, wasm.__wbindgen_export);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(ascending, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 4, 4); }
            throw e;
        }
        wasm.session_sort_range_multi(retptr, val3, val4, val5, val6, val7, ptr0, len0, ptr1, len1);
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
 * Go To Special over a range: JSON `[{r0,c0,r1,c1}, …]`, the matching cells
 * as rectangles. See `special_cells` for `kind` and `types`.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} kind
 * @param {number} types
 * @returns {string}
 */
export function session_special_cells(sheet, r02, c0, r12, c1, kind, types) {
    let deferred8_0;
    let deferred8_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const val7 = +types;
        const ptr0 = passStringToWasm0(kind, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_special_cells(retptr, val2, val3, val4, val5, val6, ptr0, len0, val7);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred8_0 = r0;
        deferred8_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred8_0, deferred8_1, 1);
    }
}

/**
 * The column span just outside a horizontal window that can still show text
 * inside it, as `{"left":c|null,"right":c|null}`.
 *
 * Long text spills across **empty** neighbours, so at most one cell per row
 * on each side can be showing text inside the window: the nearest populated
 * one. Everything between that cell and the window is empty by definition, so
 * one extra `session_cells` call per side fetches exactly the owners and
 * nothing else — which is why this returns a span rather than a list of
 * addresses, and why the cost does not grow with the number of visible rows.
 *
 * The host draws only the cells it asks for, and it asks for the visible
 * window — so a label in column B spilling across C..N vanished the moment B
 * scrolled off the left, taking the visible half of the text with it. Excel
 * keeps drawing it.
 *
 * Both sides, because a right-aligned cell spills *leftwards*: a label off the
 * right edge reaches back into the window.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 * @param {number} c0
 * @param {number} c1
 * @returns {string}
 */
export function session_spill_owners(sheet, r02, r12, c0, c1) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_spill_owners(retptr, sheet, r02, r12, c0, c1);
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
 * A sheet's tab color as an `RRGGBB` hex string, or `""` if uncolored.
 * @param {number} sheet
 * @returns {string}
 */
export function session_tab_color(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_tab_color(retptr, sheet);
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
 * The table covering a cell as JSON, or `null` — drives the UI's state.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_table_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_table_at(retptr, sheet, row, col);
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
 * Grow the table that a newly-typed cell sits directly below or beside.
 *
 * Typing in the row under a table extends it, which is the behaviour that
 * makes a table worth having: the range, the banding and every structured
 * reference follow the data instead of needing to be re-pointed by hand.
 *
 * A no-op unless the cell is exactly one row below, or one column right of,
 * a table — growing on anything further away would swallow unrelated data.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 */
export function session_table_autoexpand(sheet, row, col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_table_autoexpand(retptr, sheet, row, col);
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
 * The colours a style name resolves to, as JSON — what the style picker
 * paints its swatches with, so the preview and the grid cannot disagree.
 * @param {string} style
 * @returns {string}
 */
export function session_table_style_preview(style) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(style, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_table_style_preview(retptr, ptr0, len0);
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
 * Turn a table's totals row on or off, growing or shrinking its range.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {boolean} on
 */
export function session_table_totals(sheet, row, col, on) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_table_totals(retptr, sheet, row, col, on);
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
 * Every table on a sheet, for painting bands and header buttons in one pass.
 * @param {number} sheet
 * @returns {string}
 */
export function session_tables(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_tables(retptr, sheet);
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
 * Toggle bold across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_bold(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_bold(retptr, sheet, r02, c0, r12, c1);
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
 * Toggle a full thin box border across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_border(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_border(retptr, sheet, r02, c0, r12, c1);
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
 * Toggle italic across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_italic(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_italic(retptr, sheet, r02, c0, r12, c1);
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
 * Collapse or expand the group whose summary line is `index`.
 * @param {number} sheet
 * @param {number} index
 * @param {boolean} columns
 */
export function session_toggle_outline(sheet, index, columns) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_outline(retptr, sheet, index, columns);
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
 * Add or remove a manual page break before `row` and/or before `col`.
 *
 * Excel's "Insert Page Break" on a cell inserts both at once; on a whole-row
 * or whole-column selection it inserts only the one that makes sense. Passing
 * a `u32::MAX` for either axis skips it, which is how the host says "rows
 * only". A break already there is removed, so the command is a toggle.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 */
export function session_toggle_page_break(sheet, row, col) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_page_break(retptr, sheet, row, col);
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
 * Toggle strikethrough across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_strike(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_strike(retptr, sheet, r02, c0, r12, c1);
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
 * Toggle underline across a range (one undo step).
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_underline(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_underline(retptr, sheet, r02, c0, r12, c1);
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
 * Toggle subscript or superscript across a range (one undo step).
 *
 * `which` is `"superscript"` or `"subscript"`; anything else clears it. The
 * two are mutually exclusive in OOXML — one `vertAlign` per font — so setting
 * one replaces the other rather than stacking.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 * @param {string} which
 */
export function session_toggle_vert_align(sheet, r02, c0, r12, c1, which) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +r02;
        const val4 = +c0;
        const val5 = +r12;
        const val6 = +c1;
        const ptr0 = passStringToWasm0(which, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_toggle_vert_align(retptr, val2, val3, val4, val5, val6, ptr0, len0);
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
 * Toggle wrap on a range (the toolbar button). Prefer
 * [`session_set_text_overflow`] when setting an explicit mode.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_toggle_wrap(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_toggle_wrap(retptr, sheet, r02, c0, r12, c1);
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
 * The totals-row function on each column of the table under a cell, as a JSON
 * array of names (empty string where a column has none).
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_totals_functions(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_totals_functions(retptr, sheet, row, col);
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
 * The cells a formula reads (`deps=false`) or the formulas that read this cell
 * (`deps=true`), as JSON `[{s,r0,c0,r1,c1}]` — blocks, since a range precedent
 * is one arrow, not one per cell.
 *
 * Precedents come from the same walk the recalculator uses for its dirty set,
 * so a traced arrow can never point somewhere recalculation would not follow.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {boolean} deps
 * @returns {string}
 */
export function session_trace(sheet, row, col, deps) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_trace(retptr, sheet, row, col, deps);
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
 * Start sending the session's workbook; returns how many items (formulas
 * plus cells) the parts will carry, for a progress bar.
 *
 * Sends a **copy**: the session stays in use while the parts go out, and an
 * edit made meanwhile must be either wholly in the file or not in it at all.
 * A transfer already under way is abandoned.
 *
 * # Errors
 *
 * If there is no session.
 * @returns {number}
 */
export function session_transfer_begin() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_transfer_begin(retptr);
        var r0 = getDataViewMemory0().getFloat64(retptr + 8 * 0, true);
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
 * Abandon the outgoing transfer, if any, and free its copy.
 */
export function session_transfer_cancel() {
    wasm.session_transfer_cancel();
}

/**
 * The next part of the transfer [`session_transfer_begin`] started, holding
 * at most `max_items` formulas or cells — or an **empty** array once the
 * last part has been returned, which also ends the transfer.
 *
 * # Errors
 *
 * If no transfer is under way, or a part cannot be serialised.
 * @param {number} max_items
 * @returns {Uint8Array}
 */
export function session_transfer_next(max_items) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_transfer_next(retptr, max_items);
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
 * Formulas plus cells sent so far by the current transfer.
 * @returns {number}
 */
export function session_transfer_sent() {
    const ret = wasm.session_transfer_sent();
    return ret;
}

/**
 * Undo the last edit.
 */
export function session_undo() {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_undo(retptr);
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
 * What undo would reverse, for a menu label, or empty when there is nothing.
 * @returns {string}
 */
export function session_undo_label() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_undo_label(retptr);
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
 * A mark for [`session_group_undo_since`], taken before the edits of one
 * gesture; `-1` with no session.
 * @returns {number}
 */
export function session_undo_mark() {
    const ret = wasm.session_undo_mark();
    return ret;
}

/**
 * Lift lines `a..=b` one level out, dropping them from the outline at zero.
 * @param {number} sheet
 * @param {number} a
 * @param {number} b
 * @param {boolean} columns
 */
export function session_ungroup(sheet, a, b, columns) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_ungroup(retptr, sheet, a, b, columns);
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
 * Unhide any hidden columns in `c0..=c1`.
 * @param {number} sheet
 * @param {number} c0
 * @param {number} c1
 */
export function session_unhide_cols(sheet, c0, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_unhide_cols(retptr, sheet, c0, c1);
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
 * Unhide any hidden rows in `r0..=r1`.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} r12
 */
export function session_unhide_rows(sheet, r02, r12) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_unhide_rows(retptr, sheet, r02, r12);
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
 * Remove any merges intersecting a range.
 * @param {number} sheet
 * @param {number} r02
 * @param {number} c0
 * @param {number} r12
 * @param {number} c1
 */
export function session_unmerge_cells(sheet, r02, c0, r12, c1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_unmerge_cells(retptr, sheet, r02, c0, r12, c1);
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
 * Excel's Unprotect Sheet: refuses, in Excel's words, a password that does
 * not match the sheet's hash (legacy or SHA-512); a sheet without one
 * unprotects whatever is given.
 * @param {number} index
 * @param {string} password
 */
export function session_unprotect_sheet(index, password) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +index;
        const ptr0 = passStringToWasm0(password, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_unprotect_sheet(retptr, val2, ptr0, len0);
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
 * The used bounds of a sheet as JSON `{ "rows": n, "cols": n }` (counts).
 * @param {number} sheet
 * @returns {string}
 */
export function session_used_bounds(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_used_bounds(retptr, sheet);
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
 * The dropdown values for the validation covering `(row, col)` as a JSON array,
 * or `null` if the cell has no list validation.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_validation_at(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_validation_at(retptr, sheet, row, col);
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
 * Why `input` is not allowed in `(row, col)`, or an empty string if it is.
 *
 * A dropdown that accepts anything typed over it is not a validation — it is a
 * suggestion. The host calls this before committing an edit and refuses the
 * commit with the returned message, which is how Excel behaves (and, like
 * Excel, only for typed entry: fill and paste are not gated).
 *
 * An empty input always passes: clearing a cell is not entering a bad value.
 *
 * Returns `""` when the value is allowed, otherwise JSON
 * `{"style":"stop"|"warning"|"information","title":…,"text":…,"own":bool}`,
 * where `own` is whether `text` is the rule's own error message.
 *
 * The style matters and used to be dropped: only `stop` refuses the entry.
 * `warning` asks whether to keep it and `information` merely says so — turning
 * either into a hard block is a different rule from the one the author wrote,
 * and there is no way for the user to get past it.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @param {string} input
 * @returns {string}
 */
export function session_validation_error(sheet, row, col, input) {
    let deferred5_0;
    let deferred5_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const val2 = +sheet;
        const val3 = +row;
        const val4 = +col;
        const ptr0 = passStringToWasm0(input, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.session_validation_error(retptr, val2, val3, val4, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred5_0 = r0;
        deferred5_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export3(deferred5_0, deferred5_1, 1);
    }
}

/**
 * The **whole** rule covering a cell, as JSON, or `""` when the cell has no
 * rule. The panel loads this so reopening Data ▸ Validation shows what is
 * already set instead of an empty dialog.
 *
 * `{kind, operator, formula1, formula2, values, allowBlank, style, errorTitle,
 * errorText, promptTitle, promptText, hideDropdown}`.
 *
 * **`kind` and `operator` are the OOXML tokens**, the same spelling
 * `session_set_validation` takes, so the panel can hand back what it was given
 * without a translation table in the middle — one of those is one place for the
 * two halves to disagree. `formula1`/`formula2` are the operands verbatim.
 *
 * **A list rule's source is `values` *or* `formula1`, never both**, and the
 * dialog needs the distinction: a literal list fills the options box, a range
 * fills the source box. [`session_validation_at`] is not a substitute — it
 * resolves the source down to the options the *cell's* dropdown shows, and
 * deliberately answers `null` for a rule with `hide_dropdown` set or one whose
 * range resolves to nothing. Both of those are rules the user can still open
 * and must still be able to see.
 *
 * The empty string, not an object of defaults, when there is no rule: a `none`
 * rule the author never set is indistinguishable in the dialog from one they
 * did.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_validation_messages(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_validation_messages(retptr, sheet, row, col);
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
 * The input hint on a cell — Excel's "Input Message" — as JSON
 * `{"title":…,"text":…}`, or `""` where the cell has none.
 *
 * Shown when the cell is selected, which is the whole point of it: a rule that
 * only speaks up after you have typed something wrong explains the constraint
 * too late.
 * @param {number} sheet
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function session_validation_prompt(sheet, row, col) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_validation_prompt(retptr, sheet, row, col);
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
 * The decoded VBA project as JSON:
 *
 * `{"present":bool, "error":string|null, "name":string, "codePage":number,
 *   "codePageSupported":bool,
 *   "modules":[{"name","kind","source":string|null,"error":string|null}]}`
 *
 * `kind` is `standard`, `class`, `document` or `designer`. A project that
 * will not decode has `error` set and no modules; a module that will not
 * decode has its own `error` and a null `source`, and the others still read.
 * Every key is always present.
 * @returns {string}
 */
export function session_vba_modules() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_vba_modules(retptr);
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
 * Put a version back exactly as it was, from the host's store.
 *
 * The id, kind, name, capture time and revision all come back with it: a
 * restored history whose ids were renumbered would be a different history, and
 * the id is what the panel and `restore_version` address a version by.
 *
 * Adding an id the store already holds replaces it rather than duplicating,
 * so a host that loads twice — a double `initVersions`, a reconnect — does not
 * end up showing everything twice.
 *
 * # Errors
 *
 * If there is no session, or the metadata is not a version.
 * @param {string} meta
 * @param {Uint8Array | number[]} bytes
 */
export function session_version_add(meta, bytes) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(meta, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(bytes, wasm.__wbindgen_export);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_export3(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_export3(ptr0, len0 * 1, 1); }
            throw e;
        }
        wasm.session_version_add(retptr, ptr0, len0, ptr1, len1);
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
 * One version's snapshot bytes, for the host to write to its own store.
 *
 * # Errors
 *
 * If there is no session, or no version with that id.
 * @param {number} id
 * @returns {Uint8Array}
 */
export function session_version_bytes(id) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_version_bytes(retptr, id);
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
 * Every version a user should see, newest first.
 *
 * Hidden entries are omitted — hiding is the user asking not to see one, and
 * the bytes stay so that unhiding is free. A host that wants the hidden ones
 * too is asking a different question and does not have a binding for it yet.
 *
 * `bytes` is the **uncompressed** size, which is what the retention arithmetic
 * uses; see `SAVE-13` for why compression is the host's to do.
 * @returns {string}
 */
export function session_versions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_versions(retptr);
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
 * Total bytes the store holds, for a host that wants to show a budget.
 * @returns {number}
 */
export function session_versions_bytes() {
    const ret = wasm.session_versions_bytes();
    return ret;
}

/**
 * Every version's metadata, **including hidden ones**, oldest first.
 *
 * Deliberately not [`session_versions`], which omits hidden entries because a
 * panel should not show them. Persistence is a different question: hiding is a
 * display choice the user made and losing it on reload would un-hide
 * everything they had tidied away.
 * @returns {string}
 */
export function session_versions_manifest() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_versions_manifest(retptr);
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
 * A sheet's display switches as JSON `{formulas, zeros}`.
 *
 * Both were imported, exported and never shown: a file saved with "show
 * formulas" on opened displaying results, and saved back claiming otherwise.
 *
 * `rightToLeft` is deliberately not here. It is modelled and round-trips, but
 * the canvas lays columns out left to right, so a switch for it would change
 * the file and nothing on screen.
 * @param {number} sheet
 * @returns {string}
 */
export function session_view_options(sheet) {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.session_view_options(retptr, sheet);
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
 * What the volatile clock currently reads, for a host that wants to check.
 * @returns {number}
 */
export function session_volatile_now() {
    const ret = wasm.session_volatile_now();
    return ret;
}

/**
 * Set the region Han characters in a Latin-font cell default to — Excel's
 * equivalent is the system locale. Accepts `jp`/`sc`/`tc`/`kr` or a language
 * tag (`ja`, `zh-CN`, `zh-TW`, `ko`). Returns whether it was understood; an
 * unknown value leaves the default as it was.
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
 * A sheet name as it is written before the `!` of a reference: bare when it
 * is a plain identifier nothing else can be read as, else in single quotes
 * with any quote inside doubled — `Sheet1`, `'My Sheet'`, `'A1'`, `'R1C1'`,
 * `'2024'` (XL-UX-166).
 *
 * **The formula printer's rule, not a copy of it.** The answer is read off
 * `CellReference`'s own `Display`, so the editor's dialogs, the name box, a
 * reference picked while typing and a chart's series all quote exactly as a
 * printed formula does. The webapp had five private copies of this rule and
 * every one left a sheet named `A1` bare, so Go To wrote `A1!$B$2` — which
 * reads as a different reference.
 * @param {string} name
 * @returns {string}
 */
export function sheet_name_quoted(name) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(name, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.sheet_name_quoted(retptr, ptr0, len0);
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
 * The workbook's theme colours as a JSON array of `RRGGBB`, in OOXML slot
 * order, or the stock Office scheme when the package carried no theme part.
 *
 * A colour picker that offers "theme colours" has to offer *this file's*
 * theme; the stock ten would be a plausible-looking lie about a workbook that
 * uses its own scheme.
 * @returns {string}
 */
export function theme_colors() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.theme_colors(retptr);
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
 * Validate a formula string (with or without the leading `=`). Returns `""`
 * when it parses, otherwise a human-readable parse error. Non-formula input
 * (no leading `=`) is always valid.
 * @param {string} text
 * @returns {string}
 */
export function validate_formula(text) {
    let deferred2_0;
    let deferred2_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.validate_formula(retptr, ptr0, len0);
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
 * The engine version string.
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
 * The extensions this build can **write**, as a JSON array of `".ext"`
 * strings.
 *
 * What a "Save a copy as…" menu should offer, and deliberately **not**
 * [`openable_extensions`] under another name: the two lists differ, and the
 * difference is not a rounding error. `.tab` opens — it is one of the names
 * the TAB delimiter answers to — but the format it names calls itself `tsv`,
 * so a file saved as `.tab` would be a file this engine wrote under a name it
 * does not use. The filter is exactly that: keep `ext` only where the format
 * it names would write itself back under the same `ext`.
 *
 * Pair with [`format_content_type`] for the MIME type and
 * [`session_save_loss_for`] for what the format costs, then
 * [`session_save_as`] for the bytes.
 * @returns {string}
 */
export function writable_extensions() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16) >>> 0;
        wasm.writable_extensions(retptr);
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
        __wbg_now_6e54e3f06253662e: function() {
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
        "./casual_calc_wasm_bg.js": import0,
    };
}

function addToExternrefTable0(obj) {
    const idx = wasm.__wbindgen_export5();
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
        module_or_path = new URL('casual_calc_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
