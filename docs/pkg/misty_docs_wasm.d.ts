/* tslint:disable */
/* eslint-disable */

/**
 * A caret position returned by navigation (no edit): node id + byte offset.
 */
export class Caret {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The caret's paragraph node id (32-hex string).
     */
    readonly node: string;
    /**
     * The caret's byte offset within the node.
     */
    readonly offset: number;
}

/**
 * The normalised rectangle of a table-cell selection, for the frontend: the grid
 * rectangle, how many cells are in it, whether it had to grow around a merged
 * cell, and — when it could not be produced — the reason, so a refusal is
 * sayable rather than silent.
 */
export class CellRangeInfo {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Cells in the rectangle, counting a merged cell once — so a 1 here means
     * merging is unavailable and the reason is *"Select two or more cells before
     * merging"*.
     */
    readonly cells: number;
    /**
     * Grid columns covered.
     */
    readonly columnCount: number;
    /**
     * Whether the rectangle grew past the dragged cells to contain a merged cell.
     * The UI says so rather than appearing to select more than was dragged.
     */
    readonly expanded: boolean;
    /**
     * First GRID column, inclusive — not a cell index.
     */
    readonly firstColumn: number;
    /**
     * First row index, inclusive.
     */
    readonly firstRow: number;
    /**
     * Whether a rectangle was produced. `false` carries a [`reason`](Self::reason).
     */
    readonly found: boolean;
    /**
     * Last GRID column, inclusive — not a cell index.
     */
    readonly lastColumn: number;
    /**
     * Last row index, inclusive.
     */
    readonly lastRow: number;
    /**
     * The stable code for [`reason`](Self::reason), for a host that routes it
     * through its own catalogue so a non-English reader gets the specific
     * reason rather than a generic one. `""` when there is none.
     */
    readonly reasonCode: string;
    /**
     * Why no rectangle was produced, as a sentence for the reader; `""` when
     * [`found`](Self::found).
     */
    readonly reason: string;
    /**
     * Rows covered.
     */
    readonly rowCount: number;
    /**
     * The table the rectangle is in, or `""`.
     */
    readonly table: string;
}

/**
 * A model-owned contiguous text range for one table cell.
 */
export class CellTextRange {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly endNode: string;
    readonly endOffset: number;
    readonly found: boolean;
    readonly startNode: string;
    readonly startOffset: number;
}

/**
 * Document statistics for the status footer.
 */
export class DocStats {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Character count excluding whitespace (Word's "Characters (no spaces)").
     */
    readonly characters: number;
    /**
     * Character count including spaces (Word's "Characters (with spaces)").
     */
    readonly charactersWithSpaces: number;
    /**
     * Page count.
     */
    readonly pages: number;
    /**
     * Paragraph count (body + table cells + content controls).
     */
    readonly paragraphs: number;
    /**
     * Whitespace-delimited word count across every paragraph.
     */
    readonly words: number;
}

/**
 * The result of an edit: the new caret, the revision, the page count, and the
 * **dirty page indices** (0-based) whose layout changed — the only pages the
 * frontend must re-raster.
 */
export class EditResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The selection anchor's node id: the caret's own node unless this edit
     * hands back a range (an Undo re-selecting restored text, `docs/109` UX-074).
     */
    readonly anchorNode: string;
    /**
     * The selection anchor's byte offset; equal to [`Self::offset`] when the
     * result is a collapsed caret.
     */
    readonly anchorOffset: number;
    /**
     * The 0-based indices of pages whose layout changed — re-raster only these.
     */
    readonly dirtyPages: Uint32Array;
    /**
     * The caret anchor node id (32-hex string).
     */
    readonly node: string;
    /**
     * The caret byte offset within the node.
     */
    readonly offset: number;
    /**
     * The page count after the edit (so the frontend can add/remove pages).
     */
    readonly pageCount: number;
    /**
     * Families of content this edit could not carry faithfully, as stable keys
     * (`bookmark`, `comment`, `note`, `fieldRange`, `trackedMove`) — empty when
     * nothing was degraded.
     *
     * The host maps each key to its own localized noun phrase and **must say
     * something**: a structured paste that quietly drops a comment anchor is the
     * silent loss `AGENTS.md` forbids. `misty_docs_edit::clone` documents why each
     * family cannot be duplicated inside one document.
     */
    readonly pasteLoss: string[];
    /**
     * The object this edit placed for the host to select (a dragged copy), or
     * `""` when it placed none.
     */
    readonly placedObject: string;
    /**
     * The model revision after the edit.
     */
    readonly revision: number;
}

/**
 * The uniform run-format state of a selection (each `true` only when every
 * covered run sets that toggle) — for a formatting toolbar.
 */
export class Format {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Bold state: 0 off, 1 on, 2 mixed.
     */
    readonly boldState: number;
    /**
     * Every covered run is bold.
     */
    readonly bold: boolean;
    /**
     * Italic state: 0 off, 1 on, 2 mixed.
     */
    readonly italicState: number;
    /**
     * Every covered run is italic.
     */
    readonly italic: boolean;
    /**
     * Strike-through state: 0 off, 1 on, 2 mixed.
     */
    readonly strikeState: number;
    /**
     * Every covered run is struck through.
     */
    readonly strike: boolean;
    /**
     * Underline state: 0 off, 1 on, 2 mixed.
     */
    readonly underlineState: number;
    /**
     * Every covered run is underlined.
     */
    readonly underline: boolean;
}

/**
 * The model anchor a point resolved to (doc 58 §2 `TextCaret`/`Outside`): a
 * `NodeId` (32-hex string), a node-relative UTF-8 byte offset, and whether the
 * point was inside content or snapped in from outside.
 */
export class HitPayload {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The anchor node id (32-hex string; compare/pass back, never arithmetic).
     */
    readonly node: string;
    /**
     * The node-relative UTF-8 byte offset.
     */
    readonly offset: number;
    /**
     * `"content"` (inside a line) or `"outside"` (snapped from a margin).
     */
    readonly zone: string;
}

/**
 * A paragraph's indentation (twips), for the ruler markers.
 */
export class Indents {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Right (end) indent in twips.
     */
    readonly endTwip: number;
    /**
     * First-line indent in twips (relative to the left indent).
     */
    readonly firstLineTwip: number;
    /**
     * Hanging indent in twips (mutually exclusive with first-line).
     */
    readonly hangingTwip: number;
    /**
     * Left (start) indent in twips.
     */
    readonly startTwip: number;
}

/**
 * A hyperlink resolved at a page-local point. The runtime reports both the
 * authored target and, for internal links, the resolved bookmark caret/page;
 * the embedding host decides whether and how navigation is allowed.
 */
export class LinkHit {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Internal bookmark name, or empty for an external target.
     */
    readonly anchor: string;
    /**
     * Paragraph node ending the linked range (currently identical to startNode).
     */
    readonly endNode: string;
    /**
     * End byte offset of the linked range.
     */
    readonly endOffset: number;
    /**
     * `"external"` or `"internal"`.
     */
    readonly kind: string;
    /**
     * Paragraph node containing the linked range.
     */
    readonly startNode: string;
    /**
     * Start byte offset of the linked range.
     */
    readonly startOffset: number;
    /**
     * Resolved internal-bookmark paragraph node, or empty if unresolved/external.
     */
    readonly targetNode: string;
    /**
     * Resolved internal-bookmark byte offset.
     */
    readonly targetOffset: number;
    /**
     * Resolved internal-bookmark 1-based page, or 0 if unresolved/external.
     */
    readonly targetPage: number;
    /**
     * Optional authored screen tip (empty when absent).
     */
    readonly tooltip: string;
    /**
     * External target URL, or empty for an internal target.
     */
    readonly url: string;
}

/**
 * A selectable object resolved at a page-local point (docs/85 §3.1): its model
 * `NodeId` (32-hex), an `ObjectKind`-style tag, the 1-based page, placed rect
 * `[page, x, y, w, h]` in twips, and structural capability truth.
 */
export class ObjectHitPayload {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Whether this reference's root owns a floating anchor. For a group-of-one,
     * `subject` remains the leaf while movement and wrapping target `root`.
     */
    readonly anchored: boolean;
    /**
     * Whether this exact node owns mutable alternative-text metadata.
     */
    readonly canAltText: boolean;
    /**
     * Whether this exact node owns a mutable picture crop rectangle.
     */
    readonly canCrop: boolean;
    /**
     * Whether this reference's root can be deleted with an exact inverse.
     */
    readonly canDelete: boolean;
    /**
     * Whether this exact node contains an editable text-box surface.
     */
    readonly canEditText: boolean;
    /**
     * Whether this exact node owns mutable shape fill properties.
     */
    readonly canFill: boolean;
    /**
     * Whether this object sits directly in the text and can be dragged to
     * another place in it (`moveInlineObject`, `docs/109` UX-OB-02).
     */
    readonly canMoveInText: boolean;
    /**
     * Whether this reference's root owns a movable anchor position.
     */
    readonly canMove: boolean;
    /**
     * Whether this reference supports an exact, undoable extent mutation.
     */
    readonly canResize: boolean;
    /**
     * Whether this reference models an `a:xfrm` rotation that the layout paints,
     * so a rotation handle on it would change something the user can see.
     */
    readonly canRotate: boolean;
    /**
     * Whether this exact node owns mutable shape stroke properties.
     */
    readonly canStroke: boolean;
    /**
     * Whether this reference's root owns a mutable text-wrapping mode.
     */
    readonly canWrap: boolean;
    /**
     * Why each unavailable capability is unavailable, as a JSON object mapping
     * the capability's own name to a marked refusal
     * (`refused: <sentence>\u{1f}<code>`) — the exact string
     * `webapp/src/edit_errors.mjs` already renders verbatim, so the host reads a
     * reason with `editRefusalMessage({ message: reasons.canMove })` and needs
     * no catalogue of its own.
     *
     * Only the `false` ones appear: a capability that is available has nothing
     * to explain, and publishing a reason for it would invite a host to show one.
     * A JSON string rather than ten getters because the set is open — a
     * capability added to the engine must reach the host without the host
     * shipping a new field — and because `wasm_bindgen` cannot hand back a map.
     *
     * See `capability_refusals` for why a `false` had to learn to explain
     * itself at all. (Plain code text, not a link: it is private, and a public
     * doc comment that links to a private item fails the `cargo doc` gate —
     * `SKILL` §3's third trap.)
     */
    readonly capabilityReasons: string;
    /**
     * The object kind: `"image"`, `"textbox"`, or `"shape"` (docs/85 `ObjectKind`).
     */
    readonly kind: string;
    /**
     * Whether a resize of this reference's root must keep its aspect ratio:
     * DrawingML's `noChangeAspect` on the object's frame or on the object, as
     * the file (or this editor's own insert, which writes Word's lock) states it
     * (`Definitions::locks_aspect_ratio`, `docs/109` FID-AT-09).
     *
     * This is Word's "Lock aspect ratio", and Word honours it both ways: a
     * corner drag of a locked object keeps its proportions, and a corner drag of
     * an unlocked one — a picture whose file states no lock included — does not
     * unless Shift is held. An ABSENT flag is therefore unlocked, whatever the
     * kind: that is how Word reads the same file.
     */
    readonly locksAspectRatio: boolean;
    /**
     * Compatibility alias for [`subject`](Self::subject).
     */
    readonly node: string;
    /**
     * The 1-based page the object sits on.
     */
    readonly page: number;
    /**
     * The bounded child-index path from `root` to `subject`.
     */
    readonly path: Uint32Array;
    /**
     * The placed rect `[page, xTwip, yTwip, wTwip, hTwip]` (page-local).
     */
    readonly rect: Int32Array;
    /**
     * The removable/movable top-level object carrier (32-hex string).
     */
    readonly root: string;
    /**
     * The exact leaf whose kind-specific properties or text are edited.
     */
    readonly subject: string;
    /**
     * The owning document story. Object selection is body-only in this slice.
     */
    readonly surface: string;
}

/**
 * A rasterized page: RGBA8888 premultiplied pixels plus their device dimensions
 * (doc 57 §5.1). Blit with `new ImageData(rgba, widthPx, heightPx)`.
 */
export class PageBitmap {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Bitmap height in device pixels.
     */
    readonly heightPx: number;
    /**
     * The premultiplied RGBA8888 pixels, row-major, as a `Uint8ClampedArray` —
     * the exact backing an `ImageData` takes. Copies out of the surface.
     */
    readonly rgba: Uint8ClampedArray;
    /**
     * Bitmap width in device pixels.
     */
    readonly widthPx: number;
}

/**
 * A page box size in twips (doc 57 §4.2).
 */
export class PageSize {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Page box height in twips (1/1440 in).
     */
    readonly heightTwip: number;
    /**
     * Page box width in twips (1/1440 in).
     */
    readonly widthTwip: number;
}

/**
 * A paragraph's line-and-page-break flags, for the paragraph-properties inspector.
 */
export class ParagraphFlags {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Keep all lines of this paragraph on one page (`w:keepLines`).
     */
    readonly keepLines: boolean;
    /**
     * Keep this paragraph on the same page as the next (`w:keepNext`).
     */
    readonly keepNext: boolean;
    /**
     * Force a page break before this paragraph (`w:pageBreakBefore`).
     */
    readonly pageBreakBefore: boolean;
}

/**
 * A paragraph's **effective** spacing, for the toolbar's line-&-paragraph-spacing
 * menu.
 *
 * Effective, not direct: real documents put spacing in a style (a Word document
 * whose body text is 1.15 lines says so once, in `Normal`), so reading
 * `w:pPr/w:spacing` off the paragraph answers "nothing set" for almost every
 * paragraph the user will ever click in. The menu then ticks no preset and the
 * value box has nothing to show. The three `*FromStyle` flags keep the
 * distinction the direct read used to carry: the value is real either way, and
 * the flag says whether the paragraph wrote it or inherited it — so a host can
 * still offer "clear the direct override" without guessing.
 */
export class ParagraphSpacing {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Whether `afterTwip` comes from the style cascade rather than from the
     * paragraph's own `w:pPr` (false when unset everywhere).
     */
    readonly afterFromStyle: boolean;
    /**
     * Space after the paragraph in twips, or `-1` when unset.
     */
    readonly afterTwip: number;
    /**
     * Whether `beforeTwip` comes from the style cascade rather than from the
     * paragraph's own `w:pPr` (false when unset everywhere).
     */
    readonly beforeFromStyle: boolean;
    /**
     * Space before the paragraph in twips, or `-1` when unset.
     */
    readonly beforeTwip: number;
    /**
     * Whether the line spacing (`linePercent`/`lineRule`/`lineTwip`) comes from
     * the style cascade rather than from the paragraph's own `w:pPr` (false when
     * unset everywhere).
     */
    readonly lineFromStyle: boolean;
    /**
     * Line-spacing percentage for the `auto` rule (0 when unset or a fixed rule).
     */
    readonly linePercent: number;
    /**
     * Line rule: `0` auto (percent), `1` atLeast, `2` exact (twips).
     */
    readonly lineRule: number;
    /**
     * Fixed line height in twips for the atLeast/exact rules (0 for auto).
     */
    readonly lineTwip: number;
}

/**
 * Uniform paragraph properties over every paragraph touched by a selection.
 *
 * Values carry explicit mixed flags so the host never has to infer
 * disagreement from a sentinel. Boolean states are 0=off, 1=on, 2=mixed.
 */
export class ParagraphState {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly afterMixed: boolean;
    readonly afterTwip: number;
    readonly alignmentMixed: boolean;
    readonly alignment: string;
    readonly beforeMixed: boolean;
    readonly beforeTwip: number;
    /**
     * top=1, bottom=2, start=4, end=8.
     */
    readonly borderEdges: number;
    readonly bordersMixed: boolean;
    readonly count: number;
    readonly endMixed: boolean;
    readonly endTwip: number;
    readonly firstLineMixed: boolean;
    readonly firstLineTwip: number;
    readonly hangingMixed: boolean;
    readonly hangingTwip: number;
    readonly keepLinesState: number;
    readonly keepNextState: number;
    readonly lineMixed: boolean;
    readonly linePercent: number;
    readonly pageBreakBeforeState: number;
    readonly shadingMixed: boolean;
    /**
     * Packed `0xRRGGBB`, or `-1` when uniformly unset.
     */
    readonly shading: number;
    readonly startMixed: boolean;
    readonly startTwip: number;
    readonly styleMixed: boolean;
    readonly style: string;
}

/**
 * A pasted picture: PNG bytes plus their pixel size and the resolution they were
 * painted at, so the host can size the picture at its true physical size
 * (`widthPx * 96 / dpi` CSS pixels).
 */
export class PictureRaster {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The resolution the picture was painted at, in device pixels per inch.
     */
    readonly dpi: number;
    /**
     * Height in device pixels.
     */
    readonly heightPx: number;
    /**
     * The PNG bytes.
     */
    readonly png: Uint8Array;
    /**
     * Width in device pixels.
     */
    readonly widthPx: number;
}

/**
 * A page's ruler geometry (twips).
 */
export class RulerGeometry {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Right (end) margin in twips.
     */
    readonly marginEndTwip: number;
    /**
     * Left (start) margin in twips.
     */
    readonly marginStartTwip: number;
    /**
     * Page width in twips.
     */
    readonly widthTwip: number;
}

/**
 * The uniform run styling of a selection, for reflecting current values in the
 * toolbar. Values and explicit mixed flags are separate so a uniformly unset
 * property is never conflated with disagreement across the selection.
 */
export class RunStyle {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Whether the selection contains more than one effective text color.
     */
    readonly colorMixed: boolean;
    /**
     * Common text color as `#rrggbb` (empty if mixed/unset or a theme color).
     */
    readonly color: string;
    /**
     * Whether the selection contains more than one effective font family.
     */
    readonly fontMixed: boolean;
    /**
     * Common font family (empty if mixed/unset).
     */
    readonly font: string;
    /**
     * Whether the selection contains more than one effective highlight value.
     */
    readonly highlightMixed: boolean;
    /**
     * Common highlight name, `"none"` when uniformly clear, or empty when mixed.
     */
    readonly highlight: string;
    /**
     * Whether the selection contains more than one effective font size.
     */
    readonly sizeMixed: boolean;
    /**
     * Common font size in points (0 if mixed/unset).
     */
    readonly sizePoints: number;
    /**
     * Every covered run is subscript.
     */
    readonly subscript: boolean;
    /**
     * Every covered run is superscript.
     */
    readonly superscript: boolean;
    /**
     * Whether the selection contains more than one effective underline color.
     */
    readonly underlineColorMixed: boolean;
    /**
     * Common explicit underline color as `#rrggbb`; empty means automatic/text
     * color, or mixed when [`underline_color_mixed`](Self::underline_color_mixed)
     * is true.
     */
    readonly underlineColor: string;
    /**
     * Whether the selection contains more than one effective underline style.
     */
    readonly underlineStyleMixed: boolean;
    /**
     * Common underline line style (`single`, `double`, `thick`, `dotted`,
     * `dashed`, `dotDash`, `wavy`, or `words`), or empty when mixed/unset.
     */
    readonly underlineStyle: string;
    /**
     * Whether the selection mixes baseline, superscript, or subscript.
     */
    readonly verticalAlignMixed: boolean;
    /**
     * Common vertical alignment: `super`, `sub`, `baseline`, or empty when mixed.
     */
    readonly verticalAlign: string;
}

/**
 * A position resolved inside a page's running content: the same `NodeId` +
 * offset pair any body position uses, plus which band it came from. The
 * position needs no sub-document address because header, footer and note
 * content already live in the document's single id space.
 */
export class RunningHitPayload {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `"header"` or `"footer"`.
     */
    readonly band: string;
    /**
     * The anchor node id (32-hex string; compare/pass back, never arithmetic).
     */
    readonly node: string;
    /**
     * The node-relative UTF-8 byte offset.
     */
    readonly offset: number;
}

/**
 * Maps a highlight name (case-insensitive) to a [`HighlightColor`]; unknown
 * names fall back to `Yellow`, `"none"`/`""` clear the highlight.
 * Parses a `#rrggbb` (or `rrggbb`) hex color, or `None` if malformed.
 * What [`shapeFormat`](WasmDocument::shape_format) reports to the host: the
 * shape's own fill and outline, each `#rrggbb` or `undefined` for none.
 */
export class ShapeFormat {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The fill color, or `undefined` when the shape has no fill.
     */
    get fill(): string | undefined;
    /**
     * The fill color, or `undefined` when the shape has no fill.
     */
    set fill(value: string | null | undefined);
    /**
     * The start line end's token (`none` when bare), when it has an outline.
     */
    get headEnd(): string | undefined;
    /**
     * The start line end's token (`none` when bare), when it has an outline.
     */
    set headEnd(value: string | null | undefined);
    /**
     * The outline's dash token (`solid` when unpatterned), when it has an
     * outline — what Shape Outline ▸ Dashes checks (`docs/109` RM-30).
     */
    get outlineDash(): string | undefined;
    /**
     * The outline's dash token (`solid` when unpatterned), when it has an
     * outline — what Shape Outline ▸ Dashes checks (`docs/109` RM-30).
     */
    set outlineDash(value: string | null | undefined);
    /**
     * The outline width in EMU, when the shape has an outline. `f64` rather than
     * `i64` so JS receives a plain number: a `BigInt` cannot be handed straight
     * back to `setShapeOutline`, which is exactly what the host does with it.
     */
    get outlineWidthEmu(): number | undefined;
    /**
     * The outline width in EMU, when the shape has an outline. `f64` rather than
     * `i64` so JS receives a plain number: a `BigInt` cannot be handed straight
     * back to `setShapeOutline`, which is exactly what the host does with it.
     */
    set outlineWidthEmu(value: number | null | undefined);
    /**
     * The outline color, or `undefined` when the shape has no outline.
     */
    get outline(): string | undefined;
    /**
     * The outline color, or `undefined` when the shape has no outline.
     */
    set outline(value: string | null | undefined);
    /**
     * The end line end's token (`none` when bare), when it has an outline.
     */
    get tailEnd(): string | undefined;
    /**
     * The end line end's token (`none` when bare), when it has an outline.
     */
    set tailEnd(value: string | null | undefined);
}

/**
 * The resolved visual preview of a paragraph style — what a paragraph carrying
 * only that style renders with. The Styles gallery draws each card in its own
 * style from these fields (Word's Styles gallery).
 */
export class StylePreview {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The paragraph alignment: `start`, `center`, `end`, or `justify`.
     */
    readonly alignment: string;
    /**
     * Whether the style renders bold.
     */
    readonly bold: boolean;
    /**
     * The text color as `#rrggbb`, or empty for automatic/theme colors.
     */
    readonly color: string;
    /**
     * The requested (authored) font family — never a physical fallback. Empty
     * when the style is unknown.
     */
    readonly fontFamily: string;
    /**
     * Whether the style renders italic.
     */
    readonly italic: boolean;
    /**
     * The font size in points (0 when unknown/unset).
     */
    readonly sizePoints: number;
    /**
     * The spacing a paragraph carrying only this style renders with — the same
     * shape [`paragraphSpacing`](WasmDocument::paragraph_spacing) returns, so
     * the menu that ticks a preset for the caret can tick the same preset for a
     * style card without a second encoding.
     *
     * Every `*FromStyle` flag is false here: this *is* the style's value, so
     * "inherited from the style" is not a question the card can ask.
     */
    readonly spacing: ParagraphSpacing;
    /**
     * Whether the style renders underlined.
     */
    readonly underline: boolean;
}

/**
 * Current table context for editor table-selection and table-property controls.
 */
export class TableInfo {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly alignment: string;
    readonly caption: string;
    readonly cellMarginTwips: number;
    readonly cellSpacingTwips: number;
    readonly columnWidthTwips: number;
    readonly column: number;
    readonly columns: number;
    readonly description: string;
    readonly fixedLayout: boolean;
    readonly found: boolean;
    /**
     * The grid column the caret's cell starts at.
     *
     * [`column`](Self::column) is an index into the row's cells, and the two
     * differ the moment any earlier cell in the row carries `w:gridSpan`.
     */
    readonly gridColumn: number;
    readonly headerRow: boolean;
    /**
     * Grid columns the caret's merged region covers; 1 for an unmerged cell.
     */
    readonly mergeColumns: number;
    /**
     * Grid column of the top-left cell of the caret's merged region.
     */
    readonly mergeFirstColumn: number;
    /**
     * Row index of the top-left cell of the caret's merged region — where an
     * unmerge has to run from.
     */
    readonly mergeFirstRow: number;
    /**
     * Rows the caret's merged region covers; 1 for an unmerged cell.
     */
    readonly mergeRows: number;
    /**
     * Whether the caret's own cell is part of a merged region (`docs/141`
     * TBL-20).
     *
     * Not the same question as [`regular`](Self::regular), which is true of the
     * whole table and answers "does a merge exist ANYWHERE in it". Unmerge was
     * enabled off that whole-table answer, so it was offered on every cell of a
     * table with one merge in it and refused per cell on click — a control that
     * looks live and is not.
     */
    readonly merged: boolean;
    readonly regular: boolean;
    /**
     * The column boundaries of this table that no cell straddles, by the grid
     * column on their leading side — the boundaries a column-resize zone may
     * arm (`docs/141` TBL-20).
     *
     * A merged table used to disarm the resize zone entirely. Only a boundary a
     * single cell covers BOTH sides of is genuinely ambiguous; every other one
     * resizes exactly as it does in a regular table, and
     * `moveTableColumnBoundary` accepts precisely this set. It is a MODEL
     * answer, not a page one, so a table split across pages arms the same
     * boundaries on its continuation as on its first page — the residual case
     * where a merge on page two silently disarmed page one.
     */
    readonly resizableColumnBoundaries: Uint32Array;
    readonly rowHeightRule: string;
    readonly rowHeightTwips: number;
    readonly row: number;
    readonly rows: number;
    readonly tableIndentTwips: number;
    readonly tableWidthTwips: number;
    readonly table: string;
}

/**
 * A find result: either no match, or a same-node byte range that can become the
 * editor selection and feed replaceSelection.
 */
export class TextMatch {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly endNode: string;
    readonly endOffset: number;
    readonly found: boolean;
    readonly startNode: string;
    readonly startOffset: number;
}

/**
 * An open document: the imported model, its current pagination, and the shaper
 * (and its font registry) that produced it, plus the media bytes rendering needs.
 *
 * Held together because rendering must serve the faces the shaper actually
 * resolved during pagination — [`ParleyShaper::registry`] is only complete after
 * [`misty_docs_layout::document_layout::paginate_document`] has shaped every paragraph.
 */
export class WasmDocument {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The body's text that is hard to read against what is behind it, as a
     * JSON array of `{node, offset, text, foreground, background, ratio,
     * large}` — the accessibility checker's contrast rule (`docs/109` HF-064).
     * What is and is not graded is this module's comment. O(body inlines).
     */
    accessibilityContrastFindings(): string;
    /**
     * A WINDOW of the accessibility projection: at most `count` blocks starting
     * at `start`, plus the document's total block count so the host can report
     * position and rebuild the window as the caret moves.
     *
     * The whole-document projection is why a large document could not be opened
     * in a browser at all. Every block was serialized to JSON, marshalled across
     * the wasm boundary, parsed, and turned into a DOM node — for a 16,000
     * paragraph document that was 16,384 nodes and 87% of the open time (6.9 s
     * of 7.9 s), and a 65,000 paragraph one exhausted wasm32 memory and aborted
     * the module (`docs/104` HF-158). Page canvases were virtualized for exactly
     * this reason; the mirror never was.
     *
     * The returned JSON is `{ "total": n, "start": i, "blocks": [...] }`.
     */
    accessibilityTreeWindow(start: number, count: number): string;
    /**
     * The document's structure as a **read-only** JSON array of
     * `A11yBlockJson` nodes in document order — headings (with a 1-based
     * level), paragraphs, list items (with an `ordered` flag), and tables
     * (a grid of cell plain-text). A host renders this into an off-screen
     * ARIA tree so assistive technology can read the canvas document, which
     * otherwise exposes nothing to a screen reader (docs/67 row 9). The model
     * stays the source of truth: this is a projection, never an editing
     * surface (docs/67 Open Risks — "Accessibility bridges cannot become
     * hidden DOM editors"). Empty paragraphs are omitted as reading noise;
     * content controls flatten into their blocks; a paragraph inside a table
     * cell contributes to that cell's text, not a top-level node.
     *
     * A paragraph also contributes one `image` node per drawing it holds, so a
     * figure paragraph — which has no plain text at all, and which the
     * empty-text skip above used to drop whole — reaches the reader; the block
     * content of every text box it holds, a text box inside a DrawingML group
     * included (`109` HF-169); and one `checkbox` node per `w14:checkbox` form
     * control, with the role, the checked state and the name that control's
     * private-use glyph cannot carry (`docs/120`).
     */
    accessibilityTree(): string;
    /**
     * Returns the current host-supplied review identity as JSON
     * (`{"name":..., "initials":..., "id":...}`), or the JSON literal `null`
     * when no identity has been set (initial state, or after
     * `setActiveAuthor("")`).
     */
    activeAuthor(): string;
    /**
     * [`add_comment`](Self::add_comment) with `@` mentions (`docs/175` §7.3): `mentions` is a
     * JSON array of `{start, end, link?}`, offsets in UTF-16 code units of `text` — what the
     * composer measured — and each linked span becomes a hyperlink run to the directory
     * entry's link. A mention that cannot be placed exactly is refused, never guessed at.
     */
    addCommentMentioning(start_node: string, start: number, end_node: string, end: number, text: string, mentions: string, author?: string | null, initials?: string | null, date?: string | null): EditResult;
    /**
     * Creates a comment over a selection that may span multiple paragraphs.
     * The `CommentRangeStart` marker lands in `start_node` at `start`, the
     * `CommentRangeEnd` marker and the `CommentReference` in `end_node` at
     * `end`, all keyed to the same [`CommentId`]; when `start_node == end_node`
     * this is a single-paragraph span and behaves exactly as before. The
     * endpoints are expected in document order (the editor's `selectionEdge`).
     * The marker and definition changes are one undoable review transaction.
     */
    addComment(start_node: string, start: number, end_node: string, end: number, text: string, author?: string | null, initials?: string | null, date?: string | null): EditResult;
    /**
     * Marks every paragraph the selection `start..end` touches at contents
     * level `level` (1..=9) without restyling it, or — with `-1` — as "Do not
     * show in table of contents" (ONLYOFFICE's References ▸ Add text). One
     * undoable action. **O(document)** for the walks that find them.
     *
     * # Errors
     * A level outside -1 and 1..=9, a paragraph outside the body, or nothing
     * to change.
     */
    addParagraphsToContents(start_node: string, start_offset: number, end_node: string, end_offset: number, level: number): EditResult;
    /**
     * Word's Add Text / Edit Text on a shape: gives the shape `node` a text
     * body it keeps its geometry behind, as one undoable action. The returned
     * caret is the new body's paragraph, so the host focuses it and the user
     * types straight into the shape.
     *
     * OOXML has one element for both — a `wps:wsp` with a `wps:txbx` IS a
     * shape with text — so this is not a wrapper or an overlay: the shape
     * becomes a text-bearing shape, keeping its id, its preset, its
     * adjustment guides, its fill and its outline. A star stays a star and
     * gets words inside it.
     *
     * Calling it on a shape that already has text is a no-op reporting
     * success, so a host can bind it to a double-click without tracking
     * state.
     *
     * # Errors
     *
     * When `node` is not a shape inside a group, or when it is a FREEFORM
     * (`a:custGeom`) shape: `GroupTextBox` models no custom path, so giving
     * one text would silently flatten it to its bounding rectangle. It is
     * refused with that reason rather than quietly reshaped.
     *
     * **O(document), ONE walk.**
     */
    addTextToShape(node: string): EditResult;
    /**
     * Word's Next / Previous Footnote (or Endnote): the first reference of
     * `kind` after (`forward`) or before the caret at `node`/`offset`, as JSON
     * `{node, offset}`, or `null` when there is none that way. A caret outside
     * the body (in a header, or inside a note) starts from the document's top
     * going forward and its end going back. O(blocks).
     *
     * # Errors
     *
     * An unknown `kind`.
     */
    adjacentNote(kind: string, node: string, offset: number, forward: boolean): string;
    /**
     * Adjusts the left (start) indent by `delta_twips` (positive indents,
     * negative outdents, clamped at 0) over the selection's paragraphs.
     */
    adjustIndent(start_node: string, start_offset: number, end_node: string, end_offset: number, delta_twips: number): EditResult;
    /**
     * Promotes or demotes list paragraphs by one numbering level, preserving
     * their list instance. Non-list paragraphs are rejected so the host can
     * retain ordinary indentation behavior.
     */
    adjustListLevel(start_node: string, start_offset: number, end_node: string, end_offset: number, delta: number): EditResult;
    /**
     * Narrows this replica to the capabilities the room granted this participant —
     * `152` §10 Q4, the engine half.
     *
     * The host calls this after it has **verified** the grant, with the capability set that
     * came out of the verification. The engine does not parse a token, does not check a
     * signature and does not read an expiry: it reads no clock and holds no key, which is
     * the same rule that makes `WasmDocument::adopt_participant_identity` take a number
     * rather than mint one. ADR-060 records where the signature profile belongs.
     *
     * # It can only ever narrow
     *
     * The new value is **intersected** with what this replica already holds, so a second
     * call cannot widen access and a host that re-applies a stale grant cannot restore a
     * right the room revoked. A participant who needs more than they were granted rejoins;
     * `143` §10's "losing edit permission leaves the document readable and preserves unsent
     * local work" is exactly this direction.
     *
     * **A document with no session must not call it, and does not need to.** Until it is
     * called this replica holds every capability, which is the standalone mode: no grant,
     * nobody to issue one, and the reader holds the bytes (ADR-052, `152` §2a). Local-first
     * is unchanged by the existence of this seam.
     *
     * # What a client may assume from this
     *
     * That the relay will refuse what this refuses. **Not** that this is the authority: the
     * relay keeps its own copy from the grant it verified and judges every submission against
     * it, so a modified client that skipped this call still cannot write above its level.
     * What this buys is a chrome that can disable a control *with a reason* instead of
     * offering a gesture the network will reject.
     *
     * # Errors
     *
     * An unknown capability name. Unknown names are refused rather than ignored: a host that
     * misspells `"suggest"` must hear about it, because silently granting less is a bug that
     * looks like a working read-only mode.
     *
     * O(1).
     */
    adoptParticipantCapabilities(granted: string[]): void;
    /**
     * Moves this replica's minting into the space a relay's participant number implies.
     *
     * The host calls this **once**, with the participant number the room assigned it,
     * before the first edit it intends to share. Everything the editor mints afterwards —
     * runs, paragraphs, table nodes, comments, bookmarks, notes, header/footer bodies,
     * numbering, media — lands in a space no other participant can mint in, so two people
     * editing one document never produce the same id for two different nodes.
     *
     * **A document with no session must not call it, and does not need to.** Minting works
     * with no server and no participant number at all: until this is called the editor
     * mints in the reserved offline space, which is a space this function can never return.
     * Local-first is unchanged by the existence of this seam.
     *
     * # What it deliberately does not do
     *
     * It does **not** re-map ids already minted. An id *is* the identity here, so rewriting
     * one would leave two replicas disagreeing about the name of a node and make a
     * byte-comparable snapshot impossible for ever (`150` §9.3). Ids minted before the call
     * stay where they were; only future ones move.
     *
     * # Complexity
     *
     * One O(document) walk, to guarantee the counter starts above anything the document
     * already holds in the space being entered — which is what makes rejoining under a
     * number this replica held before safe. Called once per join, never per keystroke.
     *
     * # Errors
     *
     * The two participant numbers that would alias a reserved space (`u64::MAX` and
     * `u64::MAX - 1`) are refused rather than silently aliased.
     */
    adoptParticipantIdentity(participant: bigint): void;
    /**
     * Accepts the preview `id`: commits exactly its operations as one undo
     * step through the editor's choke point. Refused when it is gone, stale,
     * or the engine refuses it. **O(operations)** plus the re-layout.
     */
    aiAccept(id: number): EditResult;
    /**
     * Discards the preview `id`. Nothing it compiled is kept. O(1).
     */
    aiDiscard(id: number): boolean;
    /**
     * `aiPreview` for an ADD-IN (`docs/183` §17): the same compile, authored
     * `"<add-in name> (add-in)"` rather than "Misty AI", so a reviewer can tell
     * LanguageTool's suggestion from the assistant's. The editor passes the name
     * from the add-in's manifest; the engine adds the suffix itself, so no add-in
     * can sign its changes as a person. An empty name is "Misty AI".
     * **O(document)**, as `aiPreview`.
     */
    aiPreviewFrom(plan: string, access: string, direct: boolean, date: string, add_in: string): string;
    /**
     * Compiles an edit plan privately (`docs/181` §4.4): returns the redline
     * of every affected block, each edit's refusal, the mode and the author,
     * and a `previewId` when it could be accepted. Changes nothing. `date` is
     * the suggestion date (ISO 8601). **O(document)** for the clone plus
     * O(affected blocks).
     */
    aiPreview(plan: string, access: string, direct: boolean, date: string): string;
    /**
     * The assistant's reads (`docs/178` §4.1), over the live document:
     * `request` is `{"tool": "outline" | "read" | "search" | "trackedChanges"
     * | "comments", ...}` with that read's arguments. Returns `{ok, value}` or
     * `{ok: false, error}` as JSON. **O(document)**: a clone plus the read.
     */
    aiRead(request: string, access: string): string;
    /**
     * Accepts every suggestion the turn made, as one undo step (direct: no edit).
     */
    aiTurnAccept(turn: number): EditResult;
    /**
     * The insertion point mapped to now: `{"node","offset"}` JSON. O(commits since).
     */
    aiTurnAnchor(turn: number): string;
    /**
     * Opens a Misty AI turn (`docs/183` §23): `mode` is `"direct"` or `"suggest"` (the
     * host's EFFECTIVE mode), `date` the suggestions' ISO date. Ends any open turn. Returns
     * the turn id. O(1).
     */
    aiTurnBegin(mode: string, date: string): number;
    /**
     * A comment authored "Misty AI" on `[start, end)` of paragraph `node`, in the turn.
     */
    aiTurnComment(turn: number, node: string, start: number, end: number, text: string): EditResult;
    /**
     * Deletes a range that may cross paragraphs; the anchor goes to its start.
     */
    aiTurnDeleteRange(turn: number, start_node: string, start_offset: number, end_node: string, end_offset: number): EditResult;
    /**
     * Closes the turn's writing: `{"turn","mode","commits","group","revisions":[ids]}`.
     * The turn stays decidable. O(document) for the revision list.
     */
    aiTurnEnd(turn: number): string;
    /**
     * Inserts an empty `rows` x `columns` table after paragraph `after` (tracked in
     * suggest mode); `aiTurnTableCells` names its cells.
     */
    aiTurnInsertTable(turn: number, after: string, rows: number, columns: number, header: boolean): EditResult;
    /**
     * Inserts an empty paragraph after the top-level block holding `block` (a paragraph or
     * a table id); the anchor goes to it.
     */
    aiTurnParagraphAfter(turn: number, block: string): EditResult;
    /**
     * Removes `table`: a tracked whole-table deletion (suggest) or `DeleteTable` (direct).
     */
    aiTurnRemoveTable(turn: number, table: string): EditResult;
    /**
     * Removes `[start, end)` of paragraph `node` before a replacement is written: a
     * tracked deletion, the anchor where the editor's own Suggesting type-over continues
     * (the replacement then shows beside the struck text), or a direct one (the anchor at
     * `start`).
     */
    aiTurnReplace(turn: number, node: string, start: number, end: number): EditResult;
    /**
     * Reverts the whole turn as one step, sparing the person's own edits. `forget`: a
     * safety rollback that leaves no undo entry for the turn or the revert.
     */
    aiTurnRevert(turn: number, forget: boolean): EditResult;
    /**
     * Sets where the turn writes next (no edit). O(1) plus the paragraph lookup.
     */
    aiTurnSetAnchor(turn: number, node: string, offset: number): void;
    /**
     * `{"open","mode","group","commits","anchor": {"node","offset"} | null}`.
     */
    aiTurnState(turn: number): string;
    /**
     * `{"table": id | null, "cells": [[paragraphId | null, …], …]}` for the turn's table.
     */
    aiTurnTableCells(turn: number): string;
    /**
     * Writes `text` at the turn's anchor (`\n` = paragraph break) and advances it.
     * The result's caret is the AI's new insertion point, not the person's.
     */
    aiTurnWrite(turn: number, text: string): EditResult;
    /**
     * Word's and ONLYOFFICE's Arrange ▸ Align and Distribute, over the
     * floating objects named by `nodes` (a JSON array of node ids), as ONE
     * undoable action.
     *
     * `how` is `left`, `center`, `right`, `top`, `middle`, `bottom`,
     * `distributeHorizontally` or `distributeVertically`; `relative_to` is
     * `page`, `margin` or `selected`. See the module documentation for what
     * each writes.
     *
     * # Errors
     *
     * With a marked refusal when nothing is named, an object is not floating
     * or not placed, objects aligned to each other lie on different pages, an
     * alignment to each other names fewer than two objects, a distribution
     * fewer than three, or a token is unknown.
     *
     * **O(objects × document)**; see the module documentation.
     */
    alignObjects(nodes: string, how: string, relative_to: string): EditResult;
    /**
     * The alignment of the first paragraph the selection touches (`"start"`,
     * `"center"`, `"end"`, `"justify"`), or `"start"` if unset — for toolbar
     * state.
     */
    alignmentAt(node: string, offset: number): string;
    /**
     * Applies a comparison sidecar to this document as tracked changes
     * (**ADR-061**).
     *
     * `sidecar` is `VersionDiff`'s JSON (`misty-docs-diff` `DIFF_SCHEMA` 1)
     * produced by comparing `left` = the other document against `right` = THIS
     * document's own exported bytes — `beginVersionDiff`'s orientation,
     * which is review's. Each `DiffChange` becomes an `InlineNode::Revision`
     * authored to `author`/`date`, and the lot is applied as **one**
     * `Operation::UpdateReviewState` under `HistoryKind::Review`: a single undo
     * step, after which every existing review surface reads the comparison with
     * no further change — `listRevisions`, the author-coloured underline and
     * strikethrough on the canvas, `setShowChanges`, `decideRevision` and
     * `decideAllRevisions`, next/previous, and `w:ins`/`w:del` on export. The
     * open document *becomes* the merged document, so "save the result as a new
     * version" is an ordinary save.
     *
     * Refuses, rather than silently merging, when this document already carries
     * tracked changes: one `reviewType` cannot hold both "a person suggested
     * this" and "a comparison computed this" without the two deciding each
     * other. ONLYOFFICE resolves it by accepting every existing change first;
     * destroying a reviewer's suggestions to run a comparison is the loss
     * `docs/158` §2.4 puts first, so this refuses with its own sentence.
     *
     * What a tracked change cannot say is **reported** through
     * `EditResult::pasteLoss` — a whole block the other document has and this
     * one does not, a move's far half, a
     * formatting/style/section/definition/resource/comment/metadata difference
     * (our four `RevisionKind`s have no form for them), a story outside the
     * body, removed text the record carries only as an excerpt, and a path that
     * no longer resolves. The field's name reads oddly for a comparison and is
     * used anyway: its own contract is that the next path to degrade something
     * must not invent a second channel.
     *
     * Complexity: **O(changes + the paragraphs they touch)**, plus the one
     * paragraph index the review operation builds. Not O(document) per change.
     *
     * # Errors
     *
     * Throws when the sidecar is unreadable or carries another schema, when the
     * author name is missing or too long, and when this document already
     * carries tracked changes.
     */
    applyDiffAsRevisions(sidecar: string, author: string, date?: string | null): EditResult;
    /**
     * Sets what this participant may do to what the **room** last said, bounded by the host's
     * ceiling — `ServerMessage::Welcome`, `Resumed` and `AccessChanged`.
     *
     * # Why this is not `adopt_participant_capabilities`
     *
     * Because the two inputs are different authorities and composing them the same way is wrong
     * in one direction each. A host grant may only narrow, so adoption intersects. A room's word
     * may move a participant **either way** inside what the host allowed — that is the whole of
     * what a rights change is — so intersecting with the value already held would make every
     * demotion permanent, and a promotion the relay has already accepted would leave this
     * replica refusing edits the network would take.
     *
     * What is still impossible is widening past the host: the result is intersected with
     * `host_ceiling`, which only [`WasmDocument::adopt_participant_capabilities`] writes. So a
     * relay — or anything pretending to be one — can redistribute inside the host's grant and
     * cannot exceed it, which is the invariant ADR-063 states for the wire value.
     *
     * This replica's copy is not an authority in either case, and never was: the relay keeps its
     * own and judges every submission against it (`misty_docs_edit::access`'s header says so in
     * as many words). What it buys is a control that disables itself with a reason instead of
     * offering a gesture the network will refuse.
     *
     * # Errors
     *
     * An unknown capability name, refused rather than ignored, for the reason adoption gives.
     *
     * O(the names).
     */
    applyRoomAccess(granted: string[]): void;
    /**
     * Applies the Borders and Shading dialog in ONE undoable step. `patch` is
     * JSON: `{"scope":"cells"|"table","edges":{"top":"on"|"off",…},"style",
     * "size","color","shading":"none"|"#rrggbb"}`; a line not named is left as
     * it is. "On" lines are drawn with the pen; "off" lines go (an explicit
     * `nil` where the table, a style or a neighbour would still draw one).
     * `"table"` sets `w:tblBorders` and drops the cells' own overrides of the
     * lines it changes, which is Word's Apply to: Table.
     *
     * # Errors
     * When the settings are malformed, the line style is not one the renderer
     * draws, the range refuses, or nothing would change.
     */
    applyTableBorders(anchor: string, focus: string, patch: string): EditResult;
    /**
     * Applies the table-properties inspector draft as one undoable action.
     *
     * Only fields present in the JSON patch are changed, so opening and applying
     * the inspector does not materialize model defaults that were previously
     * absent. Table-, active-row-, and active-column-level values are committed
     * together through one [`Operation::ReplaceTable`].
     */
    applyTableProperties(node: string, properties_json: string): EditResult;
    /**
     * Applies a named table style, or clears the table style when `name` is empty.
     */
    applyTableStyle(node: string, name: string): EditResult;
    /**
     * AutoCorrect's rewrite of the text just typed: [`Self::replace_selection`]
     * under Word's "AutoCorrect" undo step, whose Undo gives back what was typed
     * with the caret after it rather than selecting it (`docs/109` UX-074).
     */
    autoCorrect(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string): EditResult;
    /**
     * AutoFormat's link over an address just typed or pasted:
     * [`Self::set_hyperlink`] under Word's "AutoFormat" undo step, whose Undo
     * leaves the caret where it was rather than selecting the address
     * (`docs/109` UX-074).
     */
    autoFormatHyperlink(node: string, start: number, end: number, target: string): EditResult;
    /**
     * Converts the paragraph `node`, whose text starts with a typed list marker
     * of `marker_bytes` UTF-8 bytes (`"1. "`, `"- "`), into a `"numbered"` or
     * `"bullet"` list item: the marker is removed and the paragraph joins the
     * editor's shared list of that kind, as ONE undoable action whose Undo
     * restores the literal marker. The caret lands where it was, less the marker
     * (`caret_offset` is the caret's byte offset before the conversion).
     *
     * Refused, changing nothing, when the paragraph is already a list item, when
     * `marker_bytes` is not a character boundary inside the paragraph's text,
     * when the caret is before the marker's end, and while Track Changes is on (a
     * tracked conversion would need the deletion and the property change tracked
     * together; the host does not ask then, and the engine does not guess).
     */
    autoFormatList(node: string, marker_bytes: number, caret_offset: number, kind: string): EditResult;
    /**
     * Returns stable format identifiers currently available for export.
     */
    availableExportFormats(): string[];
    /**
     * Which running band `(x, y)` is in on `page` — `"header"`, `"footer"`, or
     * `""` for the content area.
     *
     * The host asked this question from its own copy of the page setup, which
     * is document-level: in a document whose sections have different margins,
     * the host and the engine disagreed about where a page's header ends. One
     * rule, owned by the layout that defines it.
     */
    bandAt(page: number, x_twip: number, y_twip: number): string;
    /**
     * The 0-based index, among the document's top-level blocks, of the block
     * containing `node` — what the host anchors the accessibility window to, so
     * the window follows the caret instead of being pinned to the start.
     * `-1` when the node is not in the body.
     */
    blockIndexOf(node: string): number;
    /**
     * The **node id** of the top-level body block containing `node`, or `""`
     * when it is not in the body.
     *
     * [`Self::block_index_of`]'s answer as an identity rather than a position,
     * and that difference is the point: an index is invalidated by anything that
     * filters the list it indexes into, and since ADR-049 the accessibility
     * projection omits the blocks inside a collapsed heading's range. The
     * projection reports the owning block of every node it emits, so a host that
     * has to find "the caret's table" among them matches an id instead of doing
     * arithmetic that a fold — or a paragraph projecting more than one node —
     * silently breaks.
     *
     * `O(document)`, the same walk `block_index_of` makes, and for the same
     * reason: it is asked once per mirror rebuild, not once per node.
     */
    blockNodeOf(node: string): string;
    /**
     * Every bookmark as `id\tname`, in ascending id order — the id-bearing
     * accessor a manager surface needs to target [`renameBookmark`](Self::rename_bookmark)
     * and [`deleteBookmark`](Self::delete_bookmark) unambiguously (names are not
     * unique). The id is the 32-hex bookmark id; a fresh [`createBookmark`](Self::create_bookmark)
     * appears here on the next read.
     */
    bookmarkEntries(): string[];
    /**
     * Resolves an authored bookmark to `node\toffset`, or an empty string.
     */
    bookmarkPosition(name: string): string;
    /**
     * Calculates a bounded table formula and writes its numeric result into the
     * active cell. Supported forms are `=SUM|AVERAGE|MIN|MAX(ABOVE|LEFT)`.
     */
    calculateTableFormula(node: string, formula: string): EditResult;
    /**
     * Whether [`align_objects`](Self::align_objects) would act, as
     * `{"can":true}` or `{"can":false,"reason":"…"}`, so a host disables the
     * row WITH the sentence instead of offering a command that refuses.
     * Nothing is written. O(objects × document).
     */
    canAlignObjects(nodes: string, how: string, relative_to: string): string;
    /**
     * Whether [`continue_list`](Self::continue_list) would succeed at `node`: the
     * paragraph is a numbered list item with an earlier numbered list at the same
     * level (a different instance) to resume. Drives the toolbar button's enabled
     * state so it is offered only when there is actually a list to continue.
     */
    canContinueList(node: string): boolean;
    /**
     * Whether the objects named by `nodes` (a JSON array of node ids) can be
     * grouped, as `{"can":true}` or `{"can":false,"reason":"…"}`.
     *
     * The reason exists so a host ships a DISABLED Group command carrying why
     * rather than a dead button (SKILL §10: never a dead control).
     *
     * **O(document), ONE walk.**
     */
    canGroupObjects(nodes: string): string;
    /**
     * Every caption in the document as `"{node}\t{label}\t{number}\t{text}"`
     * rows in document order — what the cross-reference picker lists and what a
     * table of figures will enumerate.
     *
     * **O(document), ONE walk.**
     */
    captionEntries(): string[];
    /**
     * Every caption label the document uses, unioned with Word's built-ins
     * (`Figure`, `Table`, `Equation`), sorted — the Insert Caption dialog's label
     * list. A label is a `SEQ` sequence name, so a document another producer
     * wrote teaches us its labels without any configuration.
     *
     * **O(document), ONE walk.**
     */
    captionLabels(): string[];
    /**
     * The run formatting a collapsed caret inherits — what new typing there would
     * carry (the run to the caret's left, Word's rule). Drives the toolbar's active
     * state at a caret and the "type bold" toggle direction, where `formatAt` on an
     * empty range reports all-false.
     */
    caretFormat(node: string, offset: number): Format;
    /**
     * The caret box for a model anchor, as `[page, xTwip, yTwip, wTwip, hTwip]`
     * (page-local; `w` is 0). Empty if the anchor resolves to no line (e.g. a
     * stale position) or `node` is malformed.
     */
    caretRect(node: string, offset: number): Int32Array;
    /**
     * The effective run styling a **collapsed caret** inherits — size / authored
     * font / color / super-sub after document defaults and style inheritance.
     * Renderer substitutions and glyph-coverage fallbacks are intentionally not
     * exposed as authored formatting.
     */
    caretRunStyle(node: string, offset: number): RunStyle;
    /**
     * Whether the text at the caret is laid out but not painted
     * (`w14:textFill/w14:noFill`): the host's gate before an edit there, so
     * an unedited image-text line box is made editable first
     * ([`edit_image_text`](Self::edit_image_text)). The cost of
     * `caretFormat`: the caret's run, no document walk.
     */
    caretTextUnpainted(node: string, offset: number): boolean;
    /**
     * The cell's border edges as a bitmask (top=1, bottom=2, left=4, right=8) — for
     * reflecting the active cell-border presets.
     */
    cellBorderEdges(node: string): number;
    /**
     * The canonical line style of the cell's first set border edge (top, then bottom, then
     * left, then right), or `""` when the cell has no border at all.
     *
     * Without this a style dropdown would be write-only: Word's Borders control shows the
     * style already in force, and a control that cannot reflect its own state is the
     * half-dead version of the dead control the working contract forbids. The token is
     * canonicalised through `border_style_token`, so a document carrying `dashSmallGap`
     * reflects as `dashed` and the host has one spelling per rendering to match against;
     * a style the renderer cannot draw apart reports `"single"`, which is what it paints.
     *
     * O(1) — it reads the cell's own properties and walks nothing.
     */
    cellBorderStyle(node: string): string;
    /**
     * The active cell's border box as a flat `[page, x, y, w, h]` in page-local
     * twips (empty when the caret is not in a table) — the geometry the frontend
     * draws the active-cell highlight from.
     */
    cellRect(node: string): Int32Array;
    /**
     * The shading fill of the cell containing `node` as packed `0xRRGGBB`, or `-1`.
     */
    cellShadingAt(node: string): number;
    /**
     * The text direction of the cell holding `node`: `horizontal`,
     * `rotateDown` or `rotateUp`; empty outside a table. **O(document).**
     */
    cellTextDirectionAt(node: string): string;
    /**
     * The ordered text bounds of the innermost table cell containing `node`.
     *
     * Cell ownership is model state: the browser must not infer these bounds
     * from canvas geometry or the accessibility mirror. A cell containing an
     * embedded text-box story deliberately returns `found = false`; such a
     * story is a separate editing surface and a single contiguous model range
     * would cross that boundary.
     */
    cellTextRange(node: string): CellTextRange;
    /**
     * The vertical alignment of the cell containing `node`: `"top"`/`"center"`/
     * `"bottom"` (defaults to `"top"`); `""` when not in a cell.
     */
    cellVerticalAlignAt(node: string): string;
    /**
     * Word's Shape Format ▸ Edit Shape ▸ Change Shape and ONLYOFFICE's Change
     * shape (`web-apps/apps/documenteditor/main/app/view/ShapeSettings.js`,
     * `btnChangeShape`): swaps the shape `node`'s outline for the preset
     * `geometry` — the same `a:prstGeom@prst` tokens `insertShape` takes — as
     * one undoable action, keeping everything else the shape has: its size and
     * position, fill and outline, text, rotation and flips (`docs/109` RM-30).
     *
     * The old preset's adjust values and any custom path are dropped: they are
     * parameters OF the old outline (a rounded rectangle's corner radius means
     * nothing to a star), which is also what Word does.
     *
     * # Errors
     *
     * An unknown token, or a `node` that is not a shape or a grouped text box.
     *
     * **O(document), ONE walk.**
     */
    changeShape(node: string, geometry: string): EditResult;
    /**
     * The authoring view of the chart anchored at `node`, as JSON, or `""` when
     * `node` is not a chart object.
     *
     * `""` rather than an error because the data editor asks this of whatever
     * object is selected, and "the selection is a picture" is not a failure —
     * it is the answer that tells the panel to hide its chart section.
     *
     * The payload's shape is `ChartDataView`: the family and the gallery, the
     * title and legend, the series names, the row labels, the cells as
     * `cells[row][column]`, the model's own ceilings, and — when the data may not
     * be changed — `editable: false` with the reader's sentence and a routing
     * code. See this module's header for the four conditions.
     *
     * # Complexity
     *
     * O(charts) to find the projection plus O(series × rows) to build the view.
     * Nothing walks the document.
     */
    chartData(node: string): string;
    /**
     * Checks `password` against the restriction's verifier without changing
     * anything: `"match"`, `"mismatch"`, `"unverifiable"`, or `"none"` when
     * there is no password. The dialog asks first so a wrong password is said
     * beside the field rather than after the dialog closes. O(spin count).
     */
    checkProtectionPassword(password: string): string;
    /**
     * The checked state of the checklist item at `node`: `1` checked, `0`
     * unchecked, `-1` when the paragraph is not a checklist item.
     */
    checkboxStateAt(node: string): number;
    /**
     * The clickable checkbox markers for every checklist item, as a JSON array of
     * `{ node, page, x, y, w, h, checked }` (page-local twips). The host paints a
     * transparent click target over each (the checkbox glyph itself is baked into
     * the page raster) and calls [`toggle_checklist_item`](Self::toggle_checklist_item)
     * on click. The rect is the hanging gutter just left of the item's text — where
     * the marker sits — sized from the line height so it scales with the font.
     */
    checklistMarkers(): string;
    /**
     * Clears direct character formatting over a range while preserving the
     * paragraph's named style. The selection remains intact in the host.
     */
    clearFormatting(node: string, start: number, end: number): EditResult;
    /**
     * Clears direct paragraph presentation, preserving style, list, section and review structure.
     * Complexity: O(document + selected paragraphs).
     */
    clearParagraphFormatting(sn: string, so: number, en: string, eo: number): EditResult;
    /**
     * Clears every explicit tab stop over the selection.
     */
    clearTabStops(start_node: string, start_offset: number, end_node: string, end_offset: number): EditResult;
    /**
     * An acknowledged-only checkpoint: pending optimistic work is rolled back on a clone.
     */
    collabCheckpoint(): Uint8Array;
    /**
     * The opening frame: a `Join` this replica's transport writes first and nothing before.
     *
     * `identity` is the host's opaque name for the person, `resume_key` the disambiguator this
     * tab holds for its life, and `revision` the ordered position to be caught up from.
     *
     * **The key travels on every join, including the first**, and that is the protocol rather
     * than a precaution: a key is recorded only by the join that presented it, so a client
     * which withheld it on its first connection cannot be recognised on its second — it is
     * handed a fresh `Welcome` and a new participant number, and whatever it had not had
     * acknowledged is gone with no refusal naming the loss. So this takes the key
     * unconditionally and the caller cannot forget it.
     *
     * `grant` is the host-signed JWT the host's provider handed out **for this join**
     * (`docs/175` §3.3): carried and never read, stored or logged here. `profile` is a JSON
     * `{"id","name","initials"?,"color"?,"avatarUrl"?}` the participant **claims**; a room that
     * requires a grant ignores it and shows the grant's, and an open room shows it marked
     * unverified with its colour and avatar dropped.
     *
     * # Errors
     *
     * An empty identity, a resume key over its 128-character bound, a grant over its 8 KiB
     * bound, or a profile that is not JSON of that shape or breaks a bound (the field is named,
     * `identity-invalid`). Refused rather than trimmed: these are the host's values, and a
     * silently altered identity is a participant nobody can match.
     *
     * O(1).
     */
    collabJoinFrame(identity: string, resume_key: string, revision: number, grant?: string | null, profile?: string | null): Uint8Array;
    /**
     * A `Leave` frame: departing deliberately rather than by disconnecting.
     *
     * Worth sending even though a disconnect is detected anyway, because the two reach the
     * other participants differently — a deliberate leave is a clean close the relay answers
     * at once, and a dropped socket waits on the operating system.
     *
     * O(1).
     */
    collabLeaveFrame(): Uint8Array;
    /**
     * Carries the reader's selection across everything merged since the last call, and
     * returns it as `{anchor: {node, offset}, focus: {node, offset}, moved}` JSON — `107` P-4.
     *
     * The host calls this **synchronously, once per frame that changed the document**,
     * before it paints and before the next keystroke can read the selection. Without it a
     * remote insertion earlier in the reader's paragraph left their caret at the old offset,
     * so two people typing in one paragraph produced the later typist's word reversed on
     * both screens, and a reader whose paragraph somebody typed into typed into the wrong
     * place.
     *
     * # The boundary rule — where a caret goes when somebody types exactly at it
     *
     * A collapsed caret maps with `Affinity::Before`: text another person inserts at the
     * reader's caret appears *after* the caret, and the reader's next keystroke goes before
     * it. That keeps each typist's word in one piece when both type at one spot — with
     * `After` the two words interleave a character at a time. A range maps its earlier end
     * `After` and its later end `Before`, so text inserted at either edge stays outside the
     * selection, which is what Word and Google Docs do with a remote insertion at the edge of
     * your selection.
     *
     * A selection end whose paragraph was destroyed moves to the start of the block that now
     * stands where the removed band began, when that was the body; otherwise it is returned
     * unmapped with `removed: true` and the host places it (its own fallback validates every
     * adopted position).
     *
     * # Complexity
     *
     * O(steps merged since the last call) — one step per arriving keystroke — and **never
     * O(document)**; plus O(1) to place a caret whose paragraph was removed from the body.
     *
     * # Errors
     *
     * An end that is not a position this build can read.
     */
    collabMapSelection(anchor_node: string, anchor_offset: number, focus_node: string, focus_offset: number): string;
    /**
     * The next chunk of this replica's own work to send, or `None` when there is nothing to
     * send or no room to send it.
     *
     * `None` is **not** a fault and the transport must not treat it as one: the session has
     * stopped, it has desynced, it is waiting for an ordered position a refusal named, 32
     * chunks are already in flight, or there is simply nothing new. The last of those is the
     * common case, which is why this is a poll rather than an event.
     *
     * O(the chunk).
     */
    collabNextChunk(): Uint8Array | undefined;
    /**
     * Begins a new room whose seed is this exact document. Call only after host persistence.
     */
    collabPrepare(revision: number): void;
    /**
     * Feeds one frame from the relay to the session, and applies whatever it carried.
     *
     * Returns an `Outcome` as JSON — named in code text and not as a link, because the type
     * is private and `RUSTDOCFLAGS="-D warnings"` refuses a public item linking to one.
     * A **refusal is not an error**: it is an outcome with a
     * code, because the connection survives one and a transport that caught it as an exception
     * would have to decide what to do with a `StaleBase` — which is exactly the decision this
     * module exists to keep. The only errors are a frame that could not be read and an arrival
     * this replica could not merge.
     *
     * # Errors
     *
     * `ODC-7007` for a frame the codec refused, and the session's own `ODC-7xxx` code for an
     * arrival that could not be merged, both carrying a sentence a reader can act on.
     *
     * O(bytes), plus one `RevisionLog::apply` on the uncontended path.
     */
    collabReceiveFrame(frame: Uint8Array | number[]): string;
    /**
     * Atomically reloads a checked snapshot and replays safely anchored pending text edits.
     * Uncertain work remains downloadable through `collabRecoveryDocument`.
     */
    collabRecover(snapshot: Uint8Array | number[], revision: number): string;
    /**
     * Number of preserved local document snapshots, each directly reopenable.
     */
    collabRecoveryCount(): number;
    /**
     * A retained original document and its resources in a reopenable snapshot package.
     */
    collabRecoveryDocument(index: number): Uint8Array;
    /**
     * A `SetAccess` frame: change what **another** participant may do.
     *
     * `target` is the participant number a `welcome`'s or `resumed`'s membership list reported,
     * and `granted` the capability names they should hold. There is deliberately **no actor
     * argument**: the message has no field for one, and the relay attaches the participant
     * number of the connection the frame arrived on — so claiming to be somebody else is
     * unexpressible rather than merely rejected (`152` §2b).
     *
     * # What this does NOT do
     *
     * Check anything. Building a frame is not a decision, and pretending otherwise here would
     * put a second implementation of the ceiling rule in the one place that cannot hold it: this
     * replica knows the ceiling only because a relay told it. The decision is
     * `ServerSession::set_access`, over `misty_docs_edit::access::refuse_access_change`, and a
     * request outside the ceiling comes back `ODC-7011`. What the chrome's surface does with the
     * ceiling is offer the roles that will be accepted, which is a courtesy and not a boundary.
     *
     * # Errors
     *
     * A capability name this build does not know, and a non-integral or negative participant
     * number — both refused rather than coerced, for the reason `collab_join_frame` gives about
     * a guessed position.
     *
     * O(the names).
     */
    collabSetAccessFrame(target: number, granted: string[]): Uint8Array;
    /**
     * Current normalized document with its image and font resources, bounded for sharing.
     */
    collabSnapshot(): Uint8Array;
    /**
     * One comment thread — the identified comment plus every descendant
     * reply, ordered root-first by creation order — as a typed JSON array of
     * `ReviewCommentSummaryJson` (docs/81 REVIEW-GAP-022; docs/68
     * `commentThread`). Passing a reply's id resolves to that reply's thread
     * root first, mirroring [`delete_comment`](Self::delete_comment)'s
     * existing parent-chain walk (matching by either the parent's node id or
     * its `para_id` join key). Errs if `comment` is not a known comment id.
     */
    commentThread(comment: string): string;
    /**
     * The innermost content control at a caret position (a paragraph and a
     * byte offset, as a hit test returns), or `undefined`. An inline control
     * counts from its start to its end inclusive; a paragraph inside a block
     * control is in it. O(the paragraph's inlines), plus one body walk when no
     * inline control holds the caret.
     */
    contentControlAt(node: string, offset: number): string | undefined;
    /**
     * Every content control in the document, in document order, as a JSON
     * array (`ControlJson`: id, scope, kind, title, tag, lock, list entries,
     * date format, checked state, text, where it is, its role and whether the
     * reader may fill it). O(document).
     */
    contentControls(): string;
    /**
     * This document's **content identity** — the digest that is equal exactly
     * when a comparison of two states would report nothing.
     *
     * The host stores it beside a version checkpoint and compares it to decide
     * whether a save has anything new in it. It exists because the
     * checkpoint's own id cannot answer that question: that id is a SHA-256 of
     * the **source-format bytes**, and one unchanged document has two different
     * byte layouts depending on which export mode produced it — the import row
     * is the original file verbatim, and `source_unchanged` is `revision == 0`,
     * a monotonic watermark, so after any edit at all (including one that is
     * immediately undone) every later checkpoint is a `preserve_when_safe`
     * re-export. Two hashes, one document, and a version row with nothing in it.
     *
     * Deliberately **not** a second notion of sameness: the digest is folded
     * from the same semantic projection the comparison aligns on plus the same
     * definition values it compares, so this and Compare cannot come to
     * disagree. See `misty_docs_diff::identity`.
     *
     * Complexity: **O(blocks + text bytes + definitions)**. Call it at SAVE, not
     * per edit — per-interaction work stays O(1) in document size (`docs/107`
     * §4), and no editing path calls this.
     */
    contentDigest(): string;
    /**
     * The contents level the paragraph `node` is listed at (1..=9), or `-1`
     * when a table of contents would not list it — what checks the Add text
     * menu's current row. **O(document)** for the paragraph lookup plus
     * O(style chain); called when the menu opens, never per keystroke.
     */
    contentsLevelAt(node: string): number;
    /**
     * Continues the caret's numbered list from the nearest **preceding** numbered
     * list at the same level — the inverse of [`restart_list`](Self::restart_list).
     * Counters are keyed by `(instance, level)`, so adopting that earlier list's
     * instance resumes its sequence (e.g. an item restarted at `1.` rejoins the
     * list above it and renumbers `4.`, `5.`, …). The adopted instance is carried
     * through the contiguous following items that shared the caret paragraph's
     * current instance and level, so an entire restarted run rejoins at once.
     *
     * Bullets and non-list paragraphs are rejected; so is a paragraph that has no
     * distinct preceding numbered list at its level (nothing to continue from) or
     * one already contiguous with the list above it (already continuous).
     */
    continueList(node: string): EditResult;
    /**
     * Word's Convert Notes: `conversion` is `footnotesToEndnotes`,
     * `endnotesToFootnotes` or `swap`; with `start_node`/`end_node` only the
     * notes inside that selection convert. One undoable step.
     *
     * # Errors
     *
     * An unknown conversion, nothing to convert, or the choke point refusing.
     */
    convertNotes(conversion: string, start_node: string | null | undefined, start_offset: number, end_node: string | null | undefined, end_offset: number): EditResult;
    /**
     * Converts the table holding `node` to text (Table ▸ Convert to Text):
     * `separator` and `character` as above, `nested` converting nested tables
     * too. One undoable step.
     *
     * # Errors
     * Not in a body table, or an unknown or empty separator.
     */
    convertTableToText(node: string, separator: string, character: string, nested: boolean): EditResult;
    /**
     * Converts the paragraphs `from..=to` into a table (Insert ▸ Table ▸
     * Convert Text to Table): `separator` and `character` as for
     * [`textToTableColumns`](Self::text_to_table_columns), `columns` (`0` =
     * what the text needs), `autofit` `fixed` / `contents` / `window`. The
     * caret goes to the first cell. One undoable step.
     *
     * # Errors
     * The paragraphs are not consecutive in one container, the separator is
     * unknown or empty, or the table would be too wide.
     */
    convertTextToTable(from: string, to: string, separator: string, character: string, columns: number, autofit: string): EditResult;
    /**
     * The block structure of a copied range as JSON: one `OutlineEntry` per
     * paragraph [`copy_rich_runs`](Self::copy_rich_runs) walks for the same
     * range, in the same order. `"[]"` when either endpoint is unknown. See the
     * module documentation for how the host zips the two. O(document).
     */
    copyBlockOutline(start_node: string, start_offset: number, end_node: string, end_offset: number): string;
    /**
     * The selection as a rich-run clipboard fragment, serialized as JSON (the
     * internal payload doc 67's "rich clipboard" row calls for): paragraph
     * breaks, run formatting (bold/italic/underline/strike/size/color/
     * highlight/vertAlign/font), and hyperlink targets. Scoped to paragraph
     * text — a `Table` block or any exotic inline (field, content control,
     * drawing, …) intersecting the range falls back to its existing plain-text
     * extraction, unstyled, so nothing is silently dropped, only unstyled.
     * Returns `"[]"` if either anchor is unknown.
     */
    copyRichRuns(start_node: string, start_offset: number, end_node: string, end_offset: number): string;
    /**
     * The selection as a **structured** clipboard fragment (JSON), for internal
     * Misty Docs-to-Misty Docs paste that must survive block structure the flat
     * [`copy_rich_runs`](Self::copy_rich_runs) fragment flattens: whole tables and
     * list paragraphs (their `numbering` reference). Returns the top-level body
     * blocks the selection touches, but **only** when at least one is a table or a
     * list item and every touched block is a paragraph or table (SDT/AltChunk
     * bail); otherwise returns `""` so the caller keeps the flat rich-run path for
     * ordinary prose. Whole blocks are captured even on a partial selection — Word
     * copies the whole table when a selection crosses it. Cross-document remapping
     * (numbering/media) is out of scope; this is the internal same-document payload.
     */
    copyStructured(start_node: string, start_offset: number, end_node: string, end_offset: number): string;
    /**
     * The plain text a selection covers — the first (read-only) action of the
     * interaction pipeline (doc 58 §4). Walks the model between the two anchors
     * in document order, slicing each node's shaped text at the byte offsets and
     * joining paragraphs with `\n`. Empty if either anchor is unknown.
     */
    copyText(start_node: string, start_offset: number, end_node: string, end_offset: number): string;
    /**
     * Creates a bookmark named `name` over the current selection (which may span
     * two paragraphs), inserting its start/end markers and registering the name
     * under a fresh id. One undoable action. The new id is discoverable via
     * [`bookmarkEntries`](Self::bookmark_entries). Rejects an empty or oversized
     * (> 255-byte) name, or a selection whose endpoints do not resolve.
     */
    createBookmark(start_node: string, start_offset: number, end_node: string, end_offset: number, name: string): EditResult;
    /**
     * Creates an empty header or footer for the section the given page belongs
     * to, and links that section's applicable variant to it, as one undoable
     * action. Returns the `EditResult` whose caret is the new body's first
     * paragraph, so the host can enter the context it just created.
     *
     * `Edit header` on a document that has none previously had to refuse: the
     * ops to make one (docs/85 §8.3) exist but nothing called them. The body is
     * created carrying ONE empty paragraph rather than no blocks, because an
     * empty `Vec<BlockNode>` has nowhere to put a caret — the user would enter a
     * header they could not type in.
     *
     * The section comes from `page`, not from `sections.first()`: on a document
     * whose later section changed orientation, linking the first section meant
     * "add a header" on page 5 created one for pages 1-4 and left page 5 — the
     * page the user asked about — with nothing (docs/104 T-01). The variant is
     * the one that page applies, so adding a header to the first page of a
     * section with `w:titlePg` fills THAT page's band, as Word does.
     *
     * This is also the "shall create a new blank header" half of ECMA-376
     * §17.10.6, and it is why creation happens on ENTRY rather than on the first
     * keystroke: a caret is a model position, so until the paragraph exists there
     * is nothing for the caret — or the toolbar's property read, an arrow key, or
     * a click — to resolve against. Deferring would mean a second, phantom caret
     * representation that every geometry read had to know about. Word creates the
     * part on entry too, and this is one undoable step.
     *
     * Fails closed when the page's variant already resolves to a body with a
     * caret in it — including one it INHERITS from an earlier section, where
     * writing a reference onto this section would break the "Link to Previous"
     * chain and leave the band the user sees no longer following the one they
     * edited.
     */
    createRunningContent(region: string, page: number): EditResult;
    /**
     * Creates a new paragraph style `name` from the current selection's
     * formatting (based on the selection's current paragraph style) and applies
     * it to every selected paragraph — Word's "Create a Style". Errors if a
     * paragraph style with that name already exists or the name is blank.
     */
    createStyleFromSelection(start_node: string, start_offset: number, end_node: string, end_offset: number, name: string): EditResult;
    decideAllRevisions(accept: boolean): EditResult;
    /**
     * Accepts or rejects one imported tracked move as an atomic source /
     * destination pair. The exact marker identities prevent an opaque or
     * producer-reused revision id from joining unrelated move ranges.
     */
    decideMovePair(from_start: string, to_start: string, accept: boolean): EditResult;
    /**
     * Accepts or rejects every editor-authored revision in one logical group.
     * Replacements are deletion/insertion pairs; formatting groups contain one
     * or more standard run-property changes without duplicating text.
     */
    decideRevisionGroup(group: string, accept: boolean): EditResult;
    /**
     * Accepts or rejects a tracked revision by inline node id.
     */
    decideRevision(revision: string, accept: boolean): EditResult;
    /**
     * Decoration rectangles ([`decorationRects`](Self::decoration_rects)) for
     * many single-paragraph ranges on pages `first_page..=last_page`, answered
     * from one build of those pages' line boxes (`docs/architecture/180` E2, `109`
     * HF-411).
     *
     * `ranges_json` is `[[node, start, end], …]`. The result is flat: for each
     * range in order, its rectangle count `n`, then `n` five-tuples
     * `[page, x, y, w, h]` in page-local twips. A range off the window, or one
     * naming no paragraph, answers `0`.
     *
     * `decorationRects` builds the whole document's line boxes per call, so a
     * host marking every misspelling on screen paid `O(document)` per mark.
     * This is `O(window + marks)`.
     */
    decorationRectsOnPages(first_page: number, last_page: number, ranges_json: string): Int32Array;
    /**
     * Rectangles for a mark that HANGS OFF THE TEXT'S BASELINE over a range —
     * a spelling or grammar squiggle, a tracked-change or comment underline —
     * flattened as `[page, x, y, w, h, …]` (page-local twips), one 5-tuple per
     * covered line-fragment.
     *
     * Horizontally identical to [`selectionRects`](Self::selection_rects);
     * vertically it is the marked run's own text box (its painted baseline
     * bracketed by its own ascent and descent) rather than the line box. A
     * host that hangs a decoration off the bottom of a selection rect puts it
     * at the bottom of the LINE, which walks away from the text as line
     * spacing grows — measured at 23.3 px below the baseline on a
     * double-spaced 11pt paragraph against 3.9 px at single. Use
     * `selectionRects` for a region fill (the selection, a find highlight) and
     * this for anything anchored to the glyphs.
     */
    decorationRects(start_node: string, start_offset: number, end_node: string, end_offset: number): Int32Array;
    /**
     * Document default tab interval in twips. Complexity: O(1).
     */
    defaultTabStop(): number;
    /**
     * Backspace at a collapsed caret: deletes the character before `offset`, or —
     * at a paragraph start — joins this paragraph into the previous one.
     */
    deleteBackward(node: string, offset: number): EditResult;
    /**
     * Deletes the bookmark with the 32-hex `id`, removing its definition and both
     * markers. One undoable action. Rejects an unknown id or a bookmark whose
     * markers do not resolve at paragraph top level.
     */
    deleteBookmark(id: string): EditResult;
    /**
     * Deletes the column(s) the caret's cell covers — for a merged cell, every
     * grid column it spans, as Word does — refusing a table's last column. A
     * cell in another row that only partly covers them shrinks. The caret lands
     * in the cell now at that spot in the caret's row.
     */
    deleteColumn(node: string): EditResult;
    /**
     * Removes a comment thread and all of its range/reference markers.
     */
    deleteComment(comment: string): EditResult;
    /**
     * Forward-delete at a collapsed caret: deletes the character at `offset`, or —
     * at a paragraph end — joins the next paragraph into this one.
     */
    deleteForward(node: string, offset: number): EditResult;
    /**
     * Word's Delete on a shape or picture selected INSIDE a group: removes that
     * one member and keeps the rest of the group exactly where it was, as one
     * undoable action.
     *
     * The host used to send every Delete to the selection's ROOT, so deleting
     * one of two grouped logos deleted both (`docs/109` HF-214: "cannot be
     * removed" was the mild reading — the picture was removed along with
     * everything grouped with it). The remaining members keep their child-space
     * offsets, so nothing else moves. Deleting the LAST member deletes the group
     * itself, because a group with nothing in it is not an object anyone can
     * see or select; a nested group emptied by the removal goes with it.
     *
     * # Errors
     *
     * When `node` is not a member of a group (`object.not-group-child`).
     *
     * **O(document), ONE walk** to resolve the group, then O(its members).
     */
    deleteGroupMember(node: string): EditResult;
    /**
     * Removes the object `node` (an inline or floating drawing, text box, or group)
     * as one undoable action (`DeleteObject`); undo restores it verbatim at its
     * original position. Errors if `node` is not a removable object or removing it
     * would leave the model invalid (it is a wrapper's sole child, or would leave
     * two mergeable runs adjacent — the host handles those before deleting).
     */
    deleteObject(node: string): EditResult;
    /**
     * Deletes the text range `[start, end)` within one paragraph.
     */
    deleteRange(node: string, start: number, end: number): EditResult;
    /**
     * Deletes a single reply — and any nested replies beneath it — from a
     * comment thread as one undoable review action (docs/81 REVIEW-GAP-011),
     * leaving the thread root and every sibling reply intact. Errs if
     * `reply` is unknown, or if it is a thread root (no `parent_para_id`):
     * deleting a whole thread is [`delete_comment`](Self::delete_comment)'s
     * job, so this fails closed rather than silently removing an entire
     * anchored thread when handed a root id. A reply carries no body range
     * markers (only the anchored root does), so this touches the comment map
     * only and never rewrites body paragraphs.
     */
    deleteReply(reply: string): EditResult;
    /**
     * Deletes the table row containing the caret's paragraph. Refuses to delete a
     * table's only row (a table's rows are non-empty — delete the table instead).
     * The caret lands in an adjacent surviving row. Errors if not inside a table.
     *
     * **Merged cells** (`docs/171`): when the row is the top of a vertically
     * merged cell that continues below, the merged cell's content and
     * properties move to its first surviving row instead of leaving an orphan
     * continuation and losing the text.
     */
    deleteRow(node: string): EditResult;
    /**
     * Deletes a selection that may span paragraphs (a selection + Backspace/
     * Delete). Same-paragraph → one delete; cross-paragraph → delete the end
     * pieces + join, as one undoable action. Caret lands at the selection start.
     */
    deleteSelection(start_node: string, start_offset: number, end_node: string, end_offset: number): EditResult;
    /**
     * Removes an unused, non-default style. Referenced styles are refused by
     * model validation, preserving content rather than silently changing it.
     */
    deleteStyle(name: string): EditResult;
    /**
     * Deletes the cells of the range between `anchor` and `focus` with
     * `shift` `left` or `up` (Word's Delete Cells). One undoable step.
     *
     * # Errors
     * Not in a table, a merged table, another shift, or a delete that would
     * leave no cells.
     */
    deleteTableCells(anchor: string, focus: string, shift: string): EditResult;
    /**
     * Deletes the whole table the caret is in (the innermost table for a nested
     * one). Refuses when the table is a cell's only content. The caret lands on the
     * first top-level body paragraph. Errors if the caret is not inside a table.
     */
    deleteTable(node: string): EditResult;
    /**
     * Deletes the Unicode word before a collapsed caret as one undoable edit.
     * At a paragraph boundary this has the same safe join behavior as ordinary
     * Backspace.
     */
    deleteWordBackward(node: string, offset: number): EditResult;
    /**
     * Deletes the Unicode word after a collapsed caret as one undoable edit.
     * At a paragraph boundary this has the same safe join behavior as ordinary
     * Delete.
     */
    deleteWordForward(node: string, offset: number): EditResult;
    /**
     * Distributes the current preferred width evenly across every regular
     * table column, preserving the total width as one undoable resize.
     */
    distributeTableColumns(node: string): EditResult;
    /**
     * Distributes explicit row heights evenly across every regular table row.
     * Auto-height rows are refused because assigning an arbitrary height can
     * clip content without a deterministic layout measurement.
     */
    distributeTableRows(node: string): EditResult;
    /**
     * All modeled DOCX metadata (`docProps/core.xml`, `app.xml`, and
     * `custom.xml`) as one read-only JSON object. This complements
     * [`document_properties`](Self::document_properties), whose core-only
     * payload remains the stable mutation shape used by
     * [`set_document_properties`](Self::set_document_properties).
     */
    documentMetadata(): string;
    /**
     * The document's heading outline as flat
     * `"{level}\t{node}\t{collapsed}\t{text}"` rows (in document order) — what
     * the left Outline panel renders, navigates from, and now FOLDS from. A
     * paragraph is a heading if it carries an `outlineLvl` or a Title/Heading N
     * style; `level` is 1-based (1 = top); `collapsed` is `1` when this viewer
     * has that heading folded and `0` otherwise. Empty-text headings are
     * skipped.
     *
     * The text is last and carries no tab (any tab in it becomes a space), so a
     * row parses unambiguously however long the heading is.
     */
    documentOutline(): string[];
    /**
     * The document's core properties (`docProps/core.xml` — title, author,
     * subject, …) as a JSON object matching the model's own camelCase field
     * names (e.g. `{"title":"...","creator":"...","lastModifiedBy":null,...}`).
     * A field is `null` when unset. Empty (`{}`) when the document carries no
     * core properties at all.
     */
    documentProperties(): string;
    /**
     * The document's editing restriction (`w:documentProtection`), for the host's
     * Restrict Editing surface, as JSON.
     *
     * `{"edit":null}` when there is no restriction at all; otherwise `edit` is one
     * of `none`, `readOnly`, `comments`, `trackedChanges`, `forms` and the two
     * flags say whether it is being applied and whether style formatting is locked
     * too. `edit: "none"` with no enforcement is a real state Word round-trips — a
     * restriction the author set up and switched off — and it is deliberately
     * distinguishable from `null`, which is the element being absent.
     *
     * `password` says whether the file carries a Word password verifier with the
     * restriction. It is kept and saved, never checked (ADR-052), so a host can
     * tell the reader that lifting or changing the restriction here removes it.
     *
     * O(1).
     */
    documentProtection(): string;
    /**
     * Document statistics for the status footer: word count (whitespace-delimited
     * tokens across every paragraph, body + table cells + content controls),
     * paragraph count, and page count.
     */
    documentStats(): DocStats;
    /**
     * Draw Table's pencil inside a table: `line` is `[page, x0, y0, x1, y1]` in
     * page-local twips, and `node` a paragraph of the table. Mostly horizontal
     * splits the row it crosses at the line (a new row; cells not crossed stay
     * whole); mostly vertical splits the column at the line's x (a new grid
     * column; cells not crossed stay whole). Drawn along an existing line, it
     * splits the merged cells across it. One undoable step.
     *
     * # Errors
     * When the line is too short, crosses no cell, or lies on a line already
     * there.
     */
    drawTableLine(node: string, line: Int32Array | number[]): EditResult;
    /**
     * Draw Table's rectangle: a 1 x 1 table of the drawn size, inserted after
     * the block holding paragraph `node` (where the drag began) and floating at
     * the drawn place on the page. `rect` is `[x, y, width, height]` in
     * page-local twips. One undoable step.
     *
     * # Errors
     * When `rect` is not four numbers, or ids run out.
     */
    drawTable(node: string, rect: Int32Array | number[]): EditResult;
    /**
     * The drop cap at `node`, in the shape [`set_drop_cap`](Self::set_drop_cap)
     * accepts: `{"mode":"none"|"drop"|"margin","lines":N}`.
     *
     * A drop cap is a PAIR of paragraphs, exactly as Word writes one: a
     * one-character paragraph carrying `w:framePr/@w:dropCap`, immediately
     * followed by the body it belongs to. So this answers for the pair, whichever
     * half the caret is in — a reader who clicks in the body and opens the menu
     * must see the drop cap that is plainly on screen, not "none".
     */
    dropCap(node: string): string;
    /**
     * Makes the line box holding `paragraph` editable, or gives an edited
     * one another fill: erases the picture's ink under the box by `mode`
     * (`fill`, `blur` or `pixelate`) in a patch picture placed under the
     * box, and paints the box's text in the ink's colour, height and weight
     * (`docs/182` §20b). The picture itself is never changed. One undoable
     * action; the caret is left at `paragraph`/`offset`. O(document) to find
     * the box, plus O(box pixels).
     *
     * # Errors
     *
     * A catalogue key: `imageText.refused.notImageText`,
     * `imageText.refused.pictureUnreadable` or `imageText.refused.unknownMode`.
     */
    editImageText(paragraph: string, offset: number, mode: string): EditResult;
    /**
     * Exports through one explicitly selected format and mode.
     *
     * Accepted modes are `semantic`, `preserve_when_safe`, and
     * `exact_if_unchanged`.
     */
    exportAs(format_id: string, mode: string): WasmExportArtifact;
    /**
     * Serializes the current (edited) document to a `.docx` package the host can
     * save. Uses the semantic writer (`v1::Document` → WordprocessingML), so all
     * modeled content and edits are written; unmodeled opaque parts from the
     * original import are not carried through in this first cut (a follow-up wires
     * `write_document_with_retained_parts`).
     *
     * Authorship is written as Word writes it (`docs/175` §6): `w:author`, `w:initials` and
     * `w:date` on each comment, `w:author` and `w:date` on each tracked change. When the host
     * opted in with `setAuthorPersistence`, the active author also gets a `word/people.xml`
     * `w15:person` with `w15:presenceInfo`; without it, no id of any kind is written.
     */
    exportDocx(): Uint8Array;
    /**
     * Measures the next `blocks` top-level blocks of a document opened on a
     * prefix, and returns whether it is now measured whole.
     *
     * The host drives this from idle time between frames, sizing `blocks` to
     * the slice of main thread it is willing to spend (`docs/116` §7). Cheap
     * and `true` for a document that was never partial, so a host can call it
     * unconditionally rather than branch on how the document opened.
     *
     * Pages already reported do not move: pagination is a forward fill and a
     * windowable document has nothing that can reach back past a page
     * boundary, which `extending_a_prefix_never_moves_a_page_it_already_reported`
     * asserts in the layout crate.
     */
    extendMeasures(blocks: number): boolean;
    /**
     * Every **paragraph-spanning** complex field as `id\tinstruction`, in ascending
     * id order.
     *
     * The host-facing name for what `docs/128` calls a field range: a complex field
     * whose `w:fldChar` markers sit in different paragraphs, which is the only way a
     * table of contents — one paragraph per entry — can be a field at all. A field
     * that fits inside one paragraph is an inline field and does NOT appear here;
     * `parseCommonField` and the field commands cover those.
     *
     * A host needs this to know a document HOLDS such a field before it can offer to
     * act on one (Word's "Update Table"). Generating and updating are not in this
     * layer, so there is deliberately no command here yet — an affordance backed by
     * nothing would be a dead control.
     *
     * O(field ranges), not O(document): it reads the definition map and never walks
     * the body. Shaped exactly like [`bookmarkEntries`](Self::bookmark_entries), for
     * the same reason — one mechanism for one kind of question.
     */
    fieldRangeEntries(): string[];
    /**
     * Every paragraph-spanning complex field with **the paragraphs it covers**,
     * as `id\tinstruction\tnode node …` (the node ids space-separated, in
     * document order), in ascending id order.
     *
     * [`fieldRangeEntries`](Self::field_range_entries) says a document HOLDS a
     * table of contents; this says WHICH paragraphs are inside it, which is the
     * question a host actually has to answer — "is the caret in the contents
     * field?" decides whether Update Table is offered, and whether a click on
     * this line should follow an entry. Without it the only signal available was
     * the `TOC 1`..`TOC 9` / `Contents 1`..`Contents 10` paragraph style, which
     * is a real marking but only the one Word and ODF happen to write. That
     * style-based path stays correct and stays necessary: a hand-built table of
     * contents has no field at all, and this accessor reports nothing for it.
     * The two are complementary — field first, style as the fallback.
     *
     * A range's covered set is every paragraph from the one holding its
     * `FieldRangeStart` to the one holding its `FieldRangeEnd`, inclusive,
     * including paragraphs nested in tables, content controls and text boxes
     * inside that span. A range whose markers are missing reports an empty span
     * rather than being dropped, so a host is never told a field does not exist
     * when the definition says it does.
     *
     * **Complexity: O(document)** — one walk of every block surface, carrying
     * each paragraph (never a by-id lookup per id; see `docs/116`). This is not
     * a keystroke-path accessor: call it once per document revision and keep the
     * membership set, which then answers each click in O(1).
     */
    fieldRangeSpans(): string[];
    /**
     * Fills the control `id` with a chosen or typed value — a list entry, a
     * date (`fullDate`, ISO, and the `text` the host formatted from the
     * control's date format), or the first keystroke over a placeholder — as
     * one undoable action. Allowed under forms protection, because it IS the
     * filling of a form field.
     *
     * # Errors
     * No such control, a kind that is not filled with text, a content lock, or
     * a role that is not the reader's.
     */
    fillContentControl(id: string, value: string): EditResult;
    /**
     * Replaces a picture control's picture with `bytes`, as one undoable action
     * that is allowed under forms protection.
     *
     * # Errors
     * No such picture control, a content lock, a role that is not the
     * reader's, or an image the engine cannot hold.
     */
    fillPictureContentControl(id: string, bytes: Uint8Array | number[], width_emu: number, height_emu: number, mime: string): EditResult;
    /**
     * Finds the next/previous literal text match from a model position. Matches
     * are constrained to one text-bearing node; cross-paragraph phrases remain a
     * later text-layer search increment.
     */
    findText(query: string, start_node: string, start_offset: number, forward: boolean, match_case: boolean): TextMatch;
    /**
     * The first paragraph inside the body block `node` — where Go to puts the
     * caret for a finding about a table or a block content control — or
     * `undefined` when `node` is not a body block. O(body blocks).
     */
    firstParagraphIn(node: string): string | undefined;
    /**
     * The first caret position of the BODY (Ctrl+Home / select-all anchor).
     *
     * The body's, never another story's: the flat paragraph order appends
     * headers, footers and notes after the body, so its first and last entries
     * are not the document's edges (`story.rs`, `docs/109` UX-057).
     */
    firstPosition(): Caret;
    /**
     * Fold every heading in the document, returning the new fold state as JSON.
     *
     * Word's "Collapse All". It is `foldToLevel(1)` — see there for why the
     * three commands are one mechanism. `O(document)`, and a gesture.
     */
    foldAll(): string;
    /**
     * The current fold state as JSON — `{ "folded": ["<node>", ...],
     * "available": bool, "withheldReason": "<why not>" }`.
     *
     * A host renders its own control state from this rather than from a shadow
     * copy that can drift out of step with the engine, which is the same rule
     * `layoutView()` follows. `withheldReason` is the empty string when folding
     * is available, and a sentence when it is not — so a control can be
     * disabled *with a reason* and never be a dead control.
     */
    foldState(): string;
    /**
     * Fold every heading at outline level `level` **or deeper**, so only levels
     * `1..level` stay expanded — Word's "Show Level N" on the outline-level
     * picker.
     *
     * `level` is 1-based, as `documentOutline`'s is. `0` means "show every
     * level", which folds nothing and is exactly `unfoldAll`; `1` folds every
     * heading in the document and is exactly `foldAll`. So the three commands
     * are ONE mechanism with three entry points rather than three
     * implementations that can disagree. Levels above 9 clamp, because Word's
     * outline has nine.
     */
    foldToLevel(level: number): string;
    /**
     * The **form checkbox** (`w14:checkbox` content control) at the caret
     * position `node`/`offset`, or `undefined`.
     *
     * A position is a PARAGRAPH and a byte offset into its text — the same
     * pair a hit test returns — so the host asks this about wherever the
     * pointer or the caret landed and never has to know where content
     * controls are. Asking by node id alone was wrong: the id a hit test
     * hands back is the paragraph's, which is not inside the control.
     *
     * Distinct from `checkboxStateAt` above, which is a CHECKLIST list item —
     * a bullet whose marker happens to be a box. This is Word's content
     * control: a form field with its own checked flag and its own pair of
     * glyphs (`docs/118` §2).
     */
    formCheckboxAt(node: string, offset: number): string | undefined;
    /**
     * Whether the form checkbox `node` is ticked: `1` ticked, `0` not, `-1`
     * when `node` is not a form checkbox.
     */
    formCheckboxChecked(node: string): number;
    /**
     * The form-roles sidecar as JSON: `{roles: [{name, color}], assignments:
     * {"<w:id>": "<role>"}, fillingAs?}`. Not part of the document (this
     * module's comment says why): the host persists it. O(roles + assignments).
     */
    formRoles(): string;
    /**
     * The uniform format state of a range (each toggle `true` only when every
     * covered run sets it) — drives a toolbar's active state and toggle direction.
     */
    formatAt(node: string, start: number, end: number): Format;
    /**
     * Like [`format_text`](Self::format_text) but across a selection that may span
     * paragraphs — each covered paragraph's sub-range is formatted, as one
     * undoable action.
     */
    formatSelection(start_node: string, start_offset: number, end_node: string, end_offset: number, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null): EditResult;
    /**
     * Applies a run-property change (bold/italic/underline/strike) over a range
     * within one paragraph. Each argument is a tri-state: `true`/`false` sets the
     * toggle, `undefined` leaves it unchanged. Runs straddling the range split so
     * the change lands exactly on the selection. The selection is preserved by
     * the frontend (formatting does not collapse it).
     */
    formatText(node: string, start: number, end: number, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null): EditResult;
    /**
     * Word's Arrange ▸ Group: replaces the floating objects named by `nodes` (a
     * JSON array of node ids) with one `wpg:wgp` containing them, as one
     * undoable action.
     *
     * The group's box is the union of where layout ACTUALLY PLACED the
     * members, and each child keeps its position relative to that union — so
     * grouping moves nothing on the page, which is the whole guarantee.
     * Children are carried in the order they occur in the paragraph, which is
     * their paint order both before and after, so grouping does not restack
     * them either. An identity child transform (`a:chOff` = 0, `a:chExt` =
     * the group extent) means resizing the group scales its children, which is
     * what Word's group handles do.
     *
     * Members must be floating, top-level, in the same paragraph, and on the
     * same page. Word imposes the first three; the fourth is ours, and it is
     * honest rather than arbitrary — a group has ONE anchor, so members that
     * laid out on different pages cannot all keep their positions, and quietly
     * moving one is worse than declining.
     *
     * # Errors
     *
     * With the reason [`can_group_objects`](Self::can_group_objects) reports.
     *
     * **O(document), ONE walk**, then O(members).
     */
    groupObjects(nodes: string): EditResult;
    /**
     * Resolves a page-local point (twips) on 1-based `page` to the nearest caret
     * anchor. Returns `undefined` if the page has no lines. `zone` is `"content"`
     * (inside a line) or `"outside"` (snapped in from a margin).
     */
    hitTest(page: number, x_twip: number, y_twip: number): HitPayload | undefined;
    /**
     * Whether a hyperlink already covers `[start, end)` of paragraph `node`
     * (see `hyperlink_touches_inner`). AutoCorrect asks before it links a
     * typed URL, so it never re-targets a link the user is typing inside.
     */
    hyperlinkTouches(node: string, start: number, end: number): boolean;
    /**
     * The state of the image-text line box holding `paragraph`:
     * `"unedited"` (its text unpainted over the picture's pixels),
     * `"edited"` (a patch under it, its text painted), or `""` when the
     * paragraph is in no such box. What enables the Picture text commands.
     * O(document).
     */
    imageTextState(paragraph: string): string;
    /**
     * Whether the caret's paragraph is inside a table cell — drives the table
     * controls' enabled state.
     */
    inTable(node: string): boolean;
    /**
     * Inserts two page breaks at the caret, leaving one empty intervening page.
     * One undoable action; the host retains selection at the insertion site.
     */
    insertBlankPage(node: string, offset: number): EditResult;
    /**
     * Ctrl+Enter / Ctrl+Shift+Enter: an explicit **page** or **column** break at
     * the caret — the first two items of both Word's and ONLYOFFICE's Breaks menu
     * (`docs/130` 4.3, OO-022). `kind` is `"page"` or `"column"`.
     *
     * **No new operation**, and no new layout code either. `w:br` is an inline
     * node, so this is the `InsertInlineObject`/`RemoveInlineObject` pair
     * [`Self::insert_line_break`] already uses, and `misty-docs-layout` has always
     * paginated an *imported* page break: flow turns a trailing `BreakKind::Page`
     * into `LineBreak::Page` with `page_break_after`, and the column paginator
     * answers that with a new page and `LineBreak::Column` with the next column.
     * The gap `docs/130` found was authoring, not capability.
     *
     * Refuses, naming the container, where a forced break would be stored and then
     * ignored — a table cell, a text box, a content control, a header or footer, a
     * note, a comment — because only the body's paginator consumes one, and
     * storing an ignored break is silent loss. This is stricter than Word inside a
     * table cell, deliberately: refusing with a reason is honest, and paginating
     * row-internal breaks is engine work this does not do.
     *
     * Complexity: the site check is one non-recursive pass over the body's
     * top-level blocks (O(top-level blocks)); the operation itself costs what
     * `InsertInlineObject` costs, and this adds no new `find_paragraph_mut` call
     * site (HF-184).
     */
    insertBreak(node: string, offset: number, kind: string): EditResult;
    /**
     * Inserts a caption paragraph above or below the block that holds
     * `target_node`, and renumbers the captions of the same label that follow it
     * — Word's Insert Caption, as one undoable action.
     *
     * The paragraph is `Caption`-styled; the style is created first when the
     * document has not got one, which is what Word does and is the difference
     * between a caption and a line of body text that happens to hold a number.
     *
     * `position` is `"above"`/`"below"`, `number_format` and `separator` take the
     * wire names from `misty_docs_edit::references`, and `chapter_level` is `0`
     * for "do not include a chapter number" or a 1-based heading level.
     *
     * **O(document)**: two walks — one to number and enumerate, one to locate the
     * target block — plus O(captions after the insertion point) renumbering
     * operations. Never a lookup by id inside a loop.
     */
    insertCaption(target_node: string, label: string, text: string, position: string, exclude_label: boolean, number_format: string, chapter_level: number, separator: string): EditResult;
    /**
     * Word's Insert ▸ Chart: an inline chart at the caret `(node, offset)`, with
     * Word's own sample data, as one undoable action.
     *
     * `kind` is one of `bar`, `column`, `line`, `area`, `scatter`, `pie`,
     * `doughnut` — **the seven families this build paints** (tier 1A #744 and
     * tier 1B #753). A family that is modeled but not painted, or not modeled at
     * all, is refused with a sentence rather than inserted: a chart with no
     * drawable projection paints a labelled placeholder by design, so inserting
     * one would put an object on the page whose whole content is the words
     * `[chart]`.
     *
     * # Two operations, in this order
     *
     * A chart is an `InlineNode::EmbeddedObject` **and** a
     * `Definitions::charts` projection anchored to it; the node alone paints the
     * placeholder. The node is inserted first so the projection is never
     * momentarily anchored to nothing, and both land in one transaction, so one
     * undo removes both. (`Document::validate` no longer *refuses* a projection
     * whose anchor is absent — `109` HF-257 made that state tolerated, because a
     * positional removal cannot carry the sidecar entry out with the node. The
     * order here is therefore hygiene rather than a requirement, and the
     * requirement it replaced is recorded in `validate_charts`.)
     *
     * # Saving
     *
     * The DOCX chart part IS written. `misty-docs-export`'s `chart` module
     * generates `word/charts/chartN.xml` — plus its content-type `Override` and,
     * when the chart names a workbook the package contains, its own `_rels` —
     * for a chart object whose part is not in the retained side table and whose
     * projection is [`ChartCoverage::Complete`](misty_docs_model::v1::ChartCoverage::Complete), which is exactly the flag
     * `ChartCoverage::permits_regeneration` gates on. That closes `109` HF-256;
     * before it, saving an inserted chart emitted a relationship pointing at a
     * part the package did not contain.
     *
     * Every family `chart_group_for_kind` admits is a family that writer can
     * emit. The property is held by the writer's own `match` on
     * `ChartGroupKind` (`write_group` and `group_element` in
     * `misty-docs-export`'s `chart` module), so a seventh variant stops the
     * EXPORTER compiling rather than quietly producing an insertable chart that
     * cannot be saved — and by a `family_token` match in
     * `chart_part_writer.rs`, which is what makes its family sweep cover the
     * enum. This comment used to credit the sweep alone; the sweep is an array
     * of struct literals and a new variant compiles it unchanged, so that was
     * a property nothing held.
     *
     * # Errors
     *
     * When `kind` names no painted family, when `node`/`offset` is not a valid
     * caret, or when the id space is exhausted.
     */
    insertChart(node: string, offset: number, kind: string): EditResult;
    /**
     * Inserts an empty column left or right of the caret's cell (`after` = to its
     * right), adding a grid column. The caret moves to the new cell in its own
     * row. Errors if the caret is not inside a table.
     *
     * **Merged cells** (`docs/171`): the column goes at the caret cell's GRID
     * edge, so "right of" a merged cell is right of all of it; a cell in another
     * row that straddles that edge grows to cover the new column. A regular
     * table still commits the fine-grained `InsertColumn`, which a concurrent
     * edit transforms against; a merged one commits the whole-table replacement
     * the grid map computed.
     */
    insertColumn(node: string, after: boolean): EditResult;
    /**
     * Inserts a content control of `kind` (`richText`, `plainText`,
     * `comboBox`, `dropDownList`, `date`, `picture`, `checkbox`) over the
     * selection `start..end` in paragraph `node`, as one undoable action.
     *
     * A text kind wraps the selection; with none it holds `placeholder`
     * (Word's localised prompt, which the host supplies) flagged as showing its
     * placeholder. A check box or a picture is inserted at the selection's end
     * and leaves the selected text alone.
     *
     * # Errors
     * An unknown kind, a range outside the paragraph, a selection whose ends
     * fall inside a link, a field or another control, or a picture without a
     * placeholder image.
     */
    insertContentControl(node: string, start: number, end: number, kind: string, placeholder: string): EditResult;
    /**
     * Inserts a cross-reference field at the caret, pointing at `target_node` —
     * Word's Cross-reference, as one undoable action.
     *
     * The target is bookmarked first when it is not already: Word names its own
     * automatic bookmarks `_Ref` plus a decimal, and we reuse that prefix and
     * reuse an existing `_Ref` bookmark on the same target, so a document with
     * ten references to one figure carries one bookmark rather than ten.
     *
     * `reference_to` takes the wire names from `misty_docs_edit::references`
     * (`"entireCaption"`, `"pageNumber"`, `"aboveBelow"`, …); `hyperlink` writes
     * the `\h` switch, which is Word's *Insert as hyperlink*.
     *
     * `include_above_below` is Word's *Include above/below* checkbox, and it is
     * **two fields, one action**: the reference, then a space, then a second
     * ` REF … \p ` naming the same bookmark — which is exactly what Word writes
     * for it. It is ignored for a reference that already IS the above/below word.
     * Taking it as an argument rather than leaving the checkbox disabled is
     * deliberate: a control that cannot run is a dead control (`SKILL.md` §10),
     * and the alternative was shipping one.
     *
     * **O(document)** — one walk for the target's text and document order, plus,
     * for `"pageNumber"` only, one layout query for the page the target is on.
     * That query is the single hard coupling to layout in this feature, and it is
     * why a page reference is the one result that can go stale after a reflow,
     * exactly as it does in Word.
     */
    insertCrossReference(caret_node: string, caret_offset: number, target_node: string, reference_to: string, hyperlink: boolean, include_above_below: boolean): EditResult;
    /**
     * Inserts the body of the document in `bytes` at the collapsed caret
     * `(node, offset)`, which must sit in a top-level body paragraph.
     * `format_id` selects the importer (`"text.markdown"` for a `.md`); empty
     * detects it from the bytes, as Open does. One undoable action; what could
     * not be carried is in the result's `pasteLoss`.
     */
    insertDocumentFile(node: string, offset: number, bytes: Uint8Array | number[], format_id: string): EditResult;
    /**
     * Inserts an endnote at the caret, the endnote counterpart of
     * [`Self::insert_footnote`]: the note is created in the endnotes collection
     * and its reference spliced at the caret. Same [`EditResult`] contract — the
     * caret lands in the new endnote body.
     */
    insertEndnote(node: string, offset: number): EditResult;
    /**
     * Inserts a common field at the caret (`node`, `offset`). `kind` is one of
     * `"page"`, `"numpages"`, `"date"`, `"time"`, `"filename"`, `"author"`
     * (case-insensitive). `PAGE`/`NUMPAGES` recompute at pagination and ignore
     * `result_text`; the clock/context kinds cache `result_text` as their display
     * value (this engine reads no clock or filesystem, so the caller supplies the
     * already-formatted string). One undoable action. Rejects an unknown kind or a
     * caret that does not resolve to an editable paragraph position.
     */
    insertField(node: string, offset: number, kind: string, result_text?: string | null): EditResult;
    /**
     * Inserts a footnote at the caret (paragraph `node`, byte `offset`): creates
     * an empty, ready-to-type footnote body and splices its reference mark into
     * the paragraph as one undoable action. The reference's displayed number is
     * derived at render — this only creates the reference and the body. The
     * returned [`EditResult`]'s caret (`node`/`offset`) is the model position of
     * the new note body's first paragraph, so the host can focus it for typing.
     */
    insertFootnote(node: string, offset: number): EditResult;
    /**
     * Inserts a picture at the caret `(node, offset)`. The host supplies the
     * decoded `bytes`, its natural size in EMU, and the `mime` (the engine owns
     * no image codec — see docs/85 §Q8). The bytes are registered as a media
     * part and referenced by a fresh inline `Drawing`, inserted as one undoable
     * action. Rejects an unsupported image type. `mime` is one of image/png,
     * image/jpeg, image/gif, image/bmp, image/tiff, image/webp.
     */
    insertImage(node: string, offset: number, bytes: Uint8Array | number[], width_emu: number, height_emu: number, mime: string): EditResult;
    /**
     * Shift+Enter: a soft line break inside the current paragraph.
     *
     * Distinct from [`Self::split_paragraph`] in exactly the way users expect and
     * the editor previously did not: the text stays in ONE paragraph, so it keeps
     * that paragraph's list membership, style, numbering and spacing. Shift+Enter
     * used to fall through to a paragraph split, which in a bulleted list produced
     * a second bullet and at the end of a heading dropped the next line into body
     * text — the opposite of what the gesture means in Word and Docs.
     *
     * No new operation: `w:br` is an inline node, so this is
     * [`Operation::InsertInlineObject`] carrying [`InlineNode::Break`], and its
     * inverse is the existing `RemoveInlineObject`. The closed op set (ADR-030,
     * invariant I2) stays closed, and undo/redo, review tracking and the
     * transaction log all work without knowing this gesture exists.
     *
     * The caret lands after the break, which is the start of the new visual line.
     */
    insertLineBreak(node: string, offset: number): EditResult;
    /**
     * Inserts a picture content control holding `bytes` as its placeholder
     * picture, at `offset` in paragraph `node`. One undoable action, the media
     * registration included.
     *
     * # Errors
     * As [`Self::insert_content_control`], or an image the engine cannot hold.
     */
    insertPictureContentControl(node: string, offset: number, bytes: Uint8Array | number[], width_emu: number, height_emu: number, mime: string): EditResult;
    /**
     * The same atomic plain-text command with a closed semantic history kind.
     * The host may distinguish paste and paragraph-break gestures, but cannot
     * inject arbitrary history labels.
     */
    insertPlainTextAs(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string, action_kind: string): EditResult;
    /**
     * Replaces a selection (which may be collapsed) with normalized plain text
     * as one atomic user action. Newlines become paragraph splits inside the
     * same operation group, so paste, IME commit, and replace-with-Enter each
     * consume exactly one undo step.
     */
    insertPlainText(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string): EditResult;
    /**
     * Inserts an empty table row above or below the row containing the caret's
     * paragraph (`below` = after it). The new row mirrors the anchor row's column
     * structure (spans, widths, cell formatting) with empty cells, and the caret
     * lands in its first cell. Errors if the caret is not inside a table.
     *
     * **Merged cells** (`docs/171`): a vertically merged cell the new row lands
     * inside grows to cover it; one it lands above or below is untouched. The
     * row is resolved through `misty_docs_edit::table_structure::insert_row`,
     * the one place that rule lives.
     */
    insertRow(node: string, below: boolean): EditResult;
    /**
     * Puts a page number in the band `region` on `page`, aligned `left`,
     * `center` or `right` — the six top/bottom position presets of Word's and
     * ONLYOFFICE's Page Number gallery. Creates the band when the page has
     * none, and keeps whatever the band already holds (where both references
     * clear it — `misty_docs_command::sections::insert_page_number`). The caret
     * lands after the number, in the band. One undoable action.
     *
     * `before`, `between` and `after`, when any is given, make it Word's "Page
     * X of Y": `before`, the page number, `between`, the page count, `after`.
     * They are the host's words in the document's language ("Page " / " of " /
     * ""), because they become document text.
     *
     * # Errors
     * An unknown region or alignment, a band whose edge is a table, or a
     * refusal from the choke point.
     */
    insertRunningPageNumber(region: string, page: number, align: string, before?: string | null, between?: string | null, after?: string | null): EditResult;
    /**
     * A **section break** at the caret. `start` is the new section's start type —
     * `"nextPage"`, `"continuous"`, `"evenPage"` or `"oddPage"` — the four entries
     * of both products' section submenu.
     *
     * The caret's section keeps its identity and keeps the content *before* the
     * break; the content *after* it becomes a new section inheriting the caret
     * section's geometry, running-content references and watermark, with page
     * numbering deliberately **not** restarted. `misty_docs_edit::breaks` states
     * the full inheritance table and why each exception exists.
     *
     * The three operations this applies — splice the new boundary, retarget the
     * section's old terminator, split the caret's paragraph — go through one
     * `apply_action_caret_as` group, so they are **one history entry and undo in
     * one step**. A break that undid in two would be a defect.
     *
     * Refuses with a reason unless the caret is on a top-level body paragraph:
     * layout charges a section break to a section only there
     * (`document_layout::section_break_points` does not recurse), so anywhere else
     * the break would be stored and ignored.
     *
     * Complexity: one forward pass over the body's top-level blocks from the
     * caret, short-circuited to O(1) in a single-section document; plus
     * O(sections) to resolve the boundary being inherited from. No id is resolved
     * inside a loop and no `find_paragraph_mut` call site is added.
     */
    insertSectionBreak(node: string, offset: number, start: string): EditResult;
    /**
     * Word's Insert ▸ Shapes: a floating preset shape at the caret, filled and
     * outlined in the default accent, as one undoable action.
     *
     * `geometry` is the OOXML `a:prstGeom@prst` token — `rect`, `roundRect`,
     * `ellipse`, `triangle`, `rtTriangle`, `diamond`, `line`, `pentagon`,
     * `hexagon`, `octagon`, `star5`, `star4`, `rightArrow`, `leftArrow`,
     * `upArrow`, `downArrow`, `leftRightArrow`, `parallelogram`, `trapezoid`,
     * `chevron`, `homePlate`, `plus` — resolved through
     * `ShapeGeometry::from_preset_token`, the same table import and export
     * use. That is deliberate: a gallery built from one hand-written list and
     * a model built from another drift, and the drift shows up as a preset
     * this build can READ but cannot OFFER. Asking for the token makes every
     * modeled preset insertable the moment it is modeled.
     *
     * The historical camelCase spellings (`rectangle`, `roundRectangle`,
     * `rightTriangle`) are still accepted, because a host already shipped
     * against them.
     *
     * The shape is wrapped in a group-of-one because that is the only shape a
     * shape takes in this model — a lone autoshape imports the same way.
     *
     * # Errors
     *
     * When `geometry` names no typed preset. It is refused rather than
     * silently drawn as a rectangle, which is what a caller would otherwise
     * see and mistake for a rendering bug.
     */
    insertShape(node: string, offset: number, geometry: string): EditResult;
    /**
     * Additive typed-underline counterpart of [`insert_styled_text`](Self::insert_styled_text).
     * The extra optional tokens preserve an armed underline style/color without
     * changing the established host signature.
     */
    insertStyledTextWithUnderline(node: string, offset: number, text: string, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null, size_half_points?: number | null, color?: string | null, highlight?: string | null, vert_align?: string | null, font?: string | null, underline_style?: string | null, underline_color?: string | null): EditResult;
    /**
     * Inserts `text` at a collapsed caret carrying explicit run formatting — typing
     * while Bold/Italic/… is *armed* at the caret. Inserts the text, then formats
     * exactly the inserted range, as one atomic single-undo action; the caret lands
     * after the inserted text. A toggle left `undefined` inherits the surrounding
     * run, so this equals `insertText` when nothing is armed. Consecutive armed
     * typing coalesces into one run (the second char inserts into the run the first
     * created).
     */
    insertStyledText(node: string, offset: number, text: string, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null, size_half_points?: number | null, color?: string | null, highlight?: string | null, vert_align?: string | null, font?: string | null): EditResult;
    /**
     * The Tab key in body text: a real tab character (`InlineNode::Tab`, Word's
     * `<w:tab/>`) replacing the selection, as one undoable action (`docs/109`
     * UX-073).
     *
     * Word, Google Docs and ONLYOFFICE all type a tab here; the editor used to
     * indent the whole paragraph instead, wherever the caret was, so there was
     * no keystroke at all that typed one. The host keeps Tab's structural
     * meanings — next cell in a table, demote at the start of a list item,
     * indent over several paragraphs — and calls this for everything else.
     *
     * No new operation (ADR-030 I2): the tab is the same `InsertInlineObject`
     * a pasted tab lowers to in `plain_text_ops`, so typing and pasting a tab
     * cannot store it two ways. The caret lands after the tab.
     *
     * Complexity: ordering the endpoints walks the paragraphs once
     * (O(paragraphs)), as every selection-replacing edit does; a collapsed
     * caret's insert is O(1) beyond that.
     */
    insertTab(start_node: string, start_offset: number, end_node: string, end_offset: number): EditResult;
    /**
     * Inserts cells at the range between `anchor` and `focus` (`""` = the
     * anchor's cell) with `shift` `right` or `down` (Word's Insert Cells). One
     * undoable step.
     *
     * # Errors
     * Not in a table, a merged table, or another shift.
     */
    insertTableCells(anchor: string, focus: string, shift: string): EditResult;
    /**
     * Inserts a table of contents — or, with `caption` set, a table of
     * figures — with the settings dialog's answers, a JSON object of
     * `TocSettings` (`levels`, `pageNumbers`, `rightAlign`, `leader`,
     * `hyperlinks`, `styles`, `caption`, `includeLabel`, `format`). With the
     * caret inside an existing table it REPLACES that table, which is how
     * Word's dialog changes a table's settings.
     *
     * One undoable action. **O(document)**, plus O(new bookmarks × document)
     * the first time a hyperlinked table is generated
     * (`misty_docs_command::references` contents note).
     *
     * # Errors
     * Unreadable settings, and every refusal of
     * [`insertTableOfContents`](Self::insert_table_of_contents).
     */
    insertTableOfContentsWith(node: string, settings: string): EditResult;
    /**
     * Inserts a table of contents at the caret's top-level block, listing every
     * heading down to `max_level` (1..=9; Word's "Show levels", defaulting to 3
     * when `0` is passed).
     *
     * Each entry is a `TOC n`-styled paragraph holding the heading's own text, a
     * right-aligned dot-leader tab, and the page label that page actually
     * prints. The whole run of entries is one paragraph-spanning complex field,
     * so it is a live field an update can find again — not frozen text.
     *
     * The caret lands at the start of the first entry. One undoable action under
     * `HistoryKind::FieldChange`.
     *
     * **Complexity: O(document)** — see the module note. Never call this from a
     * keystroke path.
     *
     * # Errors
     * When the caret is not in the document body, when the document has no
     * headings (there is nothing to list, and an empty table is not an answer),
     * or when the body is laid out one window at a time.
     */
    insertTableOfContents(node: string, max_level: number): EditResult;
    /**
     * Inserts a fresh `rows`×`cols` table right after the caret's paragraph,
     * with equal columns spanning the width available there and a thin
     * single-line grid so it is visible. The caret lands in the first cell.
     *
     * From a paragraph directly in a table cell the table is NESTED in that
     * cell, sized to the cell, as Word and ONLYOFFICE nest it (`docs/153`
     * `table.nested`); from anywhere else it goes after the caret's top-level
     * body block, as it always has (`table_tools::table_insertion_point`).
     */
    insertTable(node: string, rows: number, cols: number): EditResult;
    /**
     * Word's Insert ▸ Text Box: a floating, square-wrapped text box at the caret,
     * sized 3" × 1" with one empty paragraph, as one undoable action. The caret
     * is left in the new box's paragraph (the host enters it), which is where
     * Word leaves it too.
     *
     * Floating rather than inline because that is what both Word and this
     * editor's own object chrome expect: an anchored box can be dragged,
     * wrapped and resized, and there is no inline↔floating conversion.
     */
    insertTextBox(node: string, offset: number): EditResult;
    /**
     * Inserts `text` at a caret anchor. Returns the new caret + revision.
     */
    insertText(node: string, offset: number, text: string): EditResult;
    /**
     * The effective `w:lang` (the Latin `w:val`) shared by every run the range
     * covers, or `""` when the range sets no language or mixes several.
     *
     * Read-only, and the only thing that exposes the language a document
     * declares to a host. The model has carried `Language { value, east_asia,
     * bidi }` since the importer started reading `w:lang`, and the style
     * cascade has carried it through `overlay_run`, but nothing exported it —
     * so a host spell checker had no way to ask what language to check in
     * (`docs/114` §4.1, `docs/109` HF-035).
     *
     * `""` for a mixed range is deliberate rather than "the first one wins":
     * a caller that gets a tag may apply it to the whole range, and a caller
     * that gets `""` knows it has to ask again more narrowly or fall back.
     * That makes the intended calling convention cheap — one call per
     * paragraph over its whole range, and a second pass per word only on the
     * rare paragraph that really does mix languages.
     *
     * Complexity: one style-cascade resolution per run the range covers, i.e.
     * O(runs in the range) plus the paragraph lookup. It is not O(document)
     * and it is never called per word on a uniform paragraph.
     */
    languageAt(node: string, start: number, end: number): string;
    /**
     * The paragraph's same-language spans as JSON
     * `[{ "start", "end", "language" }]`, byte offsets in editing text; `[]`
     * for an unknown node or an empty paragraph. See `language_spans_inner`
     * for the rule and its cost.
     */
    languageSpans(node: string): string;
    /**
     * The last caret position of the BODY (Ctrl+End / select-all focus) — never
     * a footer's, which is where the flat order's last paragraph lives and
     * where Ctrl+End used to put the caret (audit CRITIC-01).
     */
    lastPosition(): Caret;
    /**
     * The line numbering (`w:lnNumType`) of the section holding `node`, plus
     * whether that paragraph is itself excluded from the count — everything the
     * Line Numbers menu needs to show which way it is set.
     *
     * `null` when the document has no section. `countBy: null` means the section
     * numbers nothing: the empty rule is how numbering is off, which is the
     * interpretation import, layout and export already share
     * (`misty-docs-layout/src/line_number.rs`).
     *
     * `suppressed` reads the paragraph's EFFECTIVE value through the style
     * cascade, not its direct `w:pPr`, because a pleading template declares the
     * flag on its caption style — the same resolution
     * `line_number::suppressed_paragraphs` uses to decide what to count.
     */
    lineNumbering(node: string): string;
    /**
     * The **effective** line-spacing percentage of the paragraph at `node` (0
     * when no `auto`-rule line spacing is in effect anywhere in its cascade) —
     * what the toolbar's spacing dropdown ticks.
     *
     * Resolved through the style cascade for the reason on
     * [`paragraphSpacing`](Self::paragraph_spacing): a paragraph that inherits
     * 1.15 lines from `Normal` used to answer `0` here, so no preset was ever
     * ticked on a real document.
     *
     * **Complexity: O(document)** — the same paragraph lookup
     * `paragraphSpacing` does. One call per selection change.
     */
    lineSpacingAt(node: string): number;
    /**
     * Resolves a direct content click to the hyperlink painted at that point.
     * External targets are returned verbatim for the host to policy-check before
     * opening. Internal targets additionally resolve their bookmark marker to a
     * model caret and 1-based target page, enabling TOC/page navigation without
     * making the runtime own browser navigation policy.
     */
    linkAt(page: number, x_twip: number, y_twip: number): LinkHit | undefined;
    /**
     * Authored bookmark names, sorted for host navigation surfaces.
     */
    listBookmarks(): string[];
    /**
     * All comments and threaded replies, in stable id order, as a typed JSON
     * array of `ReviewCommentSummaryJson`. This is the typed, single-purpose
     * replacement for `reviewSummary`'s nested `comments` array (docs/81
     * REVIEW-GAP-022; docs/68 `listComments`); `reviewSummary` keeps working
     * unchanged for existing callers. Use [`comment_thread`](Self::comment_thread)
     * to fetch just one thread instead of filtering this list by hand.
     */
    listComments(): string;
    /**
     * The marker format of the caret paragraph's own list level, as a compact
     * token the toolbar's bullet/number gallery highlights the current choice
     * with: a numbered level returns its `ST_NumberFormat` token
     * (`"decimal"`, `"lowerLetter"`, `"upperLetter"`, `"lowerRoman"`,
     * `"upperRoman"`, `"decimalZero"`, `"ordinal"`, `"cardinalText"`,
     * `"ordinalText"`, `"none"`, or a verbatim `Other` token); a bullet level
     * returns `"bullet:"` followed by its glyph (the `w:lvlText`). Returns `""`
     * when the paragraph is not a list item. The same tokens are accepted back
     * by [`set_list_format`](Self::set_list_format).
     */
    listFormatAt(node: string): string;
    /**
     * The paragraph's numbering level (0 for a top-level item), or `-1` when
     * the paragraph is not part of a list. The host uses this to apply the
     * Word-style Backspace/Enter boundary rule without inspecting model data.
     */
    listLevelAt(node: string): number;
    /**
     * All tracked-change and formatting revisions, in document order, as a
     * typed JSON array of `ReviewRevisionSummaryJson`. This is the typed,
     * single-purpose replacement for `reviewSummary`'s nested `revisions`
     * array (docs/81 REVIEW-GAP-022; docs/68 `listRevisions`), using the exact
     * same final-with-markup anchor projection; `reviewSummary` keeps working
     * unchanged for existing callers.
     */
    listRevisions(): string;
    /**
     * The effective caret level, including instance overrides. O(1) levels
     * after the paragraph lookup; the dialog writes this same shape back.
     */
    listSettings(node: string): string;
    /**
     * The list kind the paragraph belongs to: `"bullet"`, `"numbered"`, or `""` —
     * drives the toolbar's list-button active state.
     */
    listStyleAt(node: string): string;
    /**
     * The paragraph style names defined in the document (for a style dropdown),
     * sorted and de-duplicated.
     */
    listStyles(): string[];
    /**
     * The named table styles defined by the document, sorted for a gallery.
     */
    listTableStyles(): string[];
    /**
     * Merges the rectangle of cells between `anchor_node` and `focus_node`.
     *
     * The engine already accepted an arbitrary rectangle: this calls
     * `merge_regular_table_selection(original, r0, r1, c0, c1, …)` unchanged, with
     * the rectangle the selection derives instead of one of the three degenerate
     * ones a mode string can name (`docs/141` §1.5, row TBL-17). No new operation
     * — a range is a selection, not an operation (ADR-030 I2).
     *
     * # Errors
     * When either endpoint is not in a table, the two are in different tables, the
     * rectangle is a single cell (*select two or more cells before merging*), or
     * the table already carries a merge.
     */
    mergeTableCellRange(anchor_node: string, focus_node: string): EditResult;
    /**
     * Merges the active table selection mode (`"row"`, `"column"`, `"table"`).
     * Selected-cell content is preserved by moving it into the top-left merged
     * cell in reading order.
     *
     * **Merged cells** (`docs/171`): the mode's rectangle is the caret's row (or
     * grid column) expanded until it contains every merged cell it touches — the
     * same rule a dragged range uses — so a table that already holds a merge
     * merges again, which it used to refuse outright.
     */
    mergeTableSelection(node: string, mode: string): EditResult;
    /**
     * Whether inside/outside margins swap on facing pages.
     */
    mirroredMargins(): boolean;
    /**
     * The code points the last pagination could **not** cover with any available
     * face — i.e. what renders as `.notdef` tofu (▯). Returned as `u32` scalar
     * values. A host queries this to decide which fallback fonts to fetch
     * (typically CJK / complex scripts absent from the bundled Latin faces).
     */
    missingCoverage(): Uint32Array;
    /**
     * Moves a caret by one step in `dir` (`"left"`, `"right"`, `"up"`, `"down"`),
     * crossing line, paragraph, and page boundaries. Pure navigation — no edit.
     *
     * `goalX` is the vertical goal column in page-local twips — the x a run of
     * Up/Down presses is aiming at, as `caretRect` reports it. Pass it on every
     * vertical move of a run and the column survives a short line; pass
     * `undefined` and the move aims at the caret's own x, which is what sets the
     * column on the first press. Ignored for the horizontal directions. The host
     * owns it because only the host sees the gestures that clear it — a
     * horizontal move, a click, or an edit (HF-164).
     */
    moveCaret(node: string, offset: number, dir: string, goal_x?: number | null): Caret;
    /**
     * Moves a shape INSIDE a group by a page-space delta, as one undoable
     * action.
     *
     * The gesture is the same drag a top-level object gets, and until now it
     * silently moved the whole group: both the drag and the arrow-nudge call
     * `setObjectAnchorPosition(root, …)`, which is the only move that existed
     * (`docs/109` HF-173). `ObjectCapabilities::group_child` advertised
     * `can_move: true` the whole time, so the capability was a promise the
     * engine could not keep.
     *
     * The delta arrives in PAGE space, because that is what a pointer
     * produces, and is converted into the group's child space here — a group
     * scales its children by `extent / child_extent`, so a 40-twip drag on a
     * half-scale group is an 80-twip change to the child's own offset. Doing
     * that arithmetic in the host would put the group's coordinate system in
     * two places.
     *
     * Expressed through `SetInlines`, so the closed operation set is
     * unchanged and this composes with undo and OT like any other edit.
     *
     * A group of ONE is the exception, and it is the common case rather than a
     * corner: every inserted shape and every lone autoshape Word writes is one,
     * so this entry point is what a plain shape drag reaches. There the group
     * itself moves — see `move_lone_group_by`, which is where the reasoning
     * lives — because moving only the leaf left the object's wrap exclusion and
     * its exported anchor behind.
     *
     * # Errors
     *
     * When `node` is not a shape inside a group, so a host cannot wire the
     * gesture to an arbitrary object and quietly move something else; and, for
     * a group of one, when the delta or the resulting position is not a
     * bounded EMU measurement.
     */
    moveGroupChildBy(node: string, dx_emu: number, dy_emu: number): EditResult;
    /**
     * Moves the in-line object `node` to the caret position `(targetNode,
     * targetOffset)` in the text — or, with `copy`, leaves it where it is and
     * inserts a copy there — as ONE undoable action (Word's and Docs' drag of an
     * in-line picture; Ctrl-drag copies). The object keeps its id, so it stays
     * selected across the move.
     *
     * The result's caret is the drop position and, for a copy, `placedObject`
     * names the new object. An object dropped back on its own position is
     * reported as the document UNCHANGED — the same revision, no dirty pages,
     * nothing on the undo stack — the way an empty review comparison or a
     * no-op drop-cap removal already is, rather than as an empty edit that
     * would mark the document changed.
     *
     * # Errors
     *
     * A marked refusal (`refused: <sentence>\u{1f}<code>`) when the object is not
     * directly in the text (floating, or part of a link, field, content control
     * or tracked change), when the drop point is not ordinary text or is in
     * another story, when the insertion there is refused, or when a copy of this
     * kind of object would lose part of what it is. The document is unchanged on
     * every error.
     *
     * **O(document)**, once per gesture; see the module documentation.
     */
    moveInlineObject(node: string, target_node: string, target_offset: number, copy: boolean): EditResult;
    /**
     * Moves the tab stop at `from_twips` to `to_twips` (keeping its alignment) over
     * the selection — one undoable action, for a ruler drag.
     */
    moveTabStop(start_node: string, start_offset: number, end_node: string, end_offset: number, from_twips: number, to_twips: number): EditResult;
    /**
     * Moves the caret to the next/previous editable cell in the current innermost
     * table. Pure navigation: no edit and no row creation at table boundaries.
     */
    moveTableCell(node: string, forward: boolean): Caret;
    /**
     * Moves one column boundary of a regular table by `delta_twips`, as one
     * undoable resize.
     *
     * `mode` decides what absorbs the delta, and the distinction is the whole
     * reason this exists beside `setTableColumnWidthAt`:
     *
     * - `"border"` — column `boundary` grows by the delta and column
     *   `boundary + 1` shrinks by exactly as much, so **the table's total width
     *   does not change**. This is what dragging an INTERNAL border means in Word
     *   and Google Docs, and `setTableColumnWidthAt` could not express it: it set
     *   one column's absolute width and let the width solver decide the rest, so
     *   dragging column 1's right border widened the whole table.
     * - `"table"` — column `boundary` grows by the delta and the table grows with
     *   it. The right answer for the table's own trailing edge, and what
     *   `setTableColumnWidthAt` already did.
     *
     * Both columns are clamped at `MIN_COLUMN_TWIPS` (72 twips, 0.05 in); a delta
     * that would push the shrinking neighbour below it is reduced to the delta
     * that lands it exactly there, rather than refused, because a drag that stops
     * moving is better feedback than a drag that fails on release.
     *
     * Writes `grid[i].width_twips` and every row's `cells[i].properties.width`,
     * exactly as `setTableColumnWidthAt` does, and commits one
     * `Operation::ReplaceTable` under `HistoryKind::TableResize` — so one drag is
     * one undo entry. No new engine operation (ADR-030 I2).
     */
    moveTableColumnBoundary(node: string, boundary: number, delta_twips: number, mode: string): EditResult;
    /**
     * Moves the column at `from` so that it ends up at column index `to` — the
     * column half of [`moveTableRow`](Self::move_table_row), with the same
     * contract: `node` anchors the table, `to` is the post-move index, and the
     * whole drag commits as one [`Operation::ReplaceTable`].
     *
     * Every row's cell at `from` moves together with the shared `w:tblGrid`
     * entry, so column widths travel with the column instead of staying behind.
     *
     * **Merged cells.** A vertical merge (`w:vMerge`) lives entirely inside one
     * column, so the whole `restart`/`continue` run travels with the column and
     * vertically merged tables are moved normally. A **horizontal** merge
     * (`w:gridSpan` greater than 1) makes one cell occupy several grid columns,
     * so the grid index a drag reports does not identify a cell at all; such a
     * table is refused with a reason naming the row, rather than moved by an
     * index that means something different in every row. A row whose cell count
     * disagrees with the grid width is refused for the same reason.
     *
     * **Complexity: O(rows)** — one clone plus a `remove`/`insert` per row.
     */
    moveTableColumn(node: string, from: number, to: number): EditResult;
    /**
     * Moves the row at `from` so that it ends up at row index `to` — the commit
     * behind a drag on the row gutter (`docs/141` §4.2.3). One undoable
     * [`Operation::ReplaceTable`] under `HistoryKind::TableStructure`, so a drag
     * is one undo step and no new engine operation is needed.
     *
     * `node` is any node inside the table (the gutter's anchor cell). Both
     * indices are 0-based, and `to` is the index the row occupies **after** the
     * move — what a drop target reads directly, with no off-by-one for the
     * caller to get wrong when dragging downwards.
     *
     * **Merged cells.** A horizontal merge (`w:gridSpan`) lives entirely inside
     * one row, so a row move can never tear one and horizontally merged tables
     * are moved normally. A **vertical** merge (`w:vMerge`) spans rows, and a
     * move would tear one in two ways: lifting a row out of a merge run, or
     * dropping a row into the middle of one. Both are refused with a reason
     * naming the row — a torn `restart`/`continue` pair silently changes which
     * cells are one cell, which is exactly the corruption this must not write.
     *
     * **Complexity: O(rows + cells)** — one clone of the table plus a `remove`
     * and an `insert` on the row vector. No walk of the document and no walk of
     * cell content, so a drag stays O(1) in document size.
     */
    moveTableRow(node: string, from: number, to: number): EditResult;
    /**
     * The **NodeId in THIS document** that a change record's story + path names
     * — the one coordinate a comparison carries that survives into a live
     * editing session.
     *
     * # Why a host cannot do this itself, and why it must not try
     *
     * `DiffAnchor` has a `node`, and it is a trap: both sides of a comparison
     * are parsed by the diff facade and ids are minted per import, so that id
     * addresses a throwaway parse whose counter restarted at 1. The editor's
     * own `navigateToReviewAnchor` takes `{node, start, end}` — a byte-for-byte
     * match for `DiffAnchor` — so handing it one scrolls silently to an
     * unrelated paragraph that happens to hold the same ordinal id. Wrong
     * destination, no error, and nothing to tell the reader from.
     *
     * `DiffAnchor::path` is the coordinate that survives, and resolving it is
     * not a walk a host should write: the projection's block sequence is not the
     * model's block list (a table contributes rows and cells, which are not
     * `BlockNode`s; a block-level content control contributes itself *and* is
     * descended into). `misty_docs_diff::projection::block_at_path` reuses the
     * walk that PRODUCED the path, so producer and resolver cannot disagree —
     * and `apply_diff_as_revisions` already goes through it. This is that
     * resolver, exposed, which is all that was ever missing.
     *
     * `story` and `path` are the JSON of the anchor's own two fields.
     *
     * `None` — never a guess — when either argument is unreadable, when the path
     * names a row or a cell rather than a block, when it leaves this document's
     * shape (a stale path against a document edited since the comparison), when
     * the story is one this document does not have, and when the block it names
     * is not a paragraph. A caller that gets `None` must decline to navigate;
     * that is the whole reason this returns an option rather than a best guess.
     *
     * Complexity: **O(depth)**. One call per click, so navigation is O(1) in
     * document size (`docs/107` §4).
     */
    nodeAtStoryPath(story: string, path: string): string | undefined;
    /**
     * Every footnote and endnote reference in the body, in document order, as
     * JSON `[{kind, node, offset}]`. O(blocks).
     */
    noteReferences(): string;
    /**
     * The footnote (`kind` `"footnote"`) or endnote (`"endnote"`) options the
     * section holding paragraph `node` resolves to, as JSON:
     * `{position, numberFormat, start, restart, sections}`, with the model's
     * own tokens (`pageBottom`, `lowerRoman`, `eachSection`, …). O(blocks) to
     * find the section.
     *
     * # Errors
     *
     * An unknown `kind`.
     */
    noteSettings(kind: string, node: string): string;
    objectAt(page: number, x_twip: number, y_twip: number): ObjectHitPayload | undefined;
    /**
     * Returns the current source crop as normalized edge fractions. A zero
     * vector means the whole source is visible; `None` means the identity is
     * not a croppable picture. The lookup walks every supported document
     * surface so the host never resets an imported crop just because the
     * picture lives in a table, text box, header, or footer.
     */
    objectCrop(node: string): Float64Array | undefined;
    /**
     * Resolves the deepest painted descendant of multi-child group `root` at a
     * page-local point. Ordinary `objectAt` deliberately returns the group root
     * so initial selection is a unit; double-click uses this bounded second
     * query to descend without the host reconstructing group geometry.
     */
    objectDescendantAt(root: string, page: number, x_twip: number, y_twip: number): ObjectHitPayload | undefined;
    /**
     * The paint-ordered leaf references inside multi-child group `root`, as
     * JSON entries with the same identity/capability schema as `objectOrder`.
     * Keyboard Enter uses the first entry to descend into a selected group.
     */
    objectDescendants(root: string): string;
    /**
     * Sets or clears an object's alt text (`wp:docPr@descr`) as one undoable action
     * (`SetObjectDescr`). `descr` is the new text, or `None` to clear it. Errors if
     * `node` is not an alt-text-bearing object (an inline or floating drawing), or
     * the text is empty / longer than the model's byte bound.
     * The object `node`'s current alt text (`wp:docPr@descr`), or `None` when it
     * has none or does not resolve to a drawing. Lets a host prefill an alt-text
     * editor with the existing description instead of blind-overwriting it.
     */
    objectDescr(node: string): string | undefined;
    /**
     * The current authored extent of the object `node` as `[widthEmu, heightEmu]`
     * (EMU), or the *placed* size (converted from the twip rect) when the object
     * has no authored extent — the base a drag-resize scales from. Empty if
     * `node` is not a currently placed selectable object.
     */
    objectExtent(node: string): Float64Array;
    /**
     * The object `node`'s own UNROTATED frame plus the angle painted about its
     * centre: `[page, xTwip, yTwip, wTwip, hTwip, rotationMilliDegrees]`.
     * Empty if `node` is not a currently placed selectable object.
     *
     * This is [`object_rect`](Self::object_rect) plus the one fact a host
     * cannot derive from a rectangle. It exists because chrome for a rotated
     * object needs BOTH: the frame says how big the object is in its own space
     * (which is what a resize drag computes in, exactly as ONLYOFFICE's
     * `hitToHandles` inverts the transform before hit-testing), and the angle
     * says where that space sits on the page.
     *
     * The angle is in THOUSANDTHS of a degree rather than OOXML's 60000ths
     * because the vector is `i32` — the same flat-integer shape as every other
     * geometry getter here — and a thousandth of a degree moves a grip on a
     * 10-inch object by about 0.0001 inch, well under a device pixel.
     *
     * **O(objects) over the placed layout**, one pass, same as `objectRect`.
     */
    objectFrame(node: string): Int32Array;
    /**
     * The supported resize-handle centers of the selected object `node`, as a
     * flat `[page, cxTwip, cyTwip, kind]` per handle (docs/85 §3.3
     * `objectHandles`), in the order NW, N, NE, E, SE, S, SW, W (`kind` = that
     * index). Every resizable object — inline or floating — offers all eight,
     * which is what Word, Google Docs and ONLYOFFICE offer and what a user
     * reaches for. The carrier decides what the COMMIT writes, not which grips
     * exist: a float updates anchor and extent together, an inline updates its
     * extent and keeps the flow origin the paragraph gave it (so a north or
     * west drag previews with the opposite edge pinned and lands as a pure
     * size change). A ROTATED object gets its eight too, turned with it: the
     * centers below are computed on the object's own unrotated frame and then
     * rotated about that frame's centre, so a grip is drawn on the corner the
     * user sees. The set is empty only for a group whose members cannot be
     * scaled exactly.
     *
     * An object that can be rotated also gets a NINTH entry, `kind` 8 — the
     * rotation grip, anchored on the (rotated) midpoint of its top edge. It is
     * offered independently of resize, so an object that can be turned but not
     * resized still gets it. `objectFrame` publishes the angle the host needs to
     * push it out along the object's own axis and to turn the grip cursors.
     *
     * The frontend paints a fixed screen-size grip
     * centered at each — engine-drawn chrome from the object's placed rect, so
     * it matches the raster with zero drift (docs/58). Empty if `node` is not
     * placed or its reference has neither a compatible exact-inverse resize
     * command nor a painted rotation.
     */
    objectHandles(node: string): Int32Array;
    /**
     * Every selectable object in the document, in paint order, as JSON. Each
     * entry carries the stable `{surface, root, subject, path}` reference,
     * compatibility alias `node = subject`, `kind`, `page`, legacy `anchored`,
     * and the explicit structural capability bits consumed by the host
     * (docs/101 UXOBJ-001/002).
     *
     * Floating objects are otherwise reachable only by pointing at them:
     * `objectAt` needs a coordinate, so a keyboard user cannot select an image
     * or text box at all, and a screen reader cannot find a text box while
     * reading body text because it floats above the text layer. This is the
     * ordered list Tab / Shift+Tab traversal walks (docs/85 §8d, Q1) — Word
     * cycles floating objects with Tab once one is selected, and Word for the
     * web moves between graphics the same way.
     */
    objectOrder(): string;
    /**
     * The full OOXML position of the object `node`, as the JSON a Layout ▸
     * Position dialog is drawn from — or `""` if `node` is not an object.
     *
     * ```json
     * {"floating":true,
     *  "horizontal":{"relativeFrom":"column","offsetEmu":0},
     *  "vertical":{"relativeFrom":"paragraph","align":"top"},
     *  "wrap":"square","behindDoc":false,
     *  "wrapDistances":{"topEmu":0,"bottomEmu":0,"startEmu":114300,"endEmu":114300},
     *  "zOrder":3}
     * ```
     *
     * An inline object answers `{"floating":false}` and nothing else, because
     * an inline object HAS no anchor — reporting a position for it would
     * invent one. Every token is the OOXML token (`ST_RelFromH`,
     * `ST_RelFromV`, `ST_AlignH`, `ST_AlignV`), so a host never has to
     * translate and a value read here can be written straight back.
     *
     * **O(document), ONE walk.**
     */
    objectPosition(node: string): string;
    /**
     * The placed rectangle of the object `node`, as `[page, xTwip, yTwip,
     * wTwip, hTwip]` — the geometry the frontend paints the selection outline
     * from (docs/85 §3.3 `objectRect`). Empty if `node` is not a currently
     * placed selectable object.
     */
    objectRect(node: string): Int32Array;
    /**
     * The rotation and flips of the object `node`, as
     * `{"rotationDegrees":45.0,"flipH":false,"flipV":false}` — or `""` if
     * `node` is not an object that models them.
     *
     * Degrees rather than the 60000ths OOXML stores, because a host draws a
     * rotation handle in degrees and doing the division in JS would put the
     * unit conversion in two places.
     *
     * **O(document), ONE walk.**
     */
    objectTransform(node: string): string;
    /**
     * The current wrap mode of a floating object as one of the
     * [`set_object_wrap`](Self::set_object_wrap) tokens, or `""` if `node` is not
     * a floating object — drives the context bar's active-wrap reflection.
     */
    objectWrap(node: string): string;
    /**
     * The page borders of the section holding `node` — the Page Borders dialog's
     * read side (HF-193) — as JSON:
     * `{"section": id, "sections": [every section id, in order], "borders": {…}}`,
     * where `borders` is the model's own camelCase `PageBorders` shape (`display`,
     * `offsetFrom`, and `top`/`bottom`/`start`/`end` edges, each absent when unset).
     * `null` only when the document has no section at all.
     *
     * O(document): resolving `node` to its section is a document walk
     * (`section_of`). Call it when the dialog opens, not per frame.
     */
    pageBorders(node: string): string;
    /**
     * Page background as #rrggbb; empty means automatic white.
     */
    pageColor(): string;
    /**
     * One PAGE's geometry (width + side margins, in twips) — what the horizontal
     * ruler draws its scale and margin zones from.
     *
     * Takes the page because the answer differs per page, and the ruler has to
     * describe the page the caret is on. This replaced a `pageGeometry()` that
     * returned `default_config` — the document's OPENING section — for every
     * page. On a document whose second section turns landscape, the ruler kept
     * the portrait width and the portrait margins: the scale was wrong, so the
     * inch ticks were wrong, and the shaded margin zones did not line up with
     * the paper underneath them. The neighbouring [`pageSetup`](Self::page_setup)
     * already carried a warning that it "is not the answer to any question about
     * a page the user is looking at"; the ruler was asking exactly that question
     * of exactly that kind of accessor.
     *
     * Complexity: O(1). The section list is short and indexed by the page's own
     * `section` id, so this is safe to call on every zoom and scroll — which the
     * ruler does. Deliberately NOT keyed by a node id: `section_of` builds a
     * paragraph index and walks the document, and per-interaction work must be
     * O(1) in document size (`docs/107` §4).
     *
     * # Errors
     * When `index` is not a page of this document.
     */
    pageRulerGeometry(index: number): RulerGeometry;
    /**
     * All section geometries plus the section containing `node` as the current
     * selection context. The host uses this to make Page Setup explicitly
     * section-aware instead of silently editing only the first section.
     */
    pageSetupSections(node: string): string;
    /**
     * The first section's full page-setup geometry (page size, margins, and
     * orientation) as a JSON object — the document's OPENING geometry. `null` if
     * the document has no section (should not occur for an imported DOCX, which
     * always carries at least one).
     *
     * Not the answer to any question about a page the user is looking at: on a
     * document whose later section changes orientation or margins this describes
     * pages the user may never see. Use
     * [`pageSetupSections`](Self::page_setup_sections) for the dialog and
     * [`runningBands`](Self::running_bands) for a page's own bands.
     */
    pageSetup(): string;
    /**
     * The page box size of page `index` (0-based), in twips, resolved against
     * that page's own section (`w:sectPr`) so multi-section documents report
     * per-section geometry.
     *
     * Throws if `index` is out of range.
     */
    pageSize(index: number): PageSize;
    /**
     * Returns effective paragraph advanced settings as JSON. Complexity: O(document).
     */
    paragraphAdvanced(node: string): string;
    /**
     * The paragraph's border edges as a bitmask — top=1, bottom=2, left=4, right=8 —
     * for reflecting which edge presets are active in the paragraph menu.
     */
    paragraphBorderEdges(node: string): number;
    /**
     * Returns all effective border properties as JSON. Complexity: O(document).
     */
    paragraphBorders(node: string): string;
    /**
     * The paragraph's line-and-page-break flags (keep-with-next, keep-lines,
     * page-break-before) for reflecting the paragraph-properties inspector.
     */
    paragraphFlags(node: string): ParagraphFlags;
    /**
     * The paragraph's indentation (left/right/first-line/hanging, in twips; 0 when
     * unset) — for positioning the ruler's indent markers.
     */
    paragraphIndent(node: string): Indents;
    /**
     * The byte length of paragraph `node`'s text (triple-click paragraph select).
     */
    paragraphLength(node: string): number;
    /**
     * The paragraph's shading fill as a packed `0xRRGGBB` int, or `-1` when unset —
     * for the paragraph-properties inspector's shading swatch.
     */
    paragraphShadingAt(node: string): number;
    /**
     * The paragraph's **effective** spacing (space before/after in twips, and
     * line spacing) — for the toolbar's line-&-paragraph-spacing menu to tick a
     * preset and fill its value boxes. `-1` means unset for before/after;
     * `line_rule` is `0` auto (percent), `1` atLeast, `2` exact (twips); the
     * `*FromStyle` flags say whether the value was inherited.
     *
     * Resolved through the style cascade, not read off `w:pPr`. A direct read
     * reports "nothing set" for every paragraph of a document that puts its
     * spacing in `Normal`, which is most of them — see [`ParagraphSpacing`].
     *
     * **Complexity: O(document)** because resolving `node` to its paragraph is a
     * block-surface walk (`paragraph_properties`), plus O(style chain) to
     * cascade. Call it once per selection change, never in a loop over nodes.
     */
    paragraphSpacing(node: string): ParagraphSpacing;
    /**
     * The name of the paragraph style applied at `node` (empty if none) — for
     * reflecting the current style in a dropdown.
     */
    paragraphStyleAt(node: string): string;
    /**
     * Returns position/alignment/leader triples. Complexity: O(document + tabs).
     */
    paragraphTabsWithLeaders(node: string): Int32Array;
    /**
     * The paragraph's explicit tab stops as a flat `[pos0, code0, pos1, code1, …]`
     * (position in twips, alignment code 0 start / 1 center / 2 end / 3 decimal /
     * 4 bar) — what the ruler renders its tab glyphs from.
     */
    paragraphTabs(node: string): Int32Array;
    /**
     * Editing-mode paste of **externally**-parsed structure (foreign HTML: an
     * Excel/Word/Google-Docs/web `<table>` or `<ul>`/`<ol>`), reconstructed as
     * real tables and bullet/numbered list paragraphs at a **collapsed caret in a
     * body paragraph**, as one undoable action. Distinct from
     * [`paste_structured`](Self::paste_structured) (the model-native round-trip of
     * an *internal* Misty Docs copy): the fragment is a small JS-built contract
     * (`ExternalFragment`) so the clipboard bridge never hand-writes model node
     * ids or numbering instances — run formatting rides the same `ClipboardRun`
     * the flat rich paste already uses, and each list paragraph names a
     * `{ ordered, level }` bound to a real numbering instance here via
     * `ensure_list`. Rejects a non-collapsed selection or a
     * caret outside a top-level body paragraph (the caller falls back to the flat
     * rich-run paste), matching `paste_structured`'s target contract. Text,
     * formatting, links, tables, and list levels survive; merged cells and deep
     * nesting degrade gracefully to a valid rectangular table / flat levels.
     */
    pasteExternalStructured(start_node: string, start_offset: number, end_node: string, end_offset: number, fragment_json: string): EditResult;
    /**
     * Replaces the selection (if any) with a rich-run clipboard fragment — the
     * paste counterpart of [`copy_rich_runs`](Self::copy_rich_runs). Builds one
     * `InsertText`/`FormatText`/`SetHyperlink`/`SplitParagraph` op per run or
     * paragraph-break marker and commits them as a single undoable action (the
     * same atomic multi-op batching `replaceSelection` and `insertStyledText`
     * already use). `runs_json` must be a JSON array in the shape
     * `copyRichRuns` produces.
     */
    pasteRichRuns(start_node: string, start_offset: number, end_node: string, end_offset: number, runs_json: string): EditResult;
    /**
     * Pastes a [`copy_structured`](Self::copy_structured) fragment at a **collapsed
     * caret in a body paragraph**, reconstructing the copied paragraphs and tables
     * with fresh ids as one undoable action. Rejects a non-collapsed selection or a
     * caret inside a table cell / SDT (the caller falls back to the flat rich-run
     * paste for those), so the reconstruction target is always the document body.
     * Inline content is carried **whole**: text and formatting, hyperlinks,
     * pictures and anchored pictures, fields, text boxes, groups, embedded
     * objects, inline content controls, tracked changes, math, symbols, rules,
     * hyphens and positional tabs, each with a fresh id. The five reference
     * families a same-document copy cannot duplicate — bookmark markers, comment
     * reference/range markers, note references, paragraph-spanning field-range
     * markers, and tracked-move markers — are dropped and **reported** through
     * [`EditResult::paste_loss`](EditResult::paste_loss) so the host can say so;
     * `misty_docs_edit::clone` documents why each one cannot be carried. Nothing
     * is discarded silently.
     */
    pasteStructured(start_node: string, start_offset: number, end_node: string, end_offset: number, fragment_json: string): EditResult;
    /**
     * The PDF this session was opened from, byte for byte, for the PDF
     * module to import again (to reflow it, or to read its scans).
     * `undefined` when the session is not PDF-origin. O(original): a copy.
     */
    pdfOriginal(): Uint8Array | undefined;
    /**
     * Word's and ONLYOFFICE's Save as Picture (`DocumentHolder.js`
     * `textSaveAsPicture`), for a picture: the picture's image file exactly as
     * the package holds it — the original bytes, uncropped, at full
     * resolution, which is what Word saves — or `undefined` when `node` is not
     * a standalone picture or its bytes are not in the package (`docs/109`
     * RM-29). Its type is [`picture_media_type`](Self::picture_media_type).
     *
     * **O(document)** for the walk, plus one copy of the image.
     */
    pictureBytes(node: string): Uint8Array | undefined;
    /**
     * The MIME type of [`picture_bytes`](Self::picture_bytes) (`image/png`,
     * `image/jpeg`, …), or `undefined` with it. O(document).
     */
    pictureMediaType(node: string): string | undefined;
    /**
     * The natural size of the picture `node`'s WHOLE source image, as
     * `[widthEmu, heightEmu]` at 96 DPI (9525 EMU per pixel, the rate
     * `insertImage` places a picture at), or an empty vector when the size is
     * not known: `node` is not a standalone picture (a group member's size is in
     * group coordinates), its bytes are not in the package, or the format
     * states no size in its header (TIFF, WebP need a decoder this engine does
     * not carry).
     *
     * The read face of Reset size (ONLYOFFICE's Actual Size, `ImageSettings.js`
     * `setOriginalSize` over `asc_getCropOriginalImageSize`) and of Crop to Fit
     * and Crop to Fill (`asc_cropFit` / `asc_cropFill`), which need the source's
     * proportions (`docs/109` RM-29). The size is read from the image header on
     * each call rather than stored at insert, so it is right for an imported
     * picture as well as for one inserted here.
     *
     * **O(document)** for the one walk that finds the picture, plus O(header).
     */
    pictureNaturalSize(node: string): Float64Array;
    /**
     * The body paragraphs with content on pages `first_page..=last_page`
     * (1-based), in document order, as a JSON array of
     * `{"node": id, "text": plain text, "language": shared w:lang or ""}` —
     * everything a proofing pass reads about the visible pages, in **one**
     * call (`docs/architecture/180` E2, `109` HF-411).
     *
     * It replaces a host walk that made about five engine calls per paragraph
     * (`hitTest`, `moveCaret`, `caretRect`, `paragraphLength`, `copyText`,
     * `languageAt`), most of them `O(document)` each: `caretRect` built the
     * line boxes of the whole document to answer which page a paragraph was
     * on, and measured 466 ms per keystroke at 20,000 paragraphs.
     *
     * Pattern: a **finger search** — memoization with validation on use, the
     * same shape as `misty_docs_model::v1::locate`'s route hint. The pages
     * name their paragraphs (`O(window)`), and the model blocks that hold them
     * are found by searching outward from where the previous call found its
     * window. A stale finger costs a longer search, never a wrong answer: a
     * block is accepted only if it really holds a paragraph from the window.
     * Proofing asks about the same pages after every keystroke, so the
     * search is `O(window)` on the path that runs per keystroke, and
     * `O(distance scrolled)` once after a jump.
     *
     * Body only, as before: header, footer, note and text-box stories are
     * proofed by nothing yet (`docs/146` §8).
     */
    proofWindow(first_page: number, last_page: number): string;
    /**
     * Installs, changes or lifts the editing restriction with Word's password
     * semantics, as one undoable action (Word's Restrict Editing and Stop
     * Protection; ONLYOFFICE's `asc_setDocumentProtection`).
     *
     * `edit`, `enforcement` and `formatting` are
     * [`set_document_protection`](WasmDocument::set_document_protection)'s.
     *
     * * When the current restriction carries a password this editor can check,
     *   `current_password` must match it, or the call is refused with
     *   `document.protection-wrong-password` and nothing changes — that is Word's
     *   Stop Protection asking for the password.
     * * `new_password`, when non-empty and a restriction is being installed, is
     *   stored as the verifier Word 2013+ writes, salted with `salt` (16 bytes,
     *   which the host draws from `crypto.getRandomValues`). Empty means no
     *   password.
     *
     * # Errors
     *
     * The refusal above, an unknown `edit` token, a salt of the wrong length, or
     * the choke point refusing the operation. O(spin count) once.
     */
    protectDocument(edit: string | null | undefined, enforcement: boolean, formatting: boolean, current_password?: string | null, new_password?: string | null, salt?: Uint8Array | number[] | null): EditResult;
    /**
     * Whether the restriction carries a password, and whether this editor can
     * check it: `{"present":bool,"verifiable":bool}`. A password that is present
     * and not verifiable (an algorithm or spin count this build does not check)
     * is the one case where a change here removes it without asking — the
     * dialog says so before Apply. O(16).
     */
    protectionPassword(): string;
    /**
     * Paste as picture: lays `runs_json` (the `pasteRichRuns` payload) out at the
     * width of the column holding `node`, with this document's styles and fonts,
     * and returns it painted at `dpi` as a PNG trimmed to its ink. Does not
     * change the document; insert the result with `insertImage`.
     *
     * Throws (with a refusal code) when the clipboard has nothing visible
     * (`paste.picture-empty`) or would make a picture too large to allocate
     * (`paste.picture-too-large`).
     */
    rasterizeClipboard(node: string, runs_json: string, dpi: number): PictureRaster;
    /**
     * Redoes the last undone action.
     *
     * All-or-nothing on the same terms as [`Self::undo`]: a group that cannot
     * apply leaves the document untouched and the redo step where it was.
     */
    redo(): EditResult;
    /**
     * The cross-reference targets of one reference type, as `"{node}\t{text}"`
     * rows in document order.
     *
     * `kind` is `"heading"`, `"bookmark"`, `"footnote"`, `"endnote"`, or a
     * caption label (`"Figure"`, `"Table"`, or any label the document uses) —
     * Word's *Reference type* list. An unknown label is not an error, so a host
     * offering a label the document has since stopped using gets an empty list
     * and says so, instead of throwing.
     *
     * **O(document), ONE walk.**
     */
    referenceTargets(kind: string): string[];
    /**
     * The over-wide tables on reflow tile `index`, as JSON:
     * `[{ "table": id, "topTwip", "heightTwip", "scrollWidthTwip",
     * "viewportTwip", "offsetTwip" }]`, top to bottom (`docs/151` §6.3d).
     *
     * In a reflowed column a top-level table keeps the width its document
     * declares (`MeasureFit::Scroll`), and the part past the tile is reached the
     * way Google Docs' pageless view reaches it: a horizontal scroller of the
     * table's own. This is what a host needs to put one there — the band the
     * table occupies on this tile, the width the scroller spans, the width it
     * shows, and where it is scrolled to now. `[]` on paper, and for a tile whose
     * tables all fit.
     *
     * Complexity: `O(fragments on the tile)`, plus each over-wide table's own
     * rows to find its widest — never the document.
     */
    reflowTableOverflows(index: number): string;
    /**
     * Registers a host-provided font (e.g. a network-fetched Noto face) as a
     * **coverage fallback** for the given ISO-15924 scripts (`"Hani"`, `"Hira"`,
     * `"Kana"`, `"Hang"`, …), then re-paginates so runs the bundled faces miss now
     * shape and render with it. This is the browser half of the font-provisioning
     * strategy — the single host-populatable seam.
     *
     * `scripts` may be empty to register the face without wiring script fallback
     * (see [`WasmDocument::register_font`]).
     */
    registerFallbackFont(bytes: Uint8Array | number[], scripts: string[]): void;
    /**
     * Registers a host-provided font by family (no script-fallback wiring), then
     * re-paginates. Use when a document names a face the host can supply directly;
     * for CJK / complex-script coverage prefer
     * [`register_fallback_font`](Self::register_fallback_font).
     */
    registerFont(bytes: Uint8Array | number[]): void;
    /**
     * Registers a bounded batch of host-provided named-family fonts and
     * re-paginates exactly once. `bytes` is the concatenation of every font blob;
     * `lengths` gives each blob's byte length in the same order.
     *
     * The packed form keeps the JS↔WASM ABI simple and avoids one complete
     * document reflow per face when the browser provisions the Roboto/Noto
     * families before first paint.
     */
    registerFonts(bytes: Uint8Array | number[], lengths: Uint32Array | number[]): void;
    /**
     * Word's Remove Content Control: the control goes and its content stays,
     * as one undoable action.
     *
     * # Errors
     * No such control, or one locked against deletion.
     */
    removeContentControl(id: string): EditResult;
    /**
     * Removes the hyperlink wrapper occupying exactly the supplied selection,
     * preserving its linked text and formatting.
     */
    removeHyperlink(node: string, start: number, end: number): EditResult;
    /**
     * Removes the header or footer the page shows (Word's Remove Header,
     * ONLYOFFICE's `asc_RemoveHeader`), from this section's pages and the
     * sections linked to it, never from an earlier section's — see
     * `misty_docs_command::sections::remove_running_content`. One undoable
     * action; `(node, offset)` is the caret to keep, normally the body position
     * the host returns to.
     *
     * # Errors
     * When the page shows no such band, or the choke point refuses.
     */
    removeRunningContent(region: string, page: number, node: string, offset: number): EditResult;
    /**
     * Removes the tab stop at exactly `position_twips` over the selection.
     */
    removeTabStop(start_node: string, start_offset: number, end_node: string, end_offset: number, position_twips: number): EditResult;
    /**
     * Removes a table of contents or figures as a unit: its field definition
     * and every entry paragraph, one undoable action. `id` as for
     * [`updateTableOfContents`](Self::update_table_of_contents).
     *
     * # Errors
     * No such table; several and `id` was empty.
     */
    removeTableOfContents(id: string): EditResult;
    /**
     * Renames the bookmark with the 32-hex `id` to `name`. One undoable action.
     * Rejects an unknown id or an empty/oversized name.
     */
    renameBookmark(id: string, name: string): EditResult;
    /**
     * Rasterizes page `index` (0-based) at `dpi` device pixels per inch and
     * returns raw premultiplied RGBA8888 the frontend blits via `putImageData`.
     *
     * Throws if `index` is out of range or the surface size is invalid.
     */
    renderPage(index: number, dpi: number): PageBitmap;
    /**
     * Rasterises over-wide table `table`'s band on tile `index` at its FULL
     * width and at offset zero — `scrollWidthTwip` by `heightTwip` from
     * `reflowTableOverflows` — so a host can put it in a native scroll container
     * and let the compositor scroll it. A scroll gesture then costs no raster at
     * all; only an edit to the table, which repaints its tile, re-rasterises it.
     *
     * Same pixels as `renderPage` would paint for those rows, from the same
     * composer and the same layout (the markup one while changes are shown).
     *
     * Throws when the tile has no such over-wide table.
     */
    renderReflowTableStrip(index: number, table: string, dpi: number): PageBitmap;
    /**
     * Word's **Change Picture** and Docs' **Replace image**: swaps the picture
     * `node`'s image for `bytes` (a `mime` of the kinds `insertImage` takes,
     * whose natural size is `width_emu` x `height_emu`) as ONE undoable action,
     * keeping everything the user set on the object.
     *
     * Kept: the anchor and the position, the text wrap, the stacking order, the
     * rotation and flips, the border, the hyperlink and the alt text — every
     * field but the three below, because the picture node itself is kept and
     * only those three are rewritten. The workaround this replaces (delete, then
     * insert) lost all of them (`docs/109` HF-252).
     *
     * Rewritten, each deliberately:
     *
     * * the media reference, to a newly registered part (the old part stays in
     *   the package until nothing references it, which is export's rule);
     * * the extent, to the new image FITTED INSIDE the old frame at the new
     *   image's own proportions, so a portrait photo replacing a landscape one is
     *   neither stretched nor allowed to grow the layout — Word's behaviour;
     * * the crop, cleared: it is a fraction of the OLD image's pixels and means
     *   nothing about the new one.
     *
     * The registration and the rewrite are one transaction, registration first,
     * for the reason `insertImage` gives: an operation must never be ordered
     * before the thing it references.
     *
     * # Errors
     *
     * An unsupported `mime`, empty bytes, a non-positive size, or a `node` that
     * is not a picture.
     *
     * **O(document), ONE walk** to resolve the paragraph, then O(its inlines).
     */
    replacePicture(node: string, bytes: Uint8Array | number[], width_emu: number, height_emu: number, mime: string): EditResult;
    /**
     * Replaces MANY ranges, each with its own text, as ONE undoable action:
     * regular-expression Replace All, where `$1` expands differently per
     * match. The arrays are parallel and the ranges must arrive in DESCENDING
     * document order (last match first), the contract `replaceRanges` has, so
     * applying one never shifts a range not yet applied.
     */
    replaceRangesEach(start_nodes: string[], start_offsets: Uint32Array | number[], end_nodes: string[], end_offsets: Uint32Array | number[], texts: string[]): EditResult;
    /**
     * Replaces MANY ranges with the same text as ONE undoable action (Replace
     * All). The caller supplies the match ranges as four parallel arrays and must
     * pass them in DESCENDING document order (last match first), so applying each
     * replacement in turn never shifts an earlier, not-yet-applied range's
     * offsets. Every range's delete+insert ops are concatenated into a single
     * action, so one Ctrl+Z undoes the whole Replace All (matching Word/Docs).
     */
    replaceRanges(start_nodes: string[], start_offsets: Uint32Array | number[], end_nodes: string[], end_offsets: Uint32Array | number[], text: string): EditResult;
    /**
     * Replaces a selection with `text` (type-over) as one undoable action.
     */
    replaceSelection(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string): EditResult;
    /**
     * [`reply_to_comment`](Self::reply_to_comment) with `@` mentions, as
     * [`add_comment_mentioning`](Self::add_comment_mentioning) takes them.
     */
    replyMentioning(parent: string, text: string, mentions: string, author?: string | null, initials?: string | null, date?: string | null): EditResult;
    /**
     * Adds a reply to an existing comment thread.
     */
    replyToComment(parent: string, text: string, author?: string | null, initials?: string | null, date?: string | null): EditResult;
    /**
     * Commits the final page-local rectangle of one handle drag as a single
     * exact-inverse history action (`UXOBJ-003`, doc 101 §7.3). Inline objects
     * replace extent only and therefore accept rectangles whose top-left did
     * not move. Floating drawings/text boxes replace extent plus a canonical
     * page-relative anchor. Eligible groups additionally scale their outer
     * `wp:extent` and the scale-bearing `a:xfrm` fields while retaining child
     * coordinates. The host previews freely but calls this exactly once on
     * pointer-up.
     */
    resizeObject(root: string, left_emu: number, top_emu: number, width_emu: number, height_emu: number): EditResult;
    /**
     * Resolves a click at `(x, y)` on `page` to a caret AND the story it lands
     * in, honouring the story currently open.
     *
     * This is the whole entry/exit rule in one place, which is why it exists:
     * the host used to infer "the user left the header" from a hit-test that
     * found no glyph, so clicking the empty right-hand end of a header line
     * threw the user out of the context they were typing in. Geometry decides
     * the story; content decides only the offset within it.
     *
     * Returns the caret plus `band` — `""` for the body — so the host applies
     * the answer instead of deriving it.
     */
    resolveClick(page: number, x_twip: number, y_twip: number): RunningHitPayload | undefined;
    /**
     * Restarts a numbered list at the caret's paragraph and carries the new
     * numbering instance through the contiguous following items at the same
     * level. Bullets and non-list paragraphs are rejected.
     */
    restartList(node: string): EditResult;
    /**
     * Restores the original pixels under an edited line box: removes its
     * patch and makes its text the recognised line again, unpainted. One
     * undoable action. O(document).
     *
     * # Errors
     *
     * `imageText.refused.notImageText` when the box was never edited.
     */
    restoreImageText(paragraph: string): EditResult;
    /**
     * Restores the definition saved when this document was opened. Imported
     * template definitions remain authoritative; no fabricated factory defaults.
     */
    restoreStyleDefault(name: string): EditResult;
    /**
     * Review inventory for the margin UI. Anchors use the same final-with-markup
     * byte projection as layout/editing, including collapsed deleted ranges.
     */
    reviewSummary(): string;
    /**
     * The comments that overlap one tracked-change/formatting revision —
     * the typed data (a `ReviewCommentSummaryJson` array, the same shape
     * [`comment_thread`](Self::comment_thread) returns) backing a review UI
     * that threads a comment card beneath the change it discusses (docs/81
     * REVIEW-GAP-012, "comment-to-revision overlap mapping"). A comment
     * overlaps a revision when their resolved anchor ranges lie in the same
     * paragraph and intersect in the shared final-with-markup byte space
     * that both [`list_comments`](Self::list_comments) and
     * [`list_revisions`](Self::list_revisions) already report. Ordered by
     * stable comment id. Errs if `revision` is not a known revision id.
     *
     * This is the read/overlap half of REVIEW-GAP-012 and changes no DOCX
     * comment-ownership semantics: it invents no model link between a
     * comment and a revision, it only reports where their existing anchor
     * ranges coincide. Authoring a reply *to* a revision is `addComment`
     * over that revision's own anchor range (available from
     * [`list_revisions`](Self::list_revisions)); the new comment then
     * appears here. A pure deletion revision is zero-width in the
     * final-with-markup projection, so it cannot itself carry a new
     * same-range comment anchor — that authoring case remains deferred
     * (docs/81 REVIEW-GAP-012).
     */
    revisionThread(revision: string): string;
    /**
     * One page's own running-content context, as JSON
     * `{section, sectionCount, headerTwips, footerTwips, headerLinked, footerLinked}`:
     * the margin bands to draw the header/footer boundary in, the 1-based section
     * the page belongs to, and whether each band is inherited.
     *
     * The host used to derive the bands from [`page_setup`](Self::page_setup),
     * which is the FIRST section's geometry — so on a document whose later
     * section changes orientation or margins the dashed header boundary was drawn
     * in the wrong place on every page of that section, and the label could not
     * say which section's header was open.
     */
    runningBands(page: number): string;
    /**
     * Resolves the first caret in the header/footer body **the given page
     * shows** — the model-side answer to "which running story am I editing".
     * This is deliberately model-based: a missed geometry probe must never be
     * interpreted as permission to replace an existing running story.
     *
     * `page` is not decoration. Running content is per SECTION, and a document
     * whose page 5 changed orientation has more than one: resolving the body from
     * `sections.first()` meant every header command edited section 1 no matter
     * which page the user was on, so the edit landed on pages the user was not
     * looking at and the page they WERE looking at never changed (the
     * body-vs-surface defect class, docs/104 T-01).
     *
     * There is deliberately **no fall-back to `default`** when the page's variant
     * is absent. The layout does not fall back either — `HeaderFooter::select`
     * returns the switched-on variant even when it is empty, because ECMA-376
     * §17.10.6 says `w:titlePg` with no `first` reference "shall create a new
     * blank header" rather than show the odd-page one. Falling back here returned
     * the `default` body's position for a page that paints its `first` variant,
     * and that position has no geometry on that page: the context opened,
     * `data-running-edit` was set, and NO CARET PAINTED, so the near-universal
     * "no header on page 1" document had a header the user could not type in.
     * `None` is the honest answer, and it is what routes the host to
     * [`createRunningContent`](Self::create_running_content) — the "shall create"
     * half of the same spec sentence.
     */
    runningContentCaret(region: string, page: number): HitPayload | undefined;
    runningHitTest(page: number, x_twip: number, y_twip: number): RunningHitPayload | undefined;
    /**
     * The Link to Previous state of one band on one page, as JSON
     * `{"section":2,"kind":"default","linked":true,"shown":true}`.
     *
     * `linked` is `null` on the first section's pages — there is no previous
     * section, which is the state ONLYOFFICE disables the control in
     * (`controller/HeaderFooterTab.js:247`) — and otherwise whether this
     * section declares the page's variant itself. `kind` is the variant the
     * page applies (first page, even page, or default), because linkage is per
     * variant (`docs/85` §8d Q7). `shown` says whether the band holds anything
     * visible, which is what Remove needs to be offered.
     *
     * O(sections).
     */
    runningLinkState(region: string, page: number): string;
    /**
     * The caret nearest `(x, y)` inside `band` on `page`, snapping from any
     * point in the band — the resolution to use while that band is open, where
     * empty space still belongs to the header. `None` if the band has no
     * content on that page.
     */
    runningSnap(page: number, x_twip: number, y_twip: number, band: string): RunningHitPayload | undefined;
    /**
     * Whether the first page of the section owning `page` uses its own
     * header/footer, and whether even pages do, as JSON `{ firstPage, evenOdd }`
     * — the read side of Word's two running-content toggles (docs/85 Q6).
     *
     * `w:titlePg` is per SECTION, so the answer depends on which page the user is
     * on; `w:evenAndOddHeaders` is document-scoped, as OOXML carries it.
     */
    runningVariants(page: number): string;
    /**
     * Every text-bearing paragraph as JSON `[[node, text], …]`, in the order
     * `findText` scans them (every surface: body, headers, footers, notes,
     * text boxes). Offsets into `text` are UTF-8 bytes, the unit every
     * position in this API uses. O(document).
     */
    searchableText(): string;
    /**
     * EVERY section's page-layout properties — vertical alignment and page
     * numbering — plus the section holding `node` as the current one. `null` only
     * when the document has no section at all.
     *
     * Shaped like [`pageSetupSections`](Self::page_setup_sections) and not like
     * [`lineNumbering`](Self::line_numbering) on purpose. The surfaces that show
     * these carry a Section dropdown, so a caret-only answer would paint the
     * caret's alignment under a dropdown reading "Section 2" — the exact defect
     * (one section's values shown while another's are written) that made
     * `pageSetupSections` a list in the first place. Line numbering and the
     * watermark can be caret-only because their surfaces have no such dropdown.
     *
     * Each value comes back in its ABSENT form when the section does not carry it
     * (`verticalAlignment: null` = top, `pageNumberStart: null` = continue from
     * the previous section), so a host reflecting this never has to hold a second
     * idea of what a default is.
     *
     * O(document): resolving `node` to its section is a document walk
     * (`section_of`). Call it when a surface opens, not per frame.
     */
    sectionLayout(node: string): string;
    /**
     * Effective uniform properties, with mixed values listed separately.
     */
    selectionCharacterFormat(sn: string, so: number, en: string, eo: number): string;
    /**
     * A new document holding only the selection `[start, end)`, laid out and
     * ready for `printDocument`. The caller frees it after printing. The live
     * document is not changed.
     */
    selectionDocument(start_node: string, start_offset: number, end_node: string, end_offset: number): WasmDocument;
    /**
     * Returns the ordered start or end edge of a selection. Selection ordering
     * belongs to the engine because anchors in different paragraphs cannot be
     * compared correctly by the browser host.
     */
    selectionEdge(start_node: string, start_offset: number, end_node: string, end_offset: number, toward_end: boolean): Caret;
    /**
     * The uniform format state across a (possibly multi-paragraph) selection — a
     * toggle is `true` only when every covered run in every covered paragraph sets
     * it.
     */
    selectionFormat(start_node: string, start_offset: number, end_node: string, end_offset: number): Format;
    /**
     * Reflects effective paragraph settings; flag states are 0 off, 1 on, 2 mixed.
     * Complexity: O(document + selected paragraphs), using one property index.
     */
    selectionParagraphAdvanced(sn: string, so: number, en: string, eo: number): string;
    /**
     * Uniform paragraph properties over every paragraph touched by the model
     * selection. Each value has an explicit mixed flag; booleans use state
     * 0=off, 1=on, 2=mixed.
     */
    selectionParagraphState(start_node: string, start_offset: number, end_node: string, end_offset: number): ParagraphState;
    /**
     * Highlight rectangles for a selection, flattened as `[page, x, y, w, h, …]`
     * (page-local twips), one 5-tuple per covered line-fragment. The range may
     * span nodes and pages and be given in either direction (a backward/upward
     * drag) — the endpoints are ordered in document order first.
     */
    selectionRects(start_node: string, start_offset: number, end_node: string, end_offset: number): Int32Array;
    /**
     * The uniform effective run styling of the selection
     * (size/color/authored-font/vert-align) for reflecting the current values in
     * the toolbar. Blank/zero means mixed or unset.
     */
    selectionRunStyle(start_node: string, start_offset: number, end_node: string, end_offset: number): RunStyle;
    /**
     * Sets or updates the host-supplied review identity that `addComment`,
     * `replyToComment`, and the `suggest*` tracked-change calls fall back to
     * when their own `author`/`initials` arguments are omitted. This is the
     * explicit host identity seam described in docs/68 and docs/82: the
     * engine has no built-in concept of "current user," never reads DOM
     * state, and never invents an author — the host calls this once (or
     * again whenever its active user changes) instead.
     *
     * `name` is required and trimmed; passing an empty/whitespace-only name
     * clears the active identity, after which authoring calls must supply an
     * explicit `author` or fail their existing empty-author validation.
     * `initials` is used as given (trimmed) when non-empty, otherwise derived
     * from up to the first two words of `name`. `id` is an opaque,
     * host-defined stable identifier (for example for deterministic per-author
     * coloring); Misty Docs never serializes it into the document or interprets it.
     */
    setActiveAuthor(name: string, initials?: string | null, id?: string | null): void;
    /**
     * Sets paragraph alignment over every paragraph the selection touches:
     * `"start"`, `"center"`, `"end"`, or `"justify"`.
     */
    setAlignment(start_node: string, start_offset: number, end_node: string, end_offset: number, align: string): EditResult;
    /**
     * Opts the active author in to `word/people.xml` presence info (`docs/175` §6.2): with a
     * provider and a user id, a saved DOCX names this author's `w15:person` with
     * `w15:presenceInfo w15:providerId w15:userId`, which is how Word itself links a signed-in
     * author to an account. Both empty, or either absent, opts out again.
     *
     * **Without this call no id of any kind enters a saved file** — the `68` §1 guarantee,
     * kept as the default. The host decides, because the file can leave the organisation.
     *
     * # Errors
     *
     * No active author to attach it to, or a value over its 255-byte bound (a refusal naming
     * the field, `identity-invalid`, never a truncation).
     */
    setAuthorPersistence(provider_id?: string | null, user_id?: string | null): void;
    /**
     * Applies a border `edges` preset to EVERY cell in the range
     * `anchor_node`..`focus_node`, in one edit and one undo entry. The presets are
     * [`setCellBorder`](Self::set_cell_border)'s, and so is `style`.
     *
     * # Errors
     * When the range refuses (see [`tableCellRange`](Self::table_cell_range)), or when
     * `style` is not one of the six line styles.
     */
    setCellBorderRange(anchor_node: string, focus_node: string, edges: string, r: number, g: number, b: number, size_eighth_points: number, style?: string | null): EditResult;
    /**
     * Applies a border `edges` preset to the cell containing `node`: `"none"`/`"box"`
     * clear-or-set the four cell edges; `"top"`/`"bottom"`/`"left"`/`"right"` toggle
     * one edge. Set edges use a line of `size_eighth_points` in the RGB, drawn in
     * `style`.
     *
     * `style` is one of `single`, `double`, `dotted`, `dashed`, `dotDash`, `dotDotDash` —
     * the six renderings `misty_docs_layout::flow` can actually draw apart (see
     * `border_style_token`). Omitting it means `single`, which is what this method did
     * before it took a style at all, so an existing host keeps working unchanged.
     *
     * # Errors
     * When the cell refuses, or when `style` is not one of the six.
     */
    setCellBorder(node: string, edges: string, r: number, g: number, b: number, size_eighth_points: number, style?: string | null): EditResult;
    /**
     * Sets or clears the background shading of EVERY cell in the range
     * `anchor_node`..`focus_node`, in one edit.
     *
     * This is the payoff of the cell range and the fix for `docs/109` HF-219:
     * select two cells, shade them, and both shade. Passing the same node twice
     * is a one-cell range, so this is a superset of
     * [`setCellShading`](Self::set_cell_shading).
     *
     * One action, therefore ONE undo entry for the whole block — not one per
     * cell.
     *
     * # Errors
     * When the range refuses (see [`tableCellRange`](Self::table_cell_range)).
     */
    setCellShadingRange(anchor_node: string, focus_node: string, r: number, g: number, b: number, clear: boolean): EditResult;
    /**
     * Sets or clears the background shading fill of the cell containing `node`.
     */
    setCellShading(node: string, r: number, g: number, b: number, clear: boolean): EditResult;
    /**
     * Sets the text direction (`horizontal`, `rotateDown`, `rotateUp`) of
     * every cell in the range between `anchor` and `focus` (`""` = the
     * anchor's cell), each merged cell once. One undoable step.
     *
     * # Errors
     * Not in a table, or an unknown direction.
     */
    setCellTextDirection(anchor: string, focus: string, direction: string): EditResult;
    /**
     * Sets the vertical text alignment of EVERY cell in the range
     * `anchor_node`..`focus_node` (`"top"` | `"center"` | `"bottom"`), in one
     * edit and one undo entry.
     *
     * # Errors
     * When the range refuses (see [`tableCellRange`](Self::table_cell_range)).
     */
    setCellVerticalAlignRange(anchor_node: string, focus_node: string, align: string): EditResult;
    /**
     * Sets the cell's vertical text alignment: `"top"` | `"center"` | `"bottom"`.
     */
    setCellVerticalAlign(node: string, align: string): EditResult;
    /**
     * Apply an advanced character patch across paragraphs as one undo action.
     */
    setCharacterFormat(sn: string, so: number, en: string, eo: number, json: string): EditResult;
    /**
     * Writes the chart anchored at `node` from the data editor's payload, as one
     * undoable action.
     *
     * `patch` is a `ChartDataView`-shaped JSON object carrying `kind`, `title`,
     * `legend`, `series`, `labels` and `cells`. Every field is authoritative —
     * the grid names the whole chart, because "row 3 changed" cannot express a
     * deleted row — and everything the grid does not show is carried across from
     * the existing projection rather than reset.
     *
     * One `SetChartDefinition` in one transaction, which is what makes the whole
     * change one undo entry and puts it behind the protection, review-mode and
     * windowed-layout gates every other edit goes through.
     *
     * # Errors
     *
     * When `node` is not a chart object; when this chart's data may not be
     * authored (a partial projection or a combination chart — each with its own
     * sentence and code);
     * when a cell is not a number; when a name or the title is longer than the
     * model can hold; when the grid is empty or past the model's ceilings; or
     * when the family named is one this build does not paint.
     *
     * # Complexity
     *
     * O(charts) to find the projection, O(series × rows) to build the new one,
     * plus the one `validate` the operation pays. Independent of document size,
     * so typing in a cell does not walk the document (`docs/107` §4).
     */
    setChartData(node: string, patch: string): EditResult;
    /**
     * Resolves or reopens an existing comment as one undoable review action.
     */
    setCommentResolved(comment: string, done: boolean): EditResult;
    /**
     * Applies the properties dialog's `patch` (JSON: `title`, `tag`, `color`,
     * `temporary`, `lockControl`, `lockContent`, `placeholder`, `items`,
     * `dateFormat`, `role`) to the control `id`, as one undoable action. A
     * control without a `w:id` is given one, so a role can name it. The role
     * goes to the sidecar (`form_roles.rs`), not the document.
     *
     * # Errors
     * No such control, a value over its bound, list entries on a control that
     * has none, a date format on one that is not a date picker, or an unknown
     * role.
     */
    setContentControlProperties(id: string, patch: string): EditResult;
    /**
     * Sets the document-wide default tab interval in one undoable transaction.
     * Complexity: O(document) for relayout.
     */
    setDefaultTabStop(node: string, offset: number, position_twips: number): EditResult;
    /**
     * Replaces the document's core properties from a JSON object in the same
     * shape [`document_properties`](Self::document_properties) returns — an
     * absent/`null` field clears that property. One undoable action.
     */
    setDocumentProperties(properties_json: string): EditResult;
    /**
     * Installs or lifts the document's editing restriction (Word's
     * Review ▸ Restrict Editing), as one undoable action — ADR-059.
     *
     * `edit` is `none`, `readOnly`, `comments`, `trackedChanges` or `forms`;
     * passing `null`/`undefined` removes `w:documentProtection` entirely, which is
     * Word's "Stop Protection". `enforcement` is Word's "Yes, Start Enforcing
     * Protection" and is ignored when `edit` is `null`.
     *
     * **This can always lift a restriction, including `readOnly`** — the operation
     * is exempt from the protection check for the reason
     * `misty_docs_edit::protection::refuse_if_protected` records: a batch is judged
     * on its worst operation, so without the exemption `readOnly` would be a
     * one-way door and the feature would be worse than not having it.
     *
     * **Who may do this: the local reader, and nobody else is checked.** There is
     * no participant grant yet (`152` §10 Q4), so any host that can open the
     * document can lift its restriction — which is exactly what Word does with an
     * **unpassworded** restriction. A password the file carries is kept and saved
     * but never asked for or verified: ADR-052 records that this is policy rather
     * than security, and verifying `w:hash`/`w:salt` would advertise a boundary
     * that does not exist (the legacy hash is removable by editing one XML
     * attribute). The value installed here carries NO verifier, so lifting or
     * changing a passworded restriction removes the password — what Word leaves
     * after its own Stop Protection — and Undo restores the old value, verifier
     * and all. `documentProtection().password` lets the host say so first.
     *
     * # Errors
     *
     * A refusal when `edit` is not one of the five tokens. O(1).
     */
    setDocumentProtection(edit: string | null | undefined, enforcement: boolean, formatting: boolean): EditResult;
    /**
     * Applies or removes a drop cap on the paragraph at `node` — Word's
     * Insert ▸ Drop Cap. One undoable action.
     *
     * `mode` is `"none"`, `"drop"` (in the text column) or `"margin"`. `lines` is
     * how many body lines the initial occupies (Word's range is 1..=10).
     *
     * Applying SPLITS the paragraph after its first character and frames the
     * leading half; removing JOINS the pair back together. That is what a drop cap
     * is in OOXML, and doing it any other way would produce a frame layout does
     * not recognise — `flow.rs` requires a framed paragraph of exactly one
     * character followed by another paragraph.
     */
    setDropCap(node: string, mode: string, lines: number): EditResult;
    /**
     * Resolves a page-local point inside a page's HEADER or FOOTER content, as
     * `{ node, offset, band }`, or `None` if the point is in neither band.
     *
     * Deliberately separate from [`hit_test`]: the body walk must keep
     * answering exactly as it does today — a click in the top margin still
     * snaps to the nearest body line — so entering a header stays a gesture the
     * host asks for rather than a side effect of clicking near the top of a
     * page. The host tries this first only when it means to (a double-click in
     * the margin band, or the header marker), and falls back to `hitTest`.
     *
     * The position it returns is an ordinary `NodeId` + offset, which the edit
     * ops already resolve wherever it lives (the surface resolution in
     * `misty-docs-edit`), so nothing downstream needs a sub-document address.
     *
     * [`hit_test`]: WasmDocument::hit_test
     * Declares the story the editor is in: `band` is `"header"`/`"footer"` with
     * the page whose copy is open, or `None` for the page body.
     *
     * Held once, as the editing context it is, rather than threaded through
     * every geometry call — where a single missed argument silently restores
     * the caret-on-the-wrong-page defect.
     */
    setEditContext(band?: string | null, page?: number | null): void;
    /**
     * Turns distinct even/odd headers and footers on or off (Word's "Different
     * Odd & Even Pages"). Document-scoped, as OOXML carries it.
     */
    setEvenOddVariant(enabled: boolean): EditResult;
    /**
     * Sets the first-line indent (relative to the left indent) to `twips` — the
     * ruler's top marker drag. Positive is a first-line indent; negative becomes a
     * hanging indent (mutually exclusive, as in Word); zero clears both.
     */
    setFirstLineIndent(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number): EditResult;
    /**
     * Turns the distinct first-page header/footer on or off for the section that
     * owns `page` (Word's "Different First Page", which is per section — it used
     * to always flip the first section, so on a multi-section document the toggle
     * changed a page the user was not looking at).
     */
    setFirstPageVariant(enabled: boolean, page: number): EditResult;
    /**
     * Replace the whole fold set at once, from a JSON array of node ids,
     * returning the new fold state as JSON.
     *
     * The restore half of [`fold_state`](Self::fold_state): a host that has to
     * expand a document for a moment — printing and export are the ones that
     * must (`print.mjs`, `AGENTS.md`'s no-silent-data-loss rule) — reads the
     * set, unfolds, does its work, and hands the same array back here.
     *
     * It exists rather than leaving the host to loop over
     * [`set_fold`](Self::set_fold) because that loop costs ONE re-layout per
     * heading: a reader who collapsed two hundred headings would pay two
     * hundred `O(document)` passes to get them back, which is the
     * lookup-in-a-loop shape `docs/116` names, one level up. This is one pass.
     *
     * Ids that are not headings **any more**, or not in the document at all,
     * are skipped rather than refused: the only caller is restoring a set this
     * engine itself produced, and a refusal would land inside its `finally`
     * and strand the reader on an expanded document. What was actually set
     * comes back in the returned state, so a skip is observable rather than
     * silent. A malformed payload IS refused — that is a host bug, not a
     * document change.
     *
     * Complexity: one document walk to resolve the heading set, then one
     * re-layout. `O(document)`, once, for a gesture — not per id.
     *
     * # Errors
     *
     * The payload is not a JSON array of strings, or folding is unavailable
     * (a windowed body — [`fold_state`](Self::fold_state)'s `withheldReason`
     * says so).
     */
    setFoldSet(nodes_json: string): string;
    /**
     * Fold or unfold the heading `node`, returning the new fold state as JSON.
     *
     * `node` must be a heading (a paragraph carrying `w:outlineLvl` or a
     * `Title`/`Heading N` style); anything else is refused by name rather than
     * silently ignored, because a host that asked to fold a body paragraph has a
     * defect and a no-op would hide it.
     *
     * Complexity: one full re-layout, which is `O(document)`. A fold is a
     * **gesture**, not an interaction — a host must run it the way it runs a
     * view change, and it is deliberately not on the keystroke path (`docs/107`
     * §4). Typing while folded stays `O(edit)`: the fold set is a generation
     * input to the galley cache, not a cache bypass.
     */
    setFold(node: string, collapsed: boolean): string;
    /**
     * Sets the font size over the selection, in **points**.
     */
    setFontSize(start_node: string, start_offset: number, end_node: string, end_offset: number, points: number): EditResult;
    /**
     * Sets the font family over the selection (`w:rFonts`).
     */
    setFont(start_node: string, start_offset: number, end_node: string, end_offset: number, family: string): EditResult;
    /**
     * Fills as `role` from now on, or as nobody in particular with `None`.
     *
     * # Errors
     * When `role` is not defined.
     */
    setFormFillRole(role?: string | null): void;
    /**
     * Replaces the form-roles sidecar.
     *
     * # Errors
     * Malformed JSON, or what `FormRoles::validated` refuses.
     */
    setFormRoles(json: string): void;
    /**
     * Chooses which non-printing characters `renderPage` paints — Word's ¶
     * button and its *Display* options, ONLYOFFICE's `mniHiddenChars`.
     *
     * `patch` is a JSON object. Every key is optional and an omitted key is
     * **left as it was**, so the five individual toggles of Word's *Display*
     * pane and the one ¶ button are the same call:
     *
     * | key | meaning |
     * | --- | --- |
     * | `all` | all five marks at once — the ¶ button. Applied first, so `{"all":true,"space":false}` is "everything except the space dots" |
     * | `paragraph` | the pilcrow at each paragraph mark |
     * | `tab` | the arrow inside each tab's advance |
     * | `space` | the middle dot at each space |
     * | `lineBreak` | the return arrow at each hard line break |
     * | `pageBreak` | the rule at each page or column break |
     * | `color` | `"#rrggbb"` / `"#rrggbbaa"`, or `null` to take **the line's own ink** |
     *
     * `color: null` is the default and should normally stay that way: it is what
     * keeps a mark visible on a dark page, and it is the ONLYOFFICE defect this
     * deliberately does not reproduce — they hard-code black for the tab and
     * break marks, so those vanish in their dark theme.
     *
     * Returns the resulting state as JSON (the same shape
     * [`formatting_marks`](Self::formatting_marks) returns), so a host can bind
     * its toggles to what actually took effect rather than to what it asked for.
     *
     * # This is a repaint, never a repagination
     *
     * The flags reach `compose_page_with` and nothing else, and composition is
     * handed a page that is already laid out. So the marks move no line, no page
     * boundary and no caret. What the host must do to see the change is
     * therefore exactly what it does after any other view change: re-raster the
     * pages, keyed off the `revision` this bumps. Nothing needs re-measuring,
     * no page count changes, and `undo` is unaffected — no `Operation` is
     * issued and the document revision (`log.head()`) does not move.
     *
     * Idempotent: a patch that resolves to the state already held bumps no
     * revision, so a host may call it on every render.
     *
     * Complexity: O(1). The marks are collected while a page is composed, which
     * costs O(visible glyphs) when the space dots are on and O(visible lines)
     * otherwise — per page painted, never a function of document size.
     *
     * # Errors
     *
     * Throws, rather than silently ignoring the call, for JSON that is not an
     * object, an unknown key (a misspelled toggle is a dead control otherwise),
     * and a colour that is not `#rrggbb` or `#rrggbbaa`.
     */
    setFormattingMarks(patch: string): string;
    /**
     * Sets the highlight over the selection to a named color (`"yellow"`,
     * `"green"`, … or `"none"` to clear).
     */
    setHighlight(start_node: string, start_offset: number, end_node: string, end_offset: number, name: string): EditResult;
    /**
     * Creates or updates a hyperlink over a non-empty same-paragraph selection.
     * A target beginning with `#` is an internal bookmark anchor; all other
     * targets are retained as external URLs. Activation policy remains host-owned.
     */
    setHyperlink(node: string, start: number, end: number, target: string, tooltip?: string | null): EditResult;
    /**
     * Sets or clears the source-rectangle crop (`a:srcRect`) of the picture `node`
     * as one undoable action (`SetImageCrop`). `insets` is `[left, top, right,
     * bottom]`, each the fraction (0..=1) of that source edge to hide; `None` (or
     * an all-zero inset set) clears the crop so the whole source fills the box.
     * Out-of-range edges are clamped. Errors if `node` is not a croppable picture
     * (an inline or floating drawing) or `insets` is not exactly four values.
     */
    setImageCrop(node: string, insets?: Float64Array | number[] | null): EditResult;
    /**
     * Sets "keep lines together" (`w:keepLines`) over the selection's paragraphs.
     */
    setKeepLinesTogether(start_node: string, start_offset: number, end_node: string, end_offset: number, on: boolean): EditResult;
    /**
     * Sets "keep with next" (`w:keepNext`) over the selection's paragraphs.
     */
    setKeepWithNext(start_node: string, start_offset: number, end_node: string, end_offset: number, on: boolean): EditResult;
    /**
     * Lays the body out as a **reflowed column** of `content_width_twip` instead
     * of on the document's paper, cutting the result into tiles
     * `tile_height_twip` tall with `gutter_twip` of padding on each side
     * (ADR-046, `docs/151`). `contentWidthTwip <= 0` returns to `Paged`.
     *
     * A phone cannot show a 6.5in text column at 390px and stay readable, and
     * the two alternatives are a ~31% zoom (which `view_zoom.mjs` already
     * computes and refuses) or a sideways pan. This is the third answer. Pass
     * `0` for `tileHeightTwip` to take the engine's default (11in).
     *
     * **It is a view, never an edit.** No `Operation` is issued, the revision is
     * not bumped, nothing reaches the export path, and the document's own
     * `w:sectPr` is untouched. `setPageSetup` would produce a similar picture
     * today and must not be used for this: it would pollute undo, dirty
     * autosave, and persist a 390px-wide "page" into the user's DOCX.
     *
     * Returns a JSON object: `{ "reflow": bool, "approximations": [string] }`.
     * The approximations are **reported, not hidden**, and they are derived from
     * **this document at this measure** rather than recited: a top-level table
     * wider than the reading column keeps its widths and scrolls sideways
     * (`docs/151` §6.3d), an image wider than it has been fitted to it
     * (`docs/166` R-1), a page- or
     * margin-anchored drawing keeps its paper-relative position (`docs/151` §8
     * item 1 is still open), a footnote lands at a tile bottom rather than a page
     * bottom, and a `PAGE`/`NUMPAGES` field prints a refusal because a tile index
     * is not a page number (`docs/151` §6.5). A document with none of these gets
     * an empty list, which is the point: the old fixed list told every reader
     * about footnotes whether or not the document had any.
     *
     * Complexity: `O(document)`. Entering or leaving reflow is a full re-shape —
     * the galley cache is width-scoped, so nothing in it survives a width change
     * — which makes this a **mode change, not an interaction**. A host must drive
     * it the way it drives an open (off the main thread where it can be,
     * cancellable, showing progress) and must never drive it straight off a
     * resize event: an un-quantised, un-debounced resize handler here is an
     * `O(document)` pass per animation frame on the slowest device we support
     * (`docs/151` §5).
     *
     * # Errors
     *
     * Throws, rather than silently doing nothing, for:
     *
     * - geometry that is not a reading column (a column under 1in or over 22in, a
     *   tile under 2in or over 33in, a gutter that is negative or wider than the
     *   column it pads). The bounds catch an unconverted CSS pixel value — 390
     *   twips is a quarter of an inch — and an inverted argument order, at the
     *   seam rather than in a layout nobody can read;
     * - a document laid out one page-window at a time. Reflow's defining promise
     *   is that the document stays EDITABLE in it, which is where we diverge from
     *   ONLYOFFICE's read-only reader mode — and a windowed body is already
     *   read-only (`apply_group` refuses every mutation on one). So reflow cannot
     *   keep its promise there, and `docs/151` §4.5 row 7's "make it a windowed
     *   variant" is answered as an honest refusal instead.
     */
    setLayoutView(content_width_twip: number, tile_height_twip: number, gutter_twip: number): string;
    /**
     * Sets the left (start) indent to an absolute `twips` (clamped ≥ 0) — the
     * ruler's left-indent marker drag.
     */
    setLeftIndent(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number): EditResult;
    /**
     * Installs a section's line numbering from a JSON object in the shape
     * [`line_numbering`](Self::line_numbering) returns — the menu's write side.
     * One undoable action.
     *
     * An all-null payload installs the EMPTY rule, which is how numbering is
     * turned off. `suppressed` is ignored here: it is a paragraph property and
     * has its own entry point, so one call never silently edits both scopes.
     */
    setLineNumbering(line_numbering_json: string): EditResult;
    /**
     * Sets a fixed line height in twips over the selection's paragraphs: `at_least`
     * true → `w:lineRule="atLeast"` (grows for tall content), false → `"exact"`
     * (clipped). Clears the `auto` percentage.
     */
    setLineSpacingExact(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number, at_least: boolean): EditResult;
    /**
     * Sets multiple line spacing (`w:lineRule="auto"`) as a percentage of single
     * (100 = single, 150 = 1.5×, 200 = double) over the selection's paragraphs. Per
     * the model, the `auto` rule leaves `line_rule` `None` and rides `line_percent`,
     * so exact/atLeast values are cleared.
     */
    setLineSpacing(start_node: string, start_offset: number, end_node: string, end_offset: number, percent: number): EditResult;
    /**
     * Sets the marker format of the caret paragraph's list — the bullet glyph
     * (for a bullet list) or the number format (for a numbered list) — matching
     * the picker in Word/Docs, as one undoable action. `spec` is a token from
     * [`list_format_at`](Self::list_format_at): `"bullet:<glyph>"` sets a bullet
     * list whose marker is `<glyph>`; a bare `ST_NumberFormat` token
     * (`"decimal"`, `"lowerLetter"`, `"upperLetter"`, `"lowerRoman"`,
     * `"upperRoman"`, `"decimalZero"`) sets a numbered list to that numeral
     * system.
     *
     * The change is scoped to the caret's list only: a fresh abstract definition
     * (cloned from the current one, with the caret level's `w:numFmt`/`w:lvlText`
     * retargeted) and a fresh instance are minted, and every paragraph in the
     * contiguous run that shares the caret's list instance is repointed at the
     * new instance — so other lists sharing the editor's reusable definition are
     * untouched. Only single-level marker formatting is handled here; authoring a
     * full multilevel list is a separate follow-up.
     *
     * Errors when the caret is not a list item, or when `spec` is empty or names
     * no supported format.
     */
    setListFormat(node: string, spec: string): EditResult;
    /**
     * Starts the caret item at `value`, retaining nested descendants in the same
     * list instance. One transaction; O(P) with a single paragraph index.
     */
    setListNumberingValue(node: string, value: number): EditResult;
    /**
     * Authors a picture marker for the caret's list level. Media registration,
     * replacement definition and list references share one undoable transaction.
     */
    setListPictureBullet(node: string, bytes: Uint8Array | number[], width_twips: number, height_twips: number, mime: string): EditResult;
    /**
     * Edits one list level's marker, indentation and suffix atomically. The
     * replacement definition preserves all other effective levels and overrides.
     */
    setListSettings(node: string, json: string): EditResult;
    /**
     * Changes document-wide facing-page margins transactionally.
     */
    setMirroredMargins(enabled: boolean): EditResult;
    /**
     * Applies a nine-level gallery scheme to the caret's contiguous list as one
     * undoable action. The caret must already be a list item.
     */
    setMultilevelList(node: string, preset: string): EditResult;
    /**
     * Word's Footnote and Endnote dialog, Apply: `properties_json` (the model's
     * `NoteProperties`: `position`, `numberFormat`, `numberStart`,
     * `numberRestart`) for `kind`, written to the section holding `node`
     * (`scope` `"section"`) or to every section and the document default
     * (`"document"`), as one undoable step.
     *
     * # Errors
     *
     * An unknown kind or scope, malformed options, or a value the model refuses.
     */
    setNoteSettings(kind: string, node: string, scope: string, properties_json: string): EditResult;
    /**
     * Word's "In line with text" versus every other wrap: converts the object
     * `node` between the run flow and the float layer, as one undoable action.
     *
     * `kind` is `"inline"` or `"floating"`. Making an object inline drops its
     * anchor and its stacking key — those describe a position the flow now
     * decides, so keeping them would be keeping a claim the document no longer
     * makes. Floating an inline object gives it Word's default for the
     * conversion: square wrap, at rest against its column and its paragraph.
     *
     * The conversion is real, not a flag: an inline picture is a `wp:inline`
     * and a floating one is a `wp:anchor`, two different nodes, so this
     * rewrites the node. Calling it for the kind the object already has is a
     * no-op that still reports success, so a host can bind it to a radio group
     * without tracking state.
     *
     * `wrap`, when given with `"floating"`, is the wrap the conversion lands
     * in — the host's wrap vocabulary (`square`, `tight`, `through`,
     * `topAndBottom`, `behind`, `front`) — in the SAME action. Choosing
     * "Tight" on an in-line picture is one gesture, so it is one undo step and
     * one damage set; as two calls (float, then wrap) the host repainted only
     * the second call's pages, and the text did not reflow until the picture
     * was dragged (`docs/109` OL-04). It applies to a conversion only: an
     * object that already floats takes `setObjectWrap`.
     *
     * # Errors
     *
     * When `node` is not a top-level object, `kind` is not one of the two
     * tokens, or `wrap` is not a wrap token.
     *
     * **O(document), ONE walk.**
     */
    setObjectAnchorKind(node: string, kind: string, wrap?: string | null): EditResult;
    /**
     * Moves a **floating** object to an absolute page position: `left_emu` /
     * `top_emu` are page-local EMU (the top-left of the object measured from the
     * page edge — a free drag positions relative to the page). Commits one
     * undoable `SetAnchor` (docs/85 §5.3): the anchor's position becomes
     * `page`-relative `posOffset`s while wrap, wrap distances, and z-order are
     * preserved. Errors if `node` is not a currently floating object. Object
     * geometry is untracked, so the host blocks this in Suggesting/Viewing mode.
     */
    setObjectAnchorPosition(node: string, left_emu: number, top_emu: number): EditResult;
    setObjectDescr(node: string, descr?: string | null): EditResult;
    /**
     * Resizes an inline drawing / text box to `width_emu` × `height_emu`
     * (`wp:extent`, EMU) as one undoable action — the commit of a handle
     * drag-resize (docs/85 §5.3, `SetExtent`). A drag previews as host chrome and
     * commits exactly once here on release, so a resize is one undo step. Object
     * geometry has no tracked-revision representation, so the host blocks this in
     * Suggesting/Viewing mode before calling. Errors if `node` is not a resizable
     * inline object.
     */
    setObjectExtent(node: string, width_emu: number, height_emu: number): EditResult;
    /**
     * Word's Flip Horizontal / Flip Vertical: mirrors the object `node` about
     * its own axes, as one undoable action.
     *
     * Both flags are absolute rather than toggles, so a host binds two
     * checkboxes to this and the engine never disagrees with what they show.
     *
     * # Errors
     *
     * When `node` is not an object whose model carries flips.
     *
     * **O(document), ONE walk.**
     */
    setObjectFlip(node: string, flip_h: boolean, flip_v: boolean): EditResult;
    /**
     * Sets the object `node`'s position in the OOXML model, as one undoable
     * `SetAnchor` — the commit of Word's Layout ▸ Position dialog.
     *
     * `position` is the JSON [`object_position`](Self::object_position)
     * returns, with every field optional: an omitted field keeps what the
     * object already has, so a dialog that changes one control does not
     * restate (and thereby overwrite) the rest. An unknown key, an unknown
     * token, or an alignment and an offset on the same axis is an ERROR, not
     * a value quietly ignored.
     *
     * # Errors
     *
     * When `node` is not a floating object (an inline one has no anchor to
     * position — [`set_object_anchor_kind`](Self::set_object_anchor_kind)
     * floats it first), when the JSON does not parse, or when a token or a
     * magnitude is out of range.
     *
     * **O(document), ONE walk.**
     */
    setObjectPosition(node: string, position: string): EditResult;
    /**
     * Word's Rotate: sets the object `node`'s clockwise rotation in degrees
     * about its own centre, as one undoable action. `None` clears it.
     *
     * Stored as OOXML's 60000ths of a degree and normalised into
     * `[0, 360)`, so a handle dragged round three times does not author a
     * rotation no other producer will read back the same way.
     *
     * # Errors
     *
     * When `node` is not an object whose model carries a rotation — which a
     * top-level text box's does not, so a host rotates one by grouping it
     * first. The refusal SAYS that rather than succeeding and doing nothing.
     *
     * **O(document), ONE walk.**
     */
    setObjectRotation(node: string, degrees?: number | null): EditResult;
    /**
     * Changes a **floating** object's text-wrap mode (docs/85 §5.3), committing
     * one undoable `SetAnchor`. Accepts `"square"`, `"tight"`, `"through"`,
     * `"topAndBottom"`, `"behind"` (wrap-none behind the text), and `"front"`
     * (wrap-none over the text); everything else is ignored. Errors if `node` is
     * not a floating object. Blocked in Suggesting/Viewing mode by the host.
     */
    setObjectWrap(node: string, mode: string): EditResult;
    /**
     * Word's Arrange ▸ Bring Forward / Send Backward: restacks the object
     * `node` as one undoable action. `order` is `"front"`, `"back"`,
     * `"forward"` or `"backward"`.
     *
     * The mechanism depends on where the object sits, because OOXML stacks the
     * two cases differently and pretending otherwise would restack the wrong
     * thing. A **top-level** floating object is ordered by
     * `wp:anchor@relativeHeight` against the other floats in its own band —
     * `@behindDoc` decides whether an object is below or above the text layer,
     * and this orders WITHIN that band, so restacking never silently moves an
     * object through the text. A **group child** is ordered by its index among
     * its siblings, because a group paints its children in document order.
     *
     * Bringing to front assigns one more than the highest key in the band
     * rather than renumbering everything, so the action touches one object.
     *
     * # Errors
     *
     * When `node` is not a restackable object, or `order` is not one of the
     * four tokens.
     *
     * **O(document), ONE walk.**
     */
    setObjectZOrder(node: string, order: string): EditResult;
    /**
     * Installs page borders on every section `sections` names, from
     * `{"sections": [ids], "borders": {…}}` in [`page_borders`](Self::page_borders)'s
     * shape — the dialog's Apply, to "This section" or "Whole document". ONE undoable
     * action however many sections it covers. An empty `borders` object removes
     * them.
     *
     * Rejected, with the document left exactly as it was, when an id names no
     * section or an edge falls outside the model's domain (an empty style token, a
     * width over 1024 eighth-points, a spacing over 31 points).
     */
    setPageBorders(payload_json: string): EditResult;
    /**
     * Sets "page break before" (`w:pageBreakBefore`) over the selection's paragraphs.
     */
    setPageBreakBefore(start_node: string, start_offset: number, end_node: string, end_offset: number, on: boolean): EditResult;
    /**
     * Sets a solid page background, or clears it with an empty string.
     */
    setPageColor(color: string): EditResult;
    /**
     * Installs a new page-setup geometry from a JSON object in the shape
     * [`page_setup`](Self::page_setup) returns — the dialog's write side. One
     * undoable action.
     */
    setPageSetup(page_setup_json: string): EditResult;
    /**
     * Sets border edges explicitly, including between-paragraph rules and padding.
     * Complexity: O(document + selected paragraphs).
     */
    setParagraphBorderAdvanced(sn: string, so: number, en: string, eo: number, edges: string, style: string, r: number, g: number, b: number, size: number, padding: number): EditResult;
    /**
     * Applies a paragraph border `edges` preset over the selection: `"none"` clears
     * all four edges; `"box"` sets all four; `"top"`/`"bottom"`/`"left"`/`"right"`
     * toggle that single edge (start = left, end = right). Set edges use a single
     * line of `size_eighth_points` (eighth-points) in the given RGB.
     */
    setParagraphBorder(start_node: string, start_offset: number, end_node: string, end_offset: number, edges: string, r: number, g: number, b: number, size_eighth_points: number): EditResult;
    /**
     * Sets spacing suppression between same-style paragraphs.
     * Complexity: O(document + selected paragraphs).
     */
    setParagraphContextualSpacing(sn: string, so: number, en: string, eo: number, on: boolean): EditResult;
    /**
     * Sets paragraph reading direction in one undoable selection transaction.
     * Complexity: O(document + selected paragraphs), through the shared property index.
     */
    setParagraphDirection(sn: string, so: number, en: string, eo: number, rtl: boolean): EditResult;
    /**
     * Sets outline level independently (0..8 headings; 9 body text).
     * Complexity: O(document + selected paragraphs).
     */
    setParagraphOutlineLevel(sn: string, so: number, en: string, eo: number, level: number): EditResult;
    /**
     * Sets widow control, same-style spacing and outline level (9 means body text).
     * Complexity: O(document + selected paragraphs).
     */
    setParagraphPagination(sn: string, so: number, en: string, eo: number, widow: boolean, contextual: boolean, outline: number): EditResult;
    /**
     * Sets the paragraph background shading (`w:shd` fill) over the selection to
     * an RGB, or clears it when `clear` is true.
     */
    setParagraphShading(start_node: string, start_offset: number, end_node: string, end_offset: number, r: number, g: number, b: number, clear: boolean): EditResult;
    /**
     * Sets the paragraph style (`w:pStyle`) over the selection's paragraphs to the
     * style with the given name (e.g. `"Heading 1"`, `"Title"`, `"Normal"`), or
     * clears it when `style_name` is empty. Throws if no such paragraph style
     * exists in the document.
     */
    setParagraphStyle(start_node: string, start_offset: number, end_node: string, end_offset: number, style_name: string): EditResult;
    /**
     * Scopes paragraph-formatting tracking to the commands that follow, until it
     * is cleared: `enabled` with the change's `date` while Suggesting, then
     * `false`. The host wraps ONE command in set/clear (docs/108 phase 2), so the
     * flag cannot leak into Editing mode or into a review decision.
     */
    setParagraphTracking(enabled: boolean, date?: string | null): void;
    /**
     * Sets widow/orphan control without changing other paragraph properties.
     * Complexity: O(document + selected paragraphs).
     */
    setParagraphWidowControl(sn: string, so: number, en: string, eo: number, on: boolean): EditResult;
    /**
     * Scrolls over-wide table `table` (on tile `index`, or any tile it spans)
     * sideways to `offsetTwip`, and returns the offset applied — clamped to the
     * table's range — or `-1` when there is no such over-wide table there.
     *
     * **A view, never an edit**, like `setLayoutView`: no `Operation`, no
     * revision, nothing on the export path. The offset is written onto the
     * placed rows themselves, so the raster, `hitTest`, the caret and every
     * selection rectangle agree about which column is where without one of them
     * having to remember to ask (`misty_docs_layout::reflow_scroll`). It is
     * remembered across a relayout — typing, a width step, a font arriving — and
     * forgotten on leaving reflow.
     *
     * Complexity: `O(rows of the table)`. A scroll gesture is an interaction and
     * must not cost the document (`docs/107` §4); this never walks it.
     */
    setReflowTableScroll(index: number, table: string, offset_twip: number): number;
    /**
     * Sets the right (end) indent to an absolute `twips` (clamped ≥ 0) — the ruler's
     * right-indent marker drag.
     */
    setRightIndent(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number): EditResult;
    /**
     * Links the band `region` on `page` to the previous section's, or unlinks
     * it (Word's and ONLYOFFICE's "Link to previous"), as one undoable action.
     *
     * Unlinking copies the band the page was showing into the section — every
     * inline kind, the page number and the logo included, with fresh ids
     * (`docs/129` §2) — so nothing on the page changes until the user edits it,
     * and then only this section changes. `(node, offset)` is the caret; when it
     * was in the band, the result's caret is the same place in the band the page
     * shows afterwards. Asking for the state the band is already in is reported
     * UNCHANGED (same revision, nothing on the undo stack).
     *
     * The result's `pasteLoss` names any marker family the copy could not carry
     * (a bookmark or a comment anchor cannot exist twice in one document).
     *
     * # Errors
     * On the first section's pages (nothing to link to), an unknown region, or
     * a refusal from the choke point.
     */
    setRunningLinked(region: string, page: number, linked: boolean, node: string, offset: number): EditResult;
    /**
     * Installs a section's vertical alignment and page numbering from a JSON
     * object in the shape [`section_layout`](Self::section_layout) returns.
     * ONE undoable action covering both, because they are one dialog's Apply and
     * two history entries would make the user press undo twice to reverse one
     * press of one button.
     *
     * Each field's ABSENT form clears the corresponding property rather than
     * leaving it alone, which is what makes this a write of the whole payload
     * and not a patch: `verticalAlignment: null` removes `w:vAlign` (top), and a
     * null format with a null start removes `w:pgNumType`. A caller therefore
     * sends back what it read, with the fields it changed replaced — the same
     * contract [`set_watermark`](Self::set_watermark) and
     * [`set_line_numbering`](Self::set_line_numbering) already have.
     *
     * Rejected, with the document left exactly as it was, if `pageNumberStart`
     * falls outside the model's domain.
     */
    setSectionLayout(section_layout_json: string): EditResult;
    /**
     * Word's Edit Points, written: replaces the shape's geometry with the edited
     * commands (the JSON [`shape_edit_points`](Self::shape_edit_points) returns,
     * points moved) as one undoable action.
     *
     * Throws on a malformed or unbounded payload (`shape.points-invalid`) or a
     * shape that cannot be found.
     */
    setShapeEditPoints(shape: string, points_json: string): EditResult;
    /**
     * Word's Shape Fill: sets a shape's fill to a solid colour, or clears it.
     * `rgba` is `#rrggbb`; `None` removes the fill.
     */
    setShapeFill(shape: string, rgba?: string | null): EditResult;
    /**
     * Word's Shape Fill ▸ Gradient: fills a shape with a two-stop gradient from
     * `from` to `to` (`#rrggbb`), linear along `angle_degrees` clockwise from
     * the positive x-axis, or radial from the centre when it is omitted — one
     * undoable action (`docs/109` RM-30).
     *
     * # Errors
     *
     * A malformed colour, or a `shape` that is not a shape (a picture has no
     * fill to set).
     */
    setShapeGradient(shape: string, from: string, to: string, angle_degrees?: number | null): EditResult;
    /**
     * Word's Shape Outline ▸ Dashes and ▸ Arrows, and ONLYOFFICE's line type and
     * begin / end arrow styles: sets the dash pattern and the two line ends of
     * a shape's outline or a picture's border, as one undoable action that keeps
     * the colour and the weight (`docs/109` RM-30).
     *
     * `dash` is a `DashStyle` token (`dot`, `dash`, `largeDash`, `dashDot`,
     * `largeDashDot`, `largeDashDotDot`, `systemDash`, `systemDot`, …) or
     * `solid` to clear the pattern; `head_end` / `tail_end` are a
     * `LineEndKind` token (`triangle`, `stealth`, `diamond`, `oval`, `arrow`)
     * or `none`. An omitted argument keeps what the outline has.
     *
     * # Errors
     *
     * An unknown token, or a `shape` that is not a shape or a picture.
     */
    setShapeOutlineStyle(shape: string, dash?: string | null, head_end?: string | null, tail_end?: string | null): EditResult;
    /**
     * Word's Shape Outline: sets a shape's outline colour and width (EMU), or
     * clears the outline entirely with `rgba = None`.
     *
     * Whatever the caller leaves out is INHERITED from the outline the shape
     * already has — colour, width, and equally the dash pattern and the
     * head/tail line ends, which no control exposes yet. Rebuilding the stroke
     * from scratch would silently straighten a dashed callout's leader the
     * moment someone recoloured it.
     */
    setShapeOutline(shape: string, rgba?: string | null, width_emu?: number | null): EditResult;
    /**
     * Word's Shape Effects ▸ Shadow: sets (`options` is the JSON
     * [`shape_shadow`](Self::shape_shadow) reads, every field optional) or
     * removes (`options` omitted or `"null"`) the outer shadow of the shape or
     * text box `node`, as ONE undoable action.
     *
     * # Errors
     *
     * When `node` is not a shape or a text box, the JSON does not parse, or a
     * value is out of Word's range.
     */
    setShapeShadow(node: string, options?: string | null): EditResult;
    /**
     * Toggles the read-only "show changes" markup view (docs/93). When on, a
     * separate markup layout is built (struck deletions, author-colored/
     * underlined insertions, highlighted comment ranges) and `renderPage` /
     * `pageCount` render from it; caret/selection/hit-test always use the editing
     * layout, so this is a pure read-only preview. Toggling off drops it. Idempotent.
     *
     * # Errors
     *
     * Throws for a document laid out one window at a time: the markup view is
     * a **second** whole-document layout, which is the peak `docs/113` §6.4
     * measured at 4.14 GiB on the owner's file. Silently leaving the preview
     * off would be worse — the host's toggle would read "on" while nothing on
     * screen had changed.
     */
    setShowChanges(on: boolean): void;
    /**
     * Sets space after the paragraph (`w:spacing w:after`) in twips over the
     * selection; a negative value clears it. Setting an explicit value also turns
     * off `afterAutospacing`.
     */
    setSpaceAfter(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number): EditResult;
    /**
     * Sets space before the paragraph (`w:spacing w:before`) in twips over the
     * selection; a negative value clears it (back to the style default). Setting an
     * explicit value also turns off `beforeAutospacing`.
     */
    setSpaceBefore(start_node: string, start_offset: number, end_node: string, end_offset: number, twips: number): EditResult;
    /**
     * Sets the following-paragraph style in one undoable registry transaction.
     */
    setStyleNext(name: string, next_name: string): EditResult;
    /**
     * Takes the selection's paragraphs out of the line count, or puts them back
     * (`w:suppressLineNumbers`) — Word's "Suppress for Current Paragraph".
     *
     * Suppression removes a paragraph from the COUNT, not just from the display:
     * a pleading's caption block must not shift every numbered line below it.
     */
    setSuppressLineNumbers(start_node: string, start_offset: number, end_node: string, end_offset: number, on: boolean): EditResult;
    /**
     * Sets a tab stop and its leader (0 none, 1 dot, 2 hyphen, 3 underscore,
     * 4 middle dot, 5 heavy). Complexity: O(document + selected tab stops).
     */
    setTabStopWithLeader(sn: string, so: number, en: string, eo: number, position: number, alignment: number, leader: number): EditResult;
    /**
     * Adds or replaces a tab stop at `position_twips` (from the leading margin) with
     * alignment `align_code` (0 start, 1 center, 2 end, 3 decimal) over the
     * selection's paragraphs. Any existing stop at the same position is replaced;
     * stops stay sorted by position.
     */
    setTabStop(start_node: string, start_offset: number, end_node: string, end_offset: number, position_twips: number, align_code: number): EditResult;
    /**
     * Sets the table's horizontal alignment on the page: `"left"`/`"center"`/
     * `"right"` (the table containing `node`).
     */
    setTableAlignment(node: string, align: string): EditResult;
    /**
     * Applies a border `edges` preset to the whole table containing `node`:
     * `"none"` clears all; `"box"` sets the four outer edges; `"all"` sets outer +
     * inside gridlines; `"top"`/`"bottom"`/`"left"`/`"right"` toggle one outer edge.
     * `style` is [`setCellBorder`](Self::set_cell_border)'s.
     *
     * # Errors
     * When `node` is not in a table, or when `style` is not one of the six line styles.
     */
    setTableBorder(node: string, edges: string, r: number, g: number, b: number, size_eighth_points: number, style?: string | null): EditResult;
    /**
     * Sets uniform default cell margins on the active table; a negative value
     * clears the table-level default margins.
     */
    setTableCellMargins(node: string, margin_twips: number): EditResult;
    /**
     * Sets default cell spacing on the active table; a negative value clears it.
     */
    setTableCellSpacing(node: string, spacing_twips: number): EditResult;
    /**
     * Sets a specific regular-table column's preferred width in twips.
     */
    setTableColumnWidthAt(node: string, column: number, width_twips: number): EditResult;
    /**
     * Sets the active regular table column's preferred width in twips. Updates
     * the shared grid and each cell in that visual column so DOCX round-tripping
     * and layout stay in agreement.
     */
    setTableColumnWidth(node: string, width_twips: number): EditResult;
    /**
     * Switches table layout between fixed-width and AutoFit-style behavior.
     */
    setTableFixedLayout(node: string, fixed: boolean): EditResult;
    /**
     * Changes the table's text wrapping and position (`w:tblpPr`,
     * `w:tblOverlap`) in one undoable step. `patch` is JSON with any of
     * [`tableFloatPosition`](Self::table_float_position)'s fields; a field not
     * named is left as it is. `wrap: "none"` removes the positioning.
     *
     * # Errors
     * When the settings are malformed, the table cannot float (it is nested),
     * or nothing would change.
     */
    setTableFloatPosition(node: string, patch: string): EditResult;
    /**
     * Sets or clears the current row's repeat-header flag.
     */
    setTableHeaderRow(node: string, enabled: boolean): EditResult;
    /**
     * Sets the table leading indent in twips.
     */
    setTableIndent(node: string, indent_twips: number): EditResult;
    /**
     * Turns one table style option (`w:tblLook`) on or off for the table
     * holding `node`. One undoable step.
     *
     * # Errors
     * Not in a table, or an unknown option name.
     */
    setTableLookOption(node: string, option: string, on: boolean): EditResult;
    /**
     * Sets the active row height: `"auto"` clears the explicit value,
     * `"atLeast"` stores a minimum, and `"exact"` stores an exact height.
     */
    setTableRowHeight(node: string, height_twips: number, rule: string): EditResult;
    /**
     * Sets the table's preferred width in twips, or clears it when negative.
     */
    setTableWidth(node: string, width_twips: number): EditResult;
    /**
     * Replaces a text box's complete body-property record in one undoable edit.
     */
    setTextBoxBodyProperties(node: string, properties: string): EditResult;
    /**
     * Sets the text color over the selection to an explicit RGB.
     */
    setTextColor(start_node: string, start_offset: number, end_node: string, end_offset: number, r: number, g: number, b: number): EditResult;
    /**
     * Sets direct RTL run formatting over a text selection. Complexity: O(selected text).
     */
    setTextDirection(sn: string, so: number, en: string, eo: number, rtl: boolean): EditResult;
    /**
     * Turns the document's Track Changes setting on or off as one undoable edit
     * (`SetTrackRevisions`), so a save writes it and a reopen honours it. The
     * host calls it when the reader switches between Editing and Suggesting.
     *
     * `(node, offset)` is the caret to keep: a setting has no place in the text,
     * and moving the reader's caret because they changed mode would be a defect.
     * A request for the value the document already has is reported UNCHANGED —
     * same revision, nothing on the undo stack — rather than as an empty edit.
     *
     * # Errors
     *
     * A refusal when the choke point refuses the operation — a `trackedChanges`
     * restriction locks Track Changes, as Word does — or `node` is not an id.
     */
    setTrackRevisions(enabled: boolean, node: string, offset: number): EditResult;
    /**
     * Sets an explicit underline RGB color over the selection. Empty/`"auto"`
     * clears the direct color so the underline follows the text color. Choosing
     * an explicit color also turns underline on.
     */
    setUnderlineColor(start_node: string, start_offset: number, end_node: string, end_offset: number, color: string): EditResult;
    /**
     * Sets the underline line style over the selection. `"none"` removes the
     * underline and its direct style/color; the remaining canonical tokens turn
     * underline on. `"single"` clears the direct style because a single line is
     * the model default.
     */
    setUnderlineStyle(start_node: string, start_offset: number, end_node: string, end_offset: number, style: string): EditResult;
    /**
     * Sets the baseline alignment over the selection: `"super"`, `"sub"`, or
     * `"baseline"`.
     */
    setVertAlign(start_node: string, start_offset: number, end_node: string, end_offset: number, which: string): EditResult;
    /**
     * Installs, replaces, or removes a section's watermark — the dialog's write
     * side. One undoable action.
     *
     * `kind: "none"` removes it. An empty or over-long text, or a picture naming
     * media the document does not hold, is refused by the engine and the section
     * is left exactly as it was.
     */
    setWatermark(watermark_json: string): EditResult;
    /**
     * Word's Edit Points, read: the shape's geometry as literal commands in its
     * own EMU box, as JSON (`{widthEmu, heightEmu, flipH, flipV, rotation,
     * paths: [{fill, stroke, commands: [{type, points}]}]}`). A preset is
     * converted at its current size and adjust values.
     *
     * Throws when `shape` is not a shape, or its geometry has no answer at its
     * size (`shape.points-unavailable`).
     */
    shapeEditPoints(shape: string): string;
    /**
     * The selected shape's current fill and outline, so the host reflects what
     * the shape HAS rather than what was last applied: `{fill, outline,
     * outlineWidthEmu}`, each `#rrggbb` or null. A gradient reports its flat
     * color — the picker applies solids, and reporting null would read as "no
     * fill" on a shape that plainly has one. `null` if `shape` is not a shape.
     */
    shapeFormat(shape: string): ShapeFormat | undefined;
    /**
     * The shadow of the shape or text box `node`, as
     * `{"shadow":{"color":"#000000","transparency":0.6,"angle":45,"distancePt":3,"blurPt":4}}`,
     * or `{"shadow":null}` when it has none. An empty string when `node` is
     * not a shape or a text box, so a host can tell "no shadow" from "cannot
     * have one" and disable the control with a reason.
     *
     * **O(document)**, one walk.
     */
    shapeShadow(node: string): string;
    /**
     * Turns THIS handle — which must be a throwaway copy — into Word's Original
     * view: every tracked change rejected, any editing restriction lifted
     * first. Returns whether there was anything to reject.
     *
     * # Errors
     *
     * When Reject All itself refuses (an incomplete tracked move), with its
     * sentence; the host then stays on the live document and says why.
     */
    showAsOriginal(): boolean;
    /**
     * Paints a FINISHED comparison into this document as a read-only redline
     * (**ADR-065**) and returns a JSON summary (see `ComparisonView`).
     *
     * This handle must be a throwaway copy holding exactly `comparison`'s newer
     * side — opened by the host from the same bytes for this purpose. Every
     * change becomes a tracked change authored to `author`/`date`: an insertion
     * or a move's destination is marked where it is, removed text inside a
     * paragraph is put back struck at its offset, and a whole paragraph that is
     * gone — deleted, or moved away from here — is put back struck at the
     * position it had. Formatting, table-structure, section and definition
     * differences have no mark and are reported as `unmarked`, with their
     * paragraphs in `anchors` so a host can still take the reader there.
     *
     * Unlike `applyDiffAsRevisions` it does **not** refuse a document that
     * already carries tracked changes: nothing here is ever decided, so a
     * version's own suggestions and the comparison's marks cannot decide each
     * other, and a reader of a version with suggestions in it is exactly who
     * should see both.
     *
     * Complexity: **O(document)** once, for the digest that proves this is the
     * comparison's newer side, plus O(changes + the paragraphs they touch).
     * Called once per view, never per interaction.
     *
     * # Errors
     *
     * Throws when the comparison has not finished, when this document is not
     * its newer side, or when the author name is missing or too long.
     */
    showComparison(comparison: WasmVersionDiff, author: string, date?: string | null): string;
    /**
     * Sorts regular-table rows by a chosen column's plain text as one undoable
     * edit. `column` is a 0-based column index; a negative value sorts by the
     * caret's own column. Out-of-range indices clamp to the last column.
     */
    sortTable(node: string, direction: string, column: number): EditResult;
    /**
     * Splits the active merged cell in the current regularized merged table back
     * into normal cells. The top-left cell keeps the merged content; recreated
     * cells are empty but valid.
     *
     * `0, 0` UNMERGES (`docs/171`): from any row of the merged cell, not only
     * its top-left — a merged cell is one cell to the reader wherever the caret
     * sits in it — through `misty_docs_edit::table_structure::unmerge`. Other
     * counts split the cell the caret's merged cell anchors into a grid.
     */
    splitMergedCell(node: string, requested_rows?: number | null, requested_columns?: number | null): EditResult;
    /**
     * Splits the paragraph at the caret into two (Enter). The caret lands at the
     * start of the new trailing paragraph.
     */
    splitParagraph(node: string, offset: number): EditResult;
    /**
     * Splits the table holding `node` so the caret's row starts a second
     * table (Word's Split Table, Ctrl/Cmd+Shift+Enter); in the first row, an
     * empty paragraph goes above the table instead. The caret goes to the
     * paragraph between, as Word's does. One undoable step.
     *
     * # Errors
     * Not in a body table.
     */
    splitTable(node: string): EditResult;
    /**
     * Every caption whose `SEQ` field **shows** a number that disagrees with the
     * number the document would resolve now, as `"{node}\t{shown}\t{correct}"`.
     *
     * # Dirty, not silently stale — and why this exists at all
     *
     * Word caches a field's result and leaves it stale until the reader presses
     * F9; nothing in the document says it is stale, and nothing in the UI says so
     * either. We diverge deliberately: inserting a caption renumbers what follows
     * in the same undoable action, so this engine never *creates* staleness. But
     * two things still produce it and neither is ours to prevent:
     *
     * 1. a caption paragraph deleted with Backspace, which is ordinary text
     *    editing and must not trigger a document-wide renumber (that would make a
     *    keystroke O(document) — see
     *    `a_keystroke_costs_a_bounded_number_of_document_scans`);
     * 2. a document another producer wrote, which arrives with whatever its last
     *    reader cached.
     *
     * So the answer is not "always correct" and not "silently wrong": it is
     * **reportable**. This is the read a host uses to say so, and
     * [`updateCaptionNumbers`](Self::update_caption_numbers) is how a reader fixes
     * it. An empty result means every caption shows the right number.
     *
     * **O(document), ONE walk.**
     */
    staleCaptionNumbers(): string[];
    /**
     * The first (`toward_end = false`) or last caret position of the story
     * `node` is in — a header's own end while that header is open for editing,
     * a note's end while the caret is in the note. The host asks this only for
     * an OPEN story; the document's edges are `firstPosition`/`lastPosition`,
     * which are always the body's. An unknown node answers the body's edge.
     */
    storyEdge(node: string, toward_end: boolean): Caret;
    /**
     * Which story `node` belongs to: `"body"`, `"header"`, `"footer"`,
     * `"footnote"`, `"endnote"` or `"textBox"`, or `""` for a node that is no
     * paragraph. The host uses it to keep navigation in the body unless a
     * header or footer is deliberately open.
     */
    storyKind(node: string): string;
    /**
     * Name of the following-paragraph style; empty means keep this style.
     */
    styleNext(name: string): string;
    /**
     * The resolved visual preview of paragraph style `name` — the font family,
     * size, weight, slant, underline, text color, alignment, and paragraph
     * spacing a paragraph carrying *only* that style would render with. Powers the Styles gallery,
     * where each card is drawn in its own style (Word's Styles gallery). Returns
     * a default (empty family, zero size) when the style is unknown, so the
     * gallery degrades gracefully instead of throwing.
     */
    stylePreview(name: string): StylePreview;
    /**
     * Advanced character formatting tracked across paragraphs in one revision group.
     */
    suggestCharacterFormat(sn: string, so: number, en: string, eo: number, json: string, date?: string | null): EditResult;
    /**
     * Delete at a paragraph's end, or Backspace at the start of the next, while
     * Suggesting: marks `node`'s paragraph mark as a tracked deletion (HF-130).
     *
     * The author's own pending break is removed outright instead — the paragraph
     * mark counterpart of docs/86 decision 2. A break another reviewer inserted is
     * refused: the model holds one revision per mark, and replacing theirs would
     * silently erase their suggestion. A mark already suggested for deletion moves
     * the caret and changes nothing.
     */
    suggestDeleteParagraphMark(node: string, author?: string | null, date?: string | null): EditResult;
    /**
     * A deletion across paragraphs while Suggesting (HF-130).
     */
    suggestDeleteRange(start_node: string, start_offset: number, end_node: string, end_offset: number, author?: string | null, date?: string | null): EditResult;
    suggestDelete(node: string, start: number, end: number, author?: string | null, date?: string | null): EditResult;
    /**
     * Tracks a character-formatting change as standard `w:rPrChange` metadata:
     * each selected run exists once, carries its current properties, and retains
     * the complete prior snapshot for Reject.
     */
    suggestFormat(node: string, start: number, end: number, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null, size_half_points?: number | null, color?: string | null, highlight?: string | null, vert_align?: string | null, font?: string | null, author?: string | null, date?: string | null): EditResult;
    /**
     * Adds a tracked insertion at a same-paragraph caret.
     */
    suggestInsert(node: string, offset: number, text: string, author?: string | null, date?: string | null, typing_session?: number | null): EditResult;
    /**
     * Typing over a selection that spans paragraphs while Suggesting (HF-130): the
     * cross-paragraph deletion plus the typed text as an insertion at its start, in
     * one undo step.
     */
    suggestReplaceRange(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string, author?: string | null, date?: string | null): EditResult;
    /**
     * Replaces a selected range with a tracked deletion plus tracked insertion.
     */
    suggestReplace(node: string, start: number, end: number, text: string, author?: string | null, date?: string | null, typing_session?: number | null): EditResult;
    /**
     * Enter while Suggesting (docs/108 phase 2, HF-130): splits the paragraph and
     * marks the LEADING half's paragraph mark as a tracked insertion, as Word does
     * — the trailing half keeps the original mark. Rejecting it later joins the two
     * halves back with the original properties.
     */
    suggestSplit(node: string, offset: number, author?: string | null, date?: string | null): EditResult;
    /**
     * Adds a tracked insertion carrying the typing format armed at the caret.
     */
    suggestStyledInsert(node: string, offset: number, text: string, bold?: boolean | null, italic?: boolean | null, underline?: boolean | null, strike?: boolean | null, size_half_points?: number | null, color?: string | null, highlight?: string | null, vert_align?: string | null, font?: string | null, author?: string | null, date?: string | null, typing_session?: number | null): EditResult;
    /**
     * [`convertTextToTable`](Self::convert_text_to_table) in Suggesting mode
     * (`docs/183` §24): the table is a tracked insertion before the paragraphs,
     * which stay struck through until a reviewer decides, so Reject restores
     * them exactly. `author` and `date` as for the other `suggest*` calls. One
     * undoable step.
     *
     * # Errors
     * As `convertTextToTable`, and paragraphs that already carry tracked
     * changes or hold objects other than text and tabs.
     */
    suggestTextToTable(from: string, to: string, separator: string, character: string, columns: number, autofit: string, author?: string | null, date?: string | null): EditResult;
    /**
     * A tracked underline STYLE or COLOUR change over a range — Suggesting mode's
     * half of the underline menu (HF-255). The tracked-format delta already
     * carries both (`FormatDelta::underline_style` / `underline_color`, which
     * `typeCharacterText` uses when typing); this is the range entry point the
     * menu was missing, so the chrome stops refusing an edit the review model
     * can record.
     *
     * `style` is an `ST_Underline` token the menu offers (`single`, `double`,
     * `thick`, `dotted`, `dashed`, `dotDash`, `wavy`, `words`) or `none`, which
     * turns the underline off; `color` is `#rrggbb`, or `""`/`auto` for the
     * automatic colour. Either may be absent. A colour implies an underline, as
     * the editing path's menu does. One revision group, one undo step.
     */
    suggestUnderline(sn: string, so: number, en: string, eo: number, style?: string | null, color?: string | null, date?: string | null): EditResult;
    /**
     * The Borders and Shading dialog's state, as JSON: for `scope` `"cells"`
     * (the range `anchor..focus`, `""` = the anchor's cell) or `"table"`, each of
     * the six lines (`top`, `bottom`, `left`, `right`, `insideH`, `insideV`) as
     * `"on"`, `"off"`, `"mixed"` or `"unavailable"` (no inside line in a single
     * row or column), what a reader SEES there — a cell's own edge, else the
     * table's; the pen of the first line drawn (`style`, `size` in
     * eighth-points, `color`); and the shading (`#rrggbb`, `""` or `"mixed"`).
     *
     * **O(document)** for the lookup, then O(cells of the table).
     *
     * # Errors
     * When the node is not in a table or the range refuses.
     */
    tableBorderState(anchor: string, focus: string, scope: string): string;
    /**
     * One anchor paragraph node id per cell of the range — what a caller passes to
     * a per-cell command. A merged cell appears once.
     *
     * Complexity: O(document) for the table lookup, then O(cells in the range).
     */
    tableCellRangeAnchorNodes(anchor_node: string, focus_node: string): string[];
    /**
     * Cell rectangles for the cell range `anchor_node`..`focus_node`, flattened as
     * `[page, x, y, w, h, …]` in page-local twips — the same stride
     * [`tableSelectionRects`](Self::table_selection_rects) uses, so the painter is
     * unchanged. One rectangle per cell, and a merged cell contributes ONE
     * rectangle covering its whole footprint.
     *
     * Empty when the range refuses; call [`tableCellRange`](Self::table_cell_range)
     * for the reason.
     *
     * Complexity: O(document) for the table lookup, then O(cells in the range).
     */
    tableCellRangeRects(anchor_node: string, focus_node: string): Int32Array;
    /**
     * The normalised rectangle two cell endpoints describe, as
     * [`CellRangeInfo`] — what a drag gesture calls on every pointer-move to
     * learn what it has selected. `anchor_node` and `focus_node` are PARAGRAPH
     * (or cell) node ids; the innermost table containing them is used, so a
     * nested table selects within itself.
     *
     * This never throws: a range that cannot be produced comes back with
     * `found === false` and a `reason`, because the caller is a pointer handler
     * and a refusal must be sayable rather than thrown away.
     *
     * `expanded === true` means the rectangle grew past what was dragged to
     * contain a merged cell, so the UI can say so instead of appearing to select
     * more than the gesture covered (`docs/141` §4.3.5).
     *
     * Complexity: O(document) to locate the table — the same cost every table
     * facade query already pays, and row TBL-15 is the one that fixes it for all
     * of them — then O(cells of the table) for the rectangle. Nothing here is
     * quadratic in the document and it adds no `find_paragraph` scan (HF-184).
     */
    tableCellRange(anchor_node: string, focus_node: string): CellRangeInfo;
    /**
     * Every table painted on page `page_number` (1-based) with its column and row
     * boundaries, as JSON — the geometry a pointer-driven table chrome layer
     * resolves a hover against (`docs/141` D-1).
     *
     * JSON rather than the flat-`Vec<i32>` convention the other geometry calls
     * use, because the payload must carry table **NodeIds** and a caret anchor
     * per boundary, which flat ints cannot express. `applyTableProperties`
     * already establishes JSON as this facade's structured-payload idiom.
     *
     * Shape: `{"tables":[{"node","regular","rows","columns","x","y","w","h",
     * "colEdges":[{"i","x","y","h","width","outer","anchor"}],
     * "rowEdges":[{"i","x","y","w","height","outer","anchor"}]}]}` — all
     * coordinates page-local twips. `i` is the grid position on the leading side
     * of the boundary, `outer` marks the table's own trailing edge, `anchor` is a
     * paragraph inside the band so a resize needs no second query to name what it
     * grabbed, and `width`/`height` are the painted extent of the band the
     * boundary closes (the row axis needs it because `setTableRowHeight` takes an
     * absolute height rather than a delta).
     *
     * **Complexity: O(fragments on `page_number`)** for the geometry — one walk
     * of that page's fragment tree — plus one document walk per table painted on
     * the page to read whether it is *regular*, which is a model question the
     * layout cannot answer and which decides whether a column boundary may be
     * dragged at all. That replaces the `R × (C−1)` whole-layout scans
     * `tableColumnResizeHandles` paid (`109` HF-222): a 20×5 table cost 80 of
     * them, inside a repaint that runs on every caret move, and a hover fires far
     * more often than a caret move. The frontend memoises the answer per page
     * between repaints, so a pointer-move costs nothing at all.
     */
    tableChromeOnPage(page_number: number): string;
    /**
     * Internal column-resize edges for the active regular table, flattened as
     * `[page, x, y, h, column, …]` in page-local twips. `column` is the column to
     * the left of the edge; resizing it preserves the rest of the table.
     */
    tableColumnResizeHandles(node: string): Int32Array;
    /**
     * Preferred width for a specific regular-table column, or `-1` when unset.
     */
    tableColumnWidthAt(node: string, column: number): number;
    /**
     * The table's text wrapping and position, as JSON: `wrap` (`none` |
     * `around`), `floatable`, `hAlign` (`left|center|right|inside|outside|offset`),
     * `hOffsetTwips`, `hRelative` (`column|margin|page`), `vAlign`
     * (`top|center|bottom|inside|outside|inline|offset`), `vOffsetTwips`,
     * `vRelative` (`paragraph|margin|page`), the four distances from text
     * (`topTwips` …) and `allowOverlap`. A table that does not float reports the
     * position Around would start from.
     *
     * **O(document)** for the lookup.
     *
     * # Errors
     * When the node is not in a table.
     */
    tableFloatPosition(node: string): string;
    /**
     * Metadata about the innermost table containing `node`, used by the editor's
     * table-selection affordances. Returns an empty/not-found object when the
     * node is outside a table.
     *
     * Carries per-cell merge state as well as the whole-table `regular` flag
     * (`docs/141` TBL-20): [`TableInfo::merged`] and the `merge*` rectangle
     * answer "is THIS cell merged, and which region", and
     * [`TableInfo::resizable_column_boundaries`] answers "which boundaries may
     * be dragged" — the two questions the UI was previously guessing at from
     * `regular` alone.
     *
     * **Complexity: O(document) for the three id lookups it already made, plus
     * O(cells of THIS table) for the merge geometry** — one pass over the
     * table's own rows, which is why the merge work is computed from the table
     * already in hand and never by resolving a cell id per cell. This is the
     * caret path (`docs/107` §4), so the added cost must not grow with the
     * document, and `table_info_is_linear_in_the_table_not_the_document` holds
     * it by doubling.
     */
    tableInfo(node: string): TableInfo;
    /**
     * The table style options on for the table holding `node`, by name
     * (`headerRow`, `firstColumn`, `totalRow`, `lastColumn`, `bandedRows`,
     * `bandedColumns`); empty outside a table. **O(document)** for the lookup.
     */
    tableLookOptions(node: string): string[];
    /**
     * The settings of a table of contents or figures, as the JSON
     * `TocSettings` the dialog opens on: its instruction's switches plus its
     * entries' tab format. `id` as for
     * [`updateTableOfContents`](Self::update_table_of_contents); empty means
     * the only one. **O(body blocks).**
     *
     * # Errors
     * No such table, or several and `id` was empty.
     */
    tableOfContentsSettings(id: string): string;
    /**
     * One anchor paragraph node id per cell of the `"row"` / `"column"` /
     * `"table"` selection around `node` — the query the cell-format commands need
     * to stop applying to exactly one cell (`docs/141` §1.16, `docs/109` HF-219).
     *
     * This exposes `table_selection_anchors`, which
     * [`tableSelectionRects`](Self::table_selection_rects) already computes and
     * then throws away in favour of rectangles. Deriving the same list again in JS
     * would be a second implementation of one rule.
     *
     * Complexity: O(document) for the table lookup, then O(cells in the
     * selection).
     */
    tableSelectionAnchorNodes(node: string, mode: string): string[];
    /**
     * Cell rectangles for a table selection mode (`"row"`, `"column"`, `"table"`)
     * around `node`, flattened as `[page, x, y, w, h, …]`. This deliberately
     * reports cell boxes, not text ranges: table column selection is not a
     * contiguous document text range.
     */
    tableSelectionRects(node: string, mode: string): Int32Array;
    tableStyleAt(node: string): string;
    /**
     * Returns authored text-box body properties from any document surface.
     */
    textBoxBodyProperties(node: string): string;
    /**
     * Returns a text-box's first model caret without requiring a shaped line
     * box. This keeps entry into empty/newly-created boxes deterministic.
     */
    textBoxCaret(node: string): HitPayload | undefined;
    /**
     * The selectable object (drawing/image/text box) under a page-local point
     * (twips) on 1-based `page`, or `undefined` if the point hits no object —
     * the object-selection counterpart of [`hit_test`](Self::hit_test) (docs/85
     * §3.1 `HitTarget::InlineObject`). The frontend calls this *before* text
     * hit-testing: a hit selects the object as a unit (`Selection::Object`,
     * docs/58 §3), a miss falls through to a text caret. Read-only; no mutation.
     *
     * Scope: inline images/text boxes in top-level body paragraphs
     * (`P1G-OBJ-SELECT`) **and** top-level floating/anchored images and text
     * boxes (`P1G-OBJ-ANCHOR-SELECT`; `anchored` = true). Group children,
     * table-cell and header/footer objects remain later slices.
     * Resolves a page-local point inside an inline TEXT BOX's content, as
     * `{ node, offset, zone }`, or `None` if the point is in no text box.
     *
     * Separate from [`hit_test`] for the same reason `runningHitTest` is: a
     * single click on a text box selects the OBJECT (docs/85 §4), so ordinary
     * clicks keep resolving against the body. The host asks for this only once
     * it has entered the box's text.
     *
     * [`hit_test`]: WasmDocument::hit_test
     */
    textBoxHitTest(page: number, x_twip: number, y_twip: number): HitPayload | undefined;
    /**
     * Reflects effective selected run direction: 0 LTR, 1 RTL, 2 mixed.
     * Complexity: O(document + selected text), with one paragraph index.
     */
    textDirectionState(sn: string, so: number, en: string, eo: number): number;
    /**
     * The Convert Text to Table dialog's suggested column count for the
     * paragraphs `from..=to` at `separator` (`paragraph`, `tab`, `comma`,
     * `semicolon`, `other` with `character`), or `-1` when they cannot be
     * converted. **O(document)** to resolve.
     */
    textToTableColumns(from: string, to: string, separator: string, character: string): number;
    /**
     * Toggles the checked state of the checklist item at `node` — the interaction
     * behind a click on the checkbox marker. Swaps the item's numbering between the
     * unchecked (`☐`) and checked (`☑`) checklist definitions, preserving its
     * level, as one undoable action. Errors if `node` is not a checklist item, so
     * the host only wires it to a checklist marker.
     */
    toggleChecklistItem(node: string): EditResult;
    /**
     * Ticks or unticks the form checkbox at `node`, as one undoable action.
     *
     * Both competitors agree on this interaction, so none of it is invented
     * (`docs/118` §2). ONLYOFFICE's `CInlineLevelSdt.ToggleCheckBox` flips the
     * flag and then **rewrites the control's content** to the checked or
     * unchecked symbol — the glyph is content, not decoration — and Word does
     * the same on a click or on Space. So does this: the flag moves and the
     * run inside the control is replaced with the glyph the document itself
     * declared in `w14:checkedState` / `w14:uncheckedState`, keeping that
     * run's formatting so a 16pt teal box stays 16pt and teal.
     *
     * # Errors
     *
     * When `node` is not inside a form checkbox, so a host cannot wire this to
     * an arbitrary click and silently corrupt a paragraph.
     */
    toggleFormCheckbox(node: string): EditResult;
    /**
     * Toggles a `"bullet"` or `"numbered"` list over the selection's paragraphs, as
     * one undoable action. The shared list definition is created on first use and
     * reused after; the toggle direction (on vs off) is decided by the first
     * selected paragraph — if it already belongs to this list it is turned off,
     * else every selected paragraph is turned on. Pressing Enter in a list item
     * continues the list automatically (split copies the paragraph properties).
     */
    toggleList(start_node: string, start_offset: number, end_node: string, end_offset: number, kind: string): EditResult;
    /**
     * Armed typing with additive character formatting and typed underline.
     */
    typeCharacterText(node: string, offset: number, text: string, bold: boolean | null | undefined, italic: boolean | null | undefined, underline: boolean | null | undefined, strike: boolean | null | undefined, size: number | null | undefined, color: string | null | undefined, highlight: string | null | undefined, vert: string | null | undefined, font: string | null | undefined, session: number, underline_style: string | null | undefined, underline_color: string | null | undefined, json: string, suggesting: boolean, date?: string | null): EditResult;
    /**
     * Additive typed-underline counterpart of [`type_styled_text`](Self::type_styled_text),
     * retaining the same gesture-grouped undo behavior.
     */
    typeStyledTextWithUnderline(node: string, offset: number, text: string, bold: boolean | null | undefined, italic: boolean | null | undefined, underline: boolean | null | undefined, strike: boolean | null | undefined, size_half_points: number | null | undefined, color: string | null | undefined, highlight: string | null | undefined, vert_align: string | null | undefined, font: string | null | undefined, session: number, underline_style?: string | null, underline_color?: string | null): EditResult;
    /**
     * Styled counterpart of [`type_text`](Self::type_text): preserves an armed
     * run format while allowing adjacent keyboard calls in the same host typing
     * session to undo/redo as one user action.
     */
    typeStyledText(node: string, offset: number, text: string, bold: boolean | null | undefined, italic: boolean | null | undefined, underline: boolean | null | undefined, strike: boolean | null | undefined, size_half_points: number | null | undefined, color: string | null | undefined, highlight: string | null | undefined, vert_align: string | null | undefined, font: string | null | undefined, session: number): EditResult;
    /**
     * Incremental keyboard typing with explicit host gesture identity. Each call
     * still edits/reflows immediately; adjacent calls with the same `session`
     * coalesce into one history entry only when the previous caret exactly
     * matches this insertion start.
     */
    typeText(start_node: string, start_offset: number, end_node: string, end_offset: number, text: string, session: number): EditResult;
    /**
     * Undoes the last user action (one or many ops), returning the restored
     * caret + revision.
     *
     * All-or-nothing (HF-045). The entry is popped first so the group is not
     * borrowed from the stack it is about to change, but it is **put back
     * unchanged** if the group cannot apply, and `apply_group` has already
     * restored the document by then. So a refused undo costs the user nothing:
     * the document is what they were looking at, the step is still on the
     * stack, and the error says so. Before this, the entry was popped and
     * dropped whatever happened, and a group that failed on its third of five
     * ops left the document two ops into a state nobody ever saw — with the
     * only route back thrown away.
     */
    undo(): EditResult;
    /**
     * Unfold everything, returning the new fold state as JSON.
     *
     * `foldToLevel(0)` — "show every level".
     */
    unfoldAll(): string;
    /**
     * Word's Arrange ▸ Ungroup: replaces the group `node` with its children as
     * independent floating objects, each anchored where it was already
     * painted, as one undoable action.
     *
     * The group's transform is APPLIED, not discarded: a child of a group
     * scaled to half size comes out at the size it was drawn at, because that
     * is what the reader was looking at. A nested group comes out as a group,
     * which is what makes ungrouping a nest peel one layer at a time the way
     * Word does. Nothing is dropped — see
     * `out_of_group_child` for the two children that come back wrapped in a
     * group of one rather than losing a property `InlineNode` cannot model.
     *
     * # Errors
     *
     * When `node` is not a top-level floating group, or it has no children.
     *
     * **O(document), ONE walk**, then O(children).
     */
    ungroupObject(node: string): EditResult;
    /**
     * Rewrites every caption's `SEQ` result to the number the document resolves
     * now — Word's F9 over the caption sequences, as ONE undoable action.
     *
     * Refuses with a reason when nothing is stale, rather than pushing an empty
     * history entry a user would then have to undo twice.
     *
     * **O(document)** — one walk, then one operation per caption that actually
     * changed. A caption already showing the right number produces no operation,
     * so updating a correct document costs no history.
     */
    updateCaptionNumbers(): EditResult;
    /**
     * Replaces the body text of a comment or reply as one undoable review
     * action (docs/81 REVIEW-GAP-011). Works on a thread root or any reply;
     * only the target's own body text changes — its threading
     * (`para_id`/`parent_para_id`, so a reply stays a reply and export's
     * `w14:paraId`/`w15:paraIdParent` join keys survive reopen), resolved
     * state, author identity, and any anchor markers are preserved
     * untouched. Reviewer edit permission ("edit your own comment") is host
     * policy per the identity seam (docs/68), so the engine trusts the
     * caller and does not enforce authorship here.
     */
    updateComment(comment: string, text: string): EditResult;
    /**
     * Redefines paragraph style `name` so its run and paragraph formatting match
     * the current selection — Word's "Update `<style>` to Match Selection". Every
     * paragraph that references the style reflows. Round-trip safe (the style
     * registry is regenerated on export). Errors if no paragraph style with that
     * name exists.
     */
    updateStyleFromSelection(start_node: string, start_offset: number, end_node: string, end_offset: number, name: string): EditResult;
    /**
     * Updates a table of contents. `mode` is `"pageNumbers"` (re-read the
     * pagination, keep the entries) or `"entire"` (rebuild the entries from the
     * heading outline) — the split Word and ONLYOFFICE both offer.
     *
     * `id` is the 32-hex field-range id from
     * [`fieldRangeSpans`](Self::field_range_spans); passing an empty string
     * means "the document's only table of contents", which is refused rather
     * than guessed when there is not exactly one.
     *
     * One undoable action under `HistoryKind::FieldChange`; the caret does not
     * move, because an update is not a place the user asked to go.
     *
     * **Complexity: O(document)** — see the module note.
     *
     * # Errors
     * When `id` names no field range, when no (or more than one) contents field
     * exists and `id` was empty, when `mode` is neither of the two, when the
     * range's markers are not at body top level, or — for `"pageNumbers"` — when
     * the number of entries no longer matches the number of headings, which is
     * the case that needs a whole rebuild rather than new numbers on the wrong
     * rows.
     */
    updateTableOfContents(id: string, mode: string): EditResult;
    /**
     * The watermark of the section holding `node`, in the shape
     * [`set_watermark`](Self::set_watermark) accepts. `kind` is `"none"` when the
     * section has none, which is also what the dialog opens on.
     *
     * `null` only when the document has no section at all.
     */
    watermark(node: string): string;
    /**
     * The byte range `[start, end]` of the word at `offset` (double-click select),
     * as `[start, end]`; empty if the offset is not within a word.
     */
    wordAt(node: string, offset: number): Uint32Array;
    /**
     * Whether the document has at least one undone action available to redo.
     */
    readonly canRedo: boolean;
    /**
     * Whether the document has at least one user action available to undo.
     */
    readonly canUndo: boolean;
    /**
     * The session's state, as JSON, for a chrome that shows it.
     *
     * Always answerable, including before a join and after a stop, so the chrome has one thing
     * to ask rather than three. O(1).
     */
    readonly collabState: string;
    /**
     * Why this document cannot be edited, or the empty string when it can be.
     *
     * One document in the product is read-only: one too large to lay out
     * whole, which the viewer opens one page-window at a time (`docs/113`).
     * Every edit is refused at the atomic choke point, with this sentence.
     *
     * It is a getter rather than only an error because a host must be able to
     * **show a disabled control with a reason** instead of a control that
     * looks live and then refuses — `SKILL.md` §10, "never a dead control".
     * The host does not read it yet; `docs/113` §8 records that as the work
     * this seam exists for, rather than leaving it to be discovered.
     */
    readonly editingUnavailableReason: string;
    /**
     * The document's page count, or — while it is being measured — an
     * ESTIMATE scaled from the prefix measured so far.
     *
     * Equal to [`page_count`](Self::page_count) once
     * [`page_count_is_exact`](Self::page_count_is_exact) is true. Show it
     * only with a marker that says it is approximate.
     */
    readonly estimatedPageCount: number;
    /**
     * Which non-printing characters `renderPage` is painting, as JSON:
     * `{"paragraph":bool,"tab":bool,"space":bool,"lineBreak":bool,
     * "pageBreak":bool,"color":"#rrggbbaa"|null,"any":bool}`.
     *
     * `any` is the state of the ¶ button — true when at least one mark is on.
     */
    readonly formattingMarks: string;
    /**
     * The namespace this replica currently mints in, as 16 lowercase hex digits.
     *
     * Host-visible so an integration can assert its replicas are partitioned rather than
     * assume it, and so a support report can say which space a node id came from.
     */
    readonly identitySpace: string;
    /**
     * Returns the deterministic import compatibility report as JSON.
     */
    readonly importReportJson: string;
    /**
     * The current layout view as JSON — `{ "reflow": bool, "contentWidthTwip":
     * n|null, "tileHeightTwip": n|null, "gutterTwip": n|null, "approximations":
     * [string] }` — so a host can render its own toggle state from the engine
     * rather than from a shadow copy that can drift out of step with it.
     */
    readonly layoutView: string;
    /**
     * Whether [`page_count`](Self::page_count) is the whole document's, or
     * only of the prefix measured so far.
     *
     * The one flag every surface that shows or uses a total reads: the page
     * indicator, `NUMPAGES`, printing and the scrollbar. `AGENTS.md` — a
     * number that is not exact is never presented as though it were.
     */
    readonly pageCountIsExact: boolean;
    /**
     * The number of laid-out pages.
     *
     * A windowed body takes it from the measure tier, which `docs/113` §6.4
     * measured as identical to `paginate_document`'s (29,621 pages on the
     * owner's file) — reporting the resident window's length here would tell
     * a host with 29,621 pages that it had five, and every page past the
     * fifth would simply not exist as far as the viewer, the scrollbar,
     * printing and `NUMPAGES` were concerned.
     *
     * These pages are always real pages, never estimates. While a long
     * document is still being measured in the background (`docs/116` §7) this
     * is the count of the part measured so far, and
     * [`page_count_is_exact`](Self::page_count_is_exact) is `false`; a host
     * that shows a total to the reader must ask that too, and
     * [`estimated_page_count`](Self::estimated_page_count) for the number to
     * show beside a `~`.
     */
    readonly pageCount: number;
    /**
     * What this participant is allowed to do, as the capability names a host passes to
     * `WasmDocument::adopt_participant_capabilities`, sorted.
     *
     * Host-visible so chrome can disable a control and *say why*, rather than discovering the
     * refusal by sending the gesture. Empty means read-only.
     */
    readonly participantCapabilities: string[];
    /**
     * How this PDF-origin session was opened: `"flowing"` (the default open)
     * or `"fixed"` ("Keep exact page layout"); empty for a session that is
     * not PDF-origin. O(1).
     */
    readonly pdfLayout: string;
    /**
     * What OCR did when the PDF this session came from was imported, as JSON
     * (`rasterPages`, `hybridPages`, `regionsRecognized`, `regionsSkipped`,
     * `wordsKept`, `provider`); empty for a session not opened from a PDF.
     * O(1).
     */
    readonly pdfOcrSummaryJson: string;
    /**
     * Whether this session was opened from a PDF and keeps its original:
     * what "Convert to flowing document" and "Recognise text in scanned
     * pages" are enabled by. O(1).
     */
    readonly pdfOrigin: boolean;
    /**
     * User-facing label for the next redoable action, or an empty string when
     * the redo stack is empty.
     */
    readonly redoLabel: string;
    /**
     * Whether the read-only markup view is currently shown.
     */
    readonly showingChanges: boolean;
    /**
     * Returns the stable format identifier detected for the open source.
     */
    readonly sourceFormat: string;
    /**
     * Whether the document's Track Changes setting is on (`w:trackRevisions`,
     * `docs/165` M7): the flag Word saves a document with while tracking is on,
     * and opens it with. The host opens such a document in Suggesting mode. O(1).
     */
    readonly trackRevisions: boolean;
    /**
     * User-facing label for the next undoable action, or an empty string when
     * history is empty. The engine owns this vocabulary so the host never has to
     * reverse-engineer a command from its inverse operations.
     */
    readonly undoLabel: string;
}

/**
 * A format-neutral export result returned across the JS/WASM boundary.
 */
export class WasmExportArtifact {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Returns a copy of the encoded file bytes.
     */
    readonly bytes: Uint8Array;
    /**
     * Returns the stable emitted format identifier.
     */
    readonly format: string;
    /**
     * Returns the emitted MIME type.
     */
    readonly mimeType: string;
    /**
     * Returns the deterministic export compatibility report as JSON.
     */
    readonly reportJson: string;
    /**
     * Returns the suggested filename extension without a leading dot.
     */
    readonly suggestedExtension: string;
    /**
     * Returns the emitted format profile/version, when known.
     */
    readonly version: string | undefined;
}

/**
 * Everyone in the room, and where they are looking.
 *
 * Created on joining a room and **dropped when the connection ends** — presence
 * does not outlive its transport. Holds no document, issues no `Operation`, and
 * reaches no revision log.
 */
export class WasmRoster {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `caretFrame` while this participant's assistant is writing at `agent_node` /
     * `agent_offset` (`docs/178` §10): every other replica draws a "Misty AI" caret
     * there. An empty `agent_node` is no assistant, exactly `caretFrame`.
     */
    caretFrameWithAgent(document: WasmDocument, anchor: string, anchor_offset: number, head: string, head_offset: number, agent_node: string, agent_offset: number): Uint8Array | undefined;
    /**
     * Builds a typed, bounded caret frame. Unchanged positions produce no frame.
     */
    caretFrame(document: WasmDocument, anchor: string, anchor_offset: number, head: string, head_offset: number): Uint8Array | undefined;
    /**
     * Clears transient membership and resends the current position after reconnect.
     */
    clear(): void;
    /**
     * Forgets `client` — it left, or its connection dropped. Returns whether
     * anything was held.
     *
     * A host calls this on a leave frame **and** on a connection-state change,
     * which is what ONLYOFFICE's `Remove_ForeignCursor` does: a caret that
     * outlives its owner is worse than no caret, because the reader believes
     * somebody is there.
     */
    forget(client: bigint): boolean;
    /**
     * One participant's payload, exactly as it arrived, or `undefined` if that
     * participant is not held.
     *
     * Bytes, not text: the engine never interprets the payload and this boundary
     * does not either. A host that put UTF-8 JSON in decodes it itself and knows
     * what it put there.
     */
    payloadOf(client: bigint): Uint8Array | undefined;
    /**
     * Records `client`'s presence, replacing whatever that client had.
     *
     * `client` is the participant number **the relay assigned**, which the host
     * takes from the session the frame arrived on and never from the frame's
     * contents — there is no identity field in a presence frame for a sender to
     * put a claim in, and this argument is where the receiver supplies the
     * answer instead.
     *
     * `clock` is the sender's own monotonic count of the updates it has sent. It
     * is not a document revision and is not ordered against edits: presence
     * merges with nothing, so it needs no position in the total order. An update
     * whose clock is not newer than the one already held is **ignored** and
     * reported as `"stale"` — the defect ONLYOFFICE guards with
     * `participantsTimestamp`, where a roster arriving out of order moves a caret
     * backwards and leaves it there.
     *
     * Returns what happened, so a host repaints only when something moved:
     * `"joined"`, `"moved"` or `"stale"`.
     *
     * Complexity: O(log participants). Nothing about the document is read.
     *
     * # Errors
     *
     * Throws when the payload is above [`max_presence_bytes`], and when a **new**
     * participant would take the room past [`max_participants`]. Neither changes
     * the roster, and a participant already in a full room may still move — the
     * cap is on membership, not on movement, or every caret in a busy room would
     * freeze.
     */
    presenceUpdate(client: bigint, clock: bigint, payload: Uint8Array | number[]): string;
    /**
     * Reads awareness and departures through the engine codec. No browser wire parsing.
     */
    receiveFrame(frame: Uint8Array | number[]): void;
    /**
     * Maps the roster across edits and returns geometry from the document engine.
     * A participant whose assistant is writing also carries `agent: {caret}`, the AI
     * caret's rectangle (`docs/178` §10).
     */
    remoteSelections(document: WasmDocument): string;
    /**
     * Whether nobody is held — a room this replica is alone in, which under
     * "one doc, one room" is the ordinary state of a shared document on its
     * first open rather than an error.
     */
    readonly isEmpty: boolean;
    /**
     * This replica's own row of [`participants`](Self::participants) as JSON
     * (`{client, profile?, attested}`), or `null` before the room has welcomed it.
     */
    readonly me: string;
    /**
     * How many participants are held.
     */
    readonly participantCount: number;
    /**
     * Everyone held, in participant-number order, as JSON:
     * `[{"client":n,"clock":n,"payloadBytes":n}]`.
     *
     * Participant-number order, not map-iteration order, so two replicas list
     * the room identically and a reader's sidebar does not reshuffle itself on
     * every update.
     *
     * The payload itself is **not** in this JSON, and that is deliberate: it is
     * opaque bytes, and the only lossless way to put arbitrary bytes in JSON is
     * to invent an encoding at the boundary. `payloadBytes` is its length, so a
     * host can render a participant chip without touching the payload at all,
     * and [`payload_of`](Self::payload_of) hands back the bytes unchanged for the
     * ones it wants to draw.
     *
     * Complexity: O(participants), capped at [`max_participants`].
     *
     * Since `docs/175` §4.3 the list is **everyone present**, not only everyone who has sent a
     * caret: the relay's participant list joins the caret roster, and each row carries
     * `profile` (`{id, name, initials?, color?, avatarUrl?}`, when anybody named the person)
     * and `attested` (whether the host vouched for it). A participant present but caretless has
     * no `clock` or `payloadBytes`. This replica is included; [`me`](Self::me) says which row
     * it is.
     */
    readonly participants: string;
}

/**
 * A resumable comparison of two checkpoints.
 *
 * Owns both parsed sides, so it references nothing in the live editing session
 * and can be created, driven and dropped without touching it.
 */
export class WasmVersionDiff {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The projected text of one block on one SIDE of this comparison — the
     * **context** a unified diff puts around a change.
     *
     * `side` is `"left"` (the older state) or `"right"` (the newer), matching
     * [`begin_version_diff`]'s orientation. `story` and `path` are the JSON of a
     * change record's `DiffAnchor.story` and `DiffAnchor.path`, which is what a
     * JS host already holds — so a caller walks a path's last index ±1, ±2 to
     * ask for the neighbours, and the `None` at the end of a sibling list is
     * what tells it where the document stops.
     *
     * # Why this and not a wider sidecar
     *
     * A change record names only what CHANGED. GitHub's unified diff is
     * recognisable because of the lines around each change, and those lines are
     * unchanged blocks: there is nothing in the sidecar to render them from, and
     * putting them there would mean emitting K neighbours per change for a
     * reader who expands none of them. This is the pull half of the same data,
     * and the engine is where it is cheap: the two parsed sides are already
     * resident.
     *
     * `None` when the side is not `"left"`/`"right"`, when either argument is
     * not readable as its type, when the path names a row or a cell rather than
     * a block, when it leaves the document's shape — which is exactly how a
     * caller discovers it has reached the first or last sibling — and when the
     * block it names is not a paragraph. Every one of those is a legitimate
     * answer to "is there a block here", so none of them throws.
     *
     * Complexity: **O(depth + the block's inlines)** per call. Deliberately not
     * O(document) and deliberately not cached: a reader expanding context is an
     * interaction, and `docs/107` §4 holds per-interaction work to O(1) in
     * document size.
     */
    blockTextAt(side: string, story: string, path: string): string | undefined;
    /**
     * Blocks projected so far. Real progress: it counts work actually done.
     */
    blocksProjected(): number;
    /**
     * Blocks to project in total, or 0 while the second side is still being
     * parsed. A host shows an indeterminate bar until this is non-zero and a
     * determinate one after — rather than a bar that pretends to know.
     */
    blocksTotal(): number;
    /**
     * Stops the job. Takes effect immediately; no result is produced.
     *
     * A half-finished diff is worse than none, because a reader cannot tell it
     * is half-finished.
     */
    cancel(): void;
    /**
     * The sidecar JSON, once the state is `"complete"`. `undefined` before that,
     * after a cancellation, and on a second call.
     */
    result(): string | undefined;
    /**
     * Does at most `budget` blocks of work and returns the new state:
     * `"parsing"`, `"working"`, `"complete"` or `"cancelled"`.
     *
     * A `"parsing"` slice costs one whole document parse and cannot be cut
     * short; every later slice honours the budget. Pass
     * [`DEFAULT_DIFF_SLICE`] until the host has measured what its frame affords.
     *
     * # Errors
     *
     * Throws when either checkpoint fails admission or import — a corrupt or
     * oversized checkpoint is reported, not silently compared as if empty.
     */
    step(budget: number): string;
}

/**
 * Starts a comparison of two checkpoints. Nothing is parsed yet.
 *
 * The older state is `left` and the newer is `right`; insertions are what the
 * right side has and the left does not, which is the same orientation review
 * uses.
 *
 * **O(bytes copied)** — the two byte arrays cross the boundary once and are held
 * until the job's phases consume them.
 */
export function beginVersionDiff(left: Uint8Array | number[], right: Uint8Array | number[]): WasmVersionDiff;

/**
 * The bytes of a face this module ships, for the PDF module's standard-14
 * resolver (`misty-docs-pdf-read` `provision`): `Liberation Sans`, `Serif` or
 * `Mono` in any style. `None` for anything else. O(face bytes): a copy.
 *
 * Read through the layout crate's own functions (`fonts::family_name`,
 * `fonts::face_bytes`), never by naming a `fonts` constant here: a `const`
 * holding `include_bytes!` (or a table of them, `FAMILIES`) is emitted again
 * in every crate that names it. Naming the twelve `LIBERATION_*` constants
 * linked a second 4.35 MB copy; naming `FAMILIES` a second copy of every face
 * (measured, `docs/182` §17a).
 */
export function bundledFace(family: string, bold: boolean, italic: boolean): Uint8Array | undefined;

/**
 * The decimal separator a BCP-47 language tag implies, as the literal character
 * `"."` or `","`, for a host that has a locale but no separator preference.
 *
 * Coarse by construction, and documented as such in the engine: it keys off the
 * language subtag alone, so `es-ES` (comma) and `es-MX` (dot) both report the
 * language's majority convention. A host with CLDR data already knows better
 * and should pass its own answer to [`format_measurement`] instead of calling
 * this.
 *
 * Parsing accepts both separators regardless of this; only formatting needs to
 * choose one, because its output is read rather than parsed.
 */
export function decimalSeparatorForLanguage(language_tag: string): string;

/**
 * [`DEFAULT_DIFF_SLICE`], for a host that would otherwise hardcode it.
 *
 * A number typed into `version_panel.mjs` is a number with no committed
 * artifact behind it, which is the `105` EV-002 shape. The engine owns the
 * starting slice because the engine knows what a unit of its own work is.
 */
export function defaultDiffSlice(): number;

/**
 * The unit to default to before anyone has chosen, from a region code or a full
 * BCP-47 tag. Returns an id from [`measurement_units`].
 *
 * Inches for the United States and Canada, centimetres everywhere else — the
 * rule ONLYOFFICE applies and the two countries whose paper sizes are imperial.
 * `"us"`, `"en-US"` and `"en_us"` all give `"inch"`.
 *
 * This is a **default**, not a lock: a host stores what the person chose and
 * only falls back here on a first run.
 */
export function defaultMeasurementUnit(region: string): string;

/**
 * Compares two checkpoints in one blocking call and returns the sidecar JSON.
 *
 * **Blocking and O(document).** For a Worker, a native host, or a headless
 * caller. A host on a UI thread must use [`begin_version_diff`] and drive
 * [`WasmVersionDiff::step`]; this is here so those callers do not each write
 * their own driver loop, not as a shortcut past the budget.
 *
 * # Errors
 *
 * Throws when either side fails admission or import.
 */
export function diffVersions(left: Uint8Array | number[], right: Uint8Array | number[]): string;

/**
 * The engine's version, taken from the crate manifest at compile time.
 *
 * The About dialog needs a version to show, and a string typed into the HTML
 * would be a number on a user-facing surface that no committed artifact backs
 * — the failure mode `105` EV-002 exists for, where a page claimed 19
 * construct families against 26 in the data. `CARGO_PKG_VERSION` cannot drift
 * from the manifest, because it IS the manifest.
 */
export function engineVersion(): string;

/**
 * Writes a twip value for a person to read, in `unit_id`, to that unit's
 * display precision.
 *
 * `separator` is `"."` or `","` (the words `"dot"` and `"comma"` are accepted
 * too, for a host that would rather not pass punctuation). It is explicit
 * because the engine holds no locale of its own and must not infer one from the
 * host process — `docs/124` is where the chrome resolves one.
 *
 * `format` then `parse` is a fixed point for every displayable value, which the
 * engine holds with an exhaustive guard: what a host shows is what it reads
 * back.
 *
 * # Errors
 *
 * Throws for an unknown `unit_id` or an unknown `separator`, rather than quietly
 * falling back to inches and a dot — a silently substituted unit is a wrong
 * number presented as a right one.
 */
export function formatMeasurement(twips: number, unit_id: string, separator: string): string;

/**
 * The most participants one room's roster will hold, for the same reason.
 *
 * Past this a participant is refused rather than the roster growing without
 * limit: the roster is fanned out to everyone, so the cost of the *n*-th
 * participant is paid *n* times.
 */
export function maxParticipants(): number;

/**
 * The most bytes one participant's presence payload may carry, for a host that
 * would otherwise hardcode it.
 *
 * Published rather than written into the chrome because the engine owns the
 * bound: a number typed into a JS file is a number with no committed artifact
 * behind it (`105` EV-002). A host that composes a payload checks it against
 * this before sending, so an oversized caret is caught where it can be fixed
 * instead of refused at the far end.
 */
export function maxPresenceBytes(): number;

/**
 * Every unit a chooser should offer, in order, as JSON.
 *
 * `[{"id","suffix","decimalPlaces","stepTwip"}]` — the stable id to persist and
 * pass back, the abbreviation to show, how many decimals a field in this unit
 * displays, and the twip value of one of those decimal steps (a spinner's
 * `step`).
 *
 * The order is the engine's — metric coarse to fine, then imperial, then
 * typographic — and is **not** ONLYOFFICE's (`cm`, `pt`, `inch`, with no
 * millimetre or pica at all) nor Word's (inches first). It carries no index,
 * because an index is the thing a host must never persist.
 *
 * `decimalPlaces` is not a taste choice: it is the largest precision for which
 * one display step is still at least one whole twip, so a field built from it
 * never shows a digit that cannot survive a round trip. Millimetres get one
 * decimal for that reason, not out of neglect.
 */
export function measurementUnits(): string;

/**
 * An empty roster, for a host that has just joined a room.
 *
 * A document in mode 1 — a file opened with no link and no embedding host — does
 * not call this and needs nothing from it.
 */
export function newRoster(): WasmRoster;

/**
 * Auto-detects a registered document format, imports it, and paginates it.
 *
 * Errors (bad ZIP, admission failure, import failure) throw a JS `Error`.
 */
export function open(bytes: Uint8Array | number[]): WasmDocument;

/**
 * Imports bytes through one explicitly selected stable format identifier.
 */
export function openAs(bytes: Uint8Array | number[], format_id: string): WasmDocument;

/**
 * Opens the PDF module's finished import as an editing session. `original`
 * is the file that was imported; it is retained for the exact save.
 *
 * O(document): the snapshot parse and the layout, the cost of any open.
 *
 * # Errors
 *
 * A malformed package, an original that is not the imported file, or a
 * document the snapshot importer refuses.
 */
export function openPdfImport(_package: Uint8Array | number[], original: Uint8Array | number[]): WasmDocument;

/**
 * Opens the PDF module's flowing package (the default open, and "Convert to
 * flowing document") as a flowing document. `original`, when given, must be
 * the PDF the package was made from; it is kept so the editor can open the
 * PDF again (in its exact layout, or with OCR), never written back: saved as
 * PDF the document is the semantic writer, reported. Without it the session
 * is not PDF-origin. Its import report is the whole import's, with
 * `pdf.import.layout_inferred`. O(document).
 *
 * # Errors
 *
 * A malformed package, an original that is not the converted file, or a
 * document the snapshot importer refuses.
 */
export function openPdfReflow(_package: Uint8Array | number[], original?: Uint8Array | number[] | null): WasmDocument;

/**
 * Reads what a person typed into a measurement field, in twips.
 *
 * `unit_id` is the id of the unit the field is **labelled** in, and is used only
 * when the text carries no suffix of its own: `"2.5"` in a centimetre field is
 * 2.5 cm, while `"2.5 in"` is 2.5 inches whatever the field is labelled. Both
 * `.` and `,` are accepted as the decimal separator, so a German user typing
 * `2,54` into a field a host formatted as `2.54` is understood.
 *
 * Exact: the amount is kept as a scaled integer and converted by exact rational
 * arithmetic, so `"2.54"` cm is 1440 twips and not 1439.9997 rounded.
 *
 * # Errors
 *
 * Throws, with the engine's message, for an empty field, a value that is not a
 * number (a group separator — `1,234.5` — lands here rather than being guessed
 * at), an unknown unit suffix, more significant digits than the exact conversion
 * accepts, and a value outside the twip grid. **A refusal, never a zero**: a
 * field that quietly reads an unparseable entry as 0 applies a margin nobody
 * asked for.
 */
export function parseMeasurement(text: string, unit_id: string): number;

/**
 * Registers the PDF module's half of the byte-preserving save.
 */
export function setPdfSavePlanner(host: any): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_caret_free: (a: number, b: number) => void;
    readonly __wbg_cellrangeinfo_free: (a: number, b: number) => void;
    readonly __wbg_celltextrange_free: (a: number, b: number) => void;
    readonly __wbg_docstats_free: (a: number, b: number) => void;
    readonly __wbg_editresult_free: (a: number, b: number) => void;
    readonly __wbg_format_free: (a: number, b: number) => void;
    readonly __wbg_get_shapeformat_fill: (a: number) => [number, number];
    readonly __wbg_get_shapeformat_headEnd: (a: number) => [number, number];
    readonly __wbg_get_shapeformat_outline: (a: number) => [number, number];
    readonly __wbg_get_shapeformat_outlineDash: (a: number) => [number, number];
    readonly __wbg_get_shapeformat_outlineWidthEmu: (a: number) => [number, number];
    readonly __wbg_get_shapeformat_tailEnd: (a: number) => [number, number];
    readonly __wbg_hitpayload_free: (a: number, b: number) => void;
    readonly __wbg_indents_free: (a: number, b: number) => void;
    readonly __wbg_linkhit_free: (a: number, b: number) => void;
    readonly __wbg_objecthitpayload_free: (a: number, b: number) => void;
    readonly __wbg_pagebitmap_free: (a: number, b: number) => void;
    readonly __wbg_pagesize_free: (a: number, b: number) => void;
    readonly __wbg_paragraphflags_free: (a: number, b: number) => void;
    readonly __wbg_paragraphspacing_free: (a: number, b: number) => void;
    readonly __wbg_paragraphstate_free: (a: number, b: number) => void;
    readonly __wbg_pictureraster_free: (a: number, b: number) => void;
    readonly __wbg_rulergeometry_free: (a: number, b: number) => void;
    readonly __wbg_runninghitpayload_free: (a: number, b: number) => void;
    readonly __wbg_runstyle_free: (a: number, b: number) => void;
    readonly __wbg_set_shapeformat_fill: (a: number, b: number, c: number) => void;
    readonly __wbg_set_shapeformat_headEnd: (a: number, b: number, c: number) => void;
    readonly __wbg_set_shapeformat_outline: (a: number, b: number, c: number) => void;
    readonly __wbg_set_shapeformat_outlineDash: (a: number, b: number, c: number) => void;
    readonly __wbg_set_shapeformat_outlineWidthEmu: (a: number, b: number, c: number) => void;
    readonly __wbg_set_shapeformat_tailEnd: (a: number, b: number, c: number) => void;
    readonly __wbg_shapeformat_free: (a: number, b: number) => void;
    readonly __wbg_stylepreview_free: (a: number, b: number) => void;
    readonly __wbg_tableinfo_free: (a: number, b: number) => void;
    readonly __wbg_textmatch_free: (a: number, b: number) => void;
    readonly __wbg_wasmdocument_free: (a: number, b: number) => void;
    readonly __wbg_wasmexportartifact_free: (a: number, b: number) => void;
    readonly __wbg_wasmroster_free: (a: number, b: number) => void;
    readonly __wbg_wasmversiondiff_free: (a: number, b: number) => void;
    readonly beginVersionDiff: (a: number, b: number, c: number, d: number) => number;
    readonly bundledFace: (a: number, b: number, c: number, d: number) => [number, number];
    readonly caret_node: (a: number) => [number, number];
    readonly caret_offset: (a: number) => number;
    readonly cellrangeinfo_cells: (a: number) => number;
    readonly cellrangeinfo_columnCount: (a: number) => number;
    readonly cellrangeinfo_expanded: (a: number) => number;
    readonly cellrangeinfo_firstColumn: (a: number) => number;
    readonly cellrangeinfo_firstRow: (a: number) => number;
    readonly cellrangeinfo_found: (a: number) => number;
    readonly cellrangeinfo_lastColumn: (a: number) => number;
    readonly cellrangeinfo_lastRow: (a: number) => number;
    readonly cellrangeinfo_reason: (a: number) => [number, number];
    readonly cellrangeinfo_reasonCode: (a: number) => [number, number];
    readonly cellrangeinfo_rowCount: (a: number) => number;
    readonly cellrangeinfo_table: (a: number) => [number, number];
    readonly celltextrange_endNode: (a: number) => [number, number];
    readonly celltextrange_endOffset: (a: number) => number;
    readonly celltextrange_found: (a: number) => number;
    readonly celltextrange_startNode: (a: number) => [number, number];
    readonly celltextrange_startOffset: (a: number) => number;
    readonly decimalSeparatorForLanguage: (a: number, b: number) => [number, number];
    readonly defaultDiffSlice: () => number;
    readonly defaultMeasurementUnit: (a: number, b: number) => [number, number];
    readonly diffVersions: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly docstats_characters: (a: number) => number;
    readonly docstats_characters_with_spaces: (a: number) => number;
    readonly docstats_pages: (a: number) => number;
    readonly docstats_paragraphs: (a: number) => number;
    readonly docstats_words: (a: number) => number;
    readonly editresult_anchorNode: (a: number) => [number, number];
    readonly editresult_anchorOffset: (a: number) => number;
    readonly editresult_dirtyPages: (a: number) => [number, number];
    readonly editresult_node: (a: number) => [number, number];
    readonly editresult_offset: (a: number) => number;
    readonly editresult_pageCount: (a: number) => number;
    readonly editresult_pasteLoss: (a: number) => [number, number];
    readonly editresult_placedObject: (a: number) => [number, number];
    readonly editresult_revision: (a: number) => number;
    readonly engineVersion: () => [number, number];
    readonly formatMeasurement: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly format_bold: (a: number) => number;
    readonly format_boldState: (a: number) => number;
    readonly format_italic: (a: number) => number;
    readonly format_italicState: (a: number) => number;
    readonly format_strike: (a: number) => number;
    readonly format_strikeState: (a: number) => number;
    readonly format_underline: (a: number) => number;
    readonly format_underlineState: (a: number) => number;
    readonly hitpayload_node: (a: number) => [number, number];
    readonly hitpayload_offset: (a: number) => number;
    readonly hitpayload_zone: (a: number) => [number, number];
    readonly indents_endTwip: (a: number) => number;
    readonly indents_firstLineTwip: (a: number) => number;
    readonly indents_hangingTwip: (a: number) => number;
    readonly indents_startTwip: (a: number) => number;
    readonly linkhit_anchor: (a: number) => [number, number];
    readonly linkhit_endNode: (a: number) => [number, number];
    readonly linkhit_endOffset: (a: number) => number;
    readonly linkhit_kind: (a: number) => [number, number];
    readonly linkhit_startNode: (a: number) => [number, number];
    readonly linkhit_startOffset: (a: number) => number;
    readonly linkhit_targetNode: (a: number) => [number, number];
    readonly linkhit_targetOffset: (a: number) => number;
    readonly linkhit_targetPage: (a: number) => number;
    readonly linkhit_tooltip: (a: number) => [number, number];
    readonly linkhit_url: (a: number) => [number, number];
    readonly maxParticipants: () => number;
    readonly maxPresenceBytes: () => number;
    readonly measurementUnits: () => [number, number];
    readonly newRoster: () => number;
    readonly objecthitpayload_anchored: (a: number) => number;
    readonly objecthitpayload_canAltText: (a: number) => number;
    readonly objecthitpayload_canCrop: (a: number) => number;
    readonly objecthitpayload_canDelete: (a: number) => number;
    readonly objecthitpayload_canEditText: (a: number) => number;
    readonly objecthitpayload_canFill: (a: number) => number;
    readonly objecthitpayload_canMove: (a: number) => number;
    readonly objecthitpayload_canMoveInText: (a: number) => number;
    readonly objecthitpayload_canResize: (a: number) => number;
    readonly objecthitpayload_canRotate: (a: number) => number;
    readonly objecthitpayload_canStroke: (a: number) => number;
    readonly objecthitpayload_canWrap: (a: number) => number;
    readonly objecthitpayload_capabilityReasons: (a: number) => [number, number];
    readonly objecthitpayload_kind: (a: number) => [number, number];
    readonly objecthitpayload_locksAspectRatio: (a: number) => number;
    readonly objecthitpayload_node: (a: number) => [number, number];
    readonly objecthitpayload_page: (a: number) => number;
    readonly objecthitpayload_path: (a: number) => [number, number];
    readonly objecthitpayload_rect: (a: number) => [number, number];
    readonly objecthitpayload_root: (a: number) => [number, number];
    readonly objecthitpayload_subject: (a: number) => [number, number];
    readonly objecthitpayload_surface: (a: number) => [number, number];
    readonly open: (a: number, b: number) => [number, number, number];
    readonly openAs: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly openPdfImport: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly openPdfReflow: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly pagebitmap_heightPx: (a: number) => number;
    readonly pagebitmap_rgba: (a: number) => [number, number];
    readonly pagebitmap_widthPx: (a: number) => number;
    readonly pagesize_heightTwip: (a: number) => number;
    readonly pagesize_widthTwip: (a: number) => number;
    readonly paragraphflags_keepLines: (a: number) => number;
    readonly paragraphflags_keepNext: (a: number) => number;
    readonly paragraphflags_pageBreakBefore: (a: number) => number;
    readonly paragraphspacing_afterFromStyle: (a: number) => number;
    readonly paragraphspacing_afterTwip: (a: number) => number;
    readonly paragraphspacing_beforeFromStyle: (a: number) => number;
    readonly paragraphspacing_beforeTwip: (a: number) => number;
    readonly paragraphspacing_lineFromStyle: (a: number) => number;
    readonly paragraphspacing_linePercent: (a: number) => number;
    readonly paragraphspacing_lineRule: (a: number) => number;
    readonly paragraphspacing_lineTwip: (a: number) => number;
    readonly paragraphstate_afterMixed: (a: number) => number;
    readonly paragraphstate_afterTwip: (a: number) => number;
    readonly paragraphstate_alignment: (a: number) => [number, number];
    readonly paragraphstate_alignmentMixed: (a: number) => number;
    readonly paragraphstate_beforeMixed: (a: number) => number;
    readonly paragraphstate_beforeTwip: (a: number) => number;
    readonly paragraphstate_borderEdges: (a: number) => number;
    readonly paragraphstate_bordersMixed: (a: number) => number;
    readonly paragraphstate_count: (a: number) => number;
    readonly paragraphstate_endMixed: (a: number) => number;
    readonly paragraphstate_endTwip: (a: number) => number;
    readonly paragraphstate_firstLineMixed: (a: number) => number;
    readonly paragraphstate_firstLineTwip: (a: number) => number;
    readonly paragraphstate_hangingMixed: (a: number) => number;
    readonly paragraphstate_hangingTwip: (a: number) => number;
    readonly paragraphstate_keepLinesState: (a: number) => number;
    readonly paragraphstate_keepNextState: (a: number) => number;
    readonly paragraphstate_lineMixed: (a: number) => number;
    readonly paragraphstate_linePercent: (a: number) => number;
    readonly paragraphstate_pageBreakBeforeState: (a: number) => number;
    readonly paragraphstate_shading: (a: number) => number;
    readonly paragraphstate_shadingMixed: (a: number) => number;
    readonly paragraphstate_startMixed: (a: number) => number;
    readonly paragraphstate_startTwip: (a: number) => number;
    readonly paragraphstate_style: (a: number) => [number, number];
    readonly paragraphstate_styleMixed: (a: number) => number;
    readonly parseMeasurement: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly pictureraster_dpi: (a: number) => number;
    readonly pictureraster_heightPx: (a: number) => number;
    readonly pictureraster_png: (a: number) => [number, number];
    readonly pictureraster_widthPx: (a: number) => number;
    readonly rulergeometry_marginEndTwip: (a: number) => number;
    readonly rulergeometry_marginStartTwip: (a: number) => number;
    readonly rulergeometry_widthTwip: (a: number) => number;
    readonly runninghitpayload_band: (a: number) => [number, number];
    readonly runninghitpayload_node: (a: number) => [number, number];
    readonly runninghitpayload_offset: (a: number) => number;
    readonly runstyle_color: (a: number) => [number, number];
    readonly runstyle_colorMixed: (a: number) => number;
    readonly runstyle_font: (a: number) => [number, number];
    readonly runstyle_fontMixed: (a: number) => number;
    readonly runstyle_highlight: (a: number) => [number, number];
    readonly runstyle_highlightMixed: (a: number) => number;
    readonly runstyle_sizeMixed: (a: number) => number;
    readonly runstyle_sizePoints: (a: number) => number;
    readonly runstyle_subscript: (a: number) => number;
    readonly runstyle_superscript: (a: number) => number;
    readonly runstyle_underlineColor: (a: number) => [number, number];
    readonly runstyle_underlineColorMixed: (a: number) => number;
    readonly runstyle_underlineStyle: (a: number) => [number, number];
    readonly runstyle_underlineStyleMixed: (a: number) => number;
    readonly runstyle_verticalAlign: (a: number) => [number, number];
    readonly runstyle_verticalAlignMixed: (a: number) => number;
    readonly setPdfSavePlanner: (a: any) => void;
    readonly stylepreview_alignment: (a: number) => [number, number];
    readonly stylepreview_bold: (a: number) => number;
    readonly stylepreview_color: (a: number) => [number, number];
    readonly stylepreview_fontFamily: (a: number) => [number, number];
    readonly stylepreview_italic: (a: number) => number;
    readonly stylepreview_sizePoints: (a: number) => number;
    readonly stylepreview_spacing: (a: number) => number;
    readonly stylepreview_underline: (a: number) => number;
    readonly tableinfo_alignment: (a: number) => [number, number];
    readonly tableinfo_caption: (a: number) => [number, number];
    readonly tableinfo_cellMarginTwips: (a: number) => number;
    readonly tableinfo_cellSpacingTwips: (a: number) => number;
    readonly tableinfo_column: (a: number) => number;
    readonly tableinfo_columnWidthTwips: (a: number) => number;
    readonly tableinfo_columns: (a: number) => number;
    readonly tableinfo_description: (a: number) => [number, number];
    readonly tableinfo_fixedLayout: (a: number) => number;
    readonly tableinfo_found: (a: number) => number;
    readonly tableinfo_gridColumn: (a: number) => number;
    readonly tableinfo_headerRow: (a: number) => number;
    readonly tableinfo_mergeColumns: (a: number) => number;
    readonly tableinfo_mergeFirstColumn: (a: number) => number;
    readonly tableinfo_mergeFirstRow: (a: number) => number;
    readonly tableinfo_mergeRows: (a: number) => number;
    readonly tableinfo_merged: (a: number) => number;
    readonly tableinfo_regular: (a: number) => number;
    readonly tableinfo_resizableColumnBoundaries: (a: number) => [number, number];
    readonly tableinfo_row: (a: number) => number;
    readonly tableinfo_rowHeightRule: (a: number) => [number, number];
    readonly tableinfo_rowHeightTwips: (a: number) => number;
    readonly tableinfo_rows: (a: number) => number;
    readonly tableinfo_table: (a: number) => [number, number];
    readonly tableinfo_tableIndentTwips: (a: number) => number;
    readonly tableinfo_tableWidthTwips: (a: number) => number;
    readonly textmatch_endNode: (a: number) => [number, number];
    readonly textmatch_endOffset: (a: number) => number;
    readonly textmatch_found: (a: number) => number;
    readonly textmatch_startNode: (a: number) => [number, number];
    readonly textmatch_startOffset: (a: number) => number;
    readonly wasmdocument_accessibilityContrastFindings: (a: number) => [number, number];
    readonly wasmdocument_accessibilityTree: (a: number) => [number, number];
    readonly wasmdocument_accessibilityTreeWindow: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_activeAuthor: (a: number) => [number, number];
    readonly wasmdocument_addComment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => [number, number, number];
    readonly wasmdocument_addCommentMentioning: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number) => [number, number, number];
    readonly wasmdocument_addParagraphsToContents: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_addTextToShape: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_adjacentNote: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly wasmdocument_adjustIndent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_adjustListLevel: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_adoptParticipantCapabilities: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_adoptParticipantIdentity: (a: number, b: bigint) => [number, number];
    readonly wasmdocument_aiAccept: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_aiDiscard: (a: number, b: number) => number;
    readonly wasmdocument_aiPreview: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly wasmdocument_aiPreviewFrom: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number];
    readonly wasmdocument_aiRead: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_aiTurnAccept: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_aiTurnAnchor: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_aiTurnBegin: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_aiTurnComment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_aiTurnDeleteRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_aiTurnEnd: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_aiTurnInsertTable: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_aiTurnParagraphAfter: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_aiTurnRemoveTable: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_aiTurnReplace: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_aiTurnRevert: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_aiTurnSetAnchor: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_aiTurnState: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_aiTurnTableCells: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_aiTurnWrite: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_alignObjects: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_alignmentAt: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_applyDiffAsRevisions: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_applyRoomAccess: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_applyTableBorders: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_applyTableProperties: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_applyTableStyle: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_autoCorrect: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_autoFormatHyperlink: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_autoFormatList: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_availableExportFormats: (a: number) => [number, number];
    readonly wasmdocument_bandAt: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_blockIndexOf: (a: number, b: number, c: number) => number;
    readonly wasmdocument_blockNodeOf: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_bookmarkEntries: (a: number) => [number, number];
    readonly wasmdocument_bookmarkPosition: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_calculateTableFormula: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_canAlignObjects: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_canContinueList: (a: number, b: number, c: number) => number;
    readonly wasmdocument_canGroupObjects: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_canRedo: (a: number) => number;
    readonly wasmdocument_canUndo: (a: number) => number;
    readonly wasmdocument_captionEntries: (a: number) => [number, number];
    readonly wasmdocument_captionLabels: (a: number) => [number, number];
    readonly wasmdocument_caretFormat: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_caretRect: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_caretRunStyle: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_caretTextUnpainted: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_cellBorderEdges: (a: number, b: number, c: number) => number;
    readonly wasmdocument_cellBorderStyle: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_cellRect: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_cellShadingAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_cellTextDirectionAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_cellTextRange: (a: number, b: number, c: number) => number;
    readonly wasmdocument_cellVerticalAlignAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_changeShape: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_chartData: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_checkProtectionPassword: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_checkboxStateAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_checklistMarkers: (a: number) => [number, number];
    readonly wasmdocument_clearFormatting: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_clearParagraphFormatting: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_clearTabStops: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_collabCheckpoint: (a: number) => [number, number, number, number];
    readonly wasmdocument_collabJoinFrame: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number, number];
    readonly wasmdocument_collabLeaveFrame: (a: number) => [number, number];
    readonly wasmdocument_collabMapSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly wasmdocument_collabNextChunk: (a: number) => [number, number];
    readonly wasmdocument_collabPrepare: (a: number, b: number) => [number, number];
    readonly wasmdocument_collabReceiveFrame: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_collabRecover: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly wasmdocument_collabRecoveryCount: (a: number) => number;
    readonly wasmdocument_collabRecoveryDocument: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_collabSetAccessFrame: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly wasmdocument_collabSnapshot: (a: number) => [number, number, number, number];
    readonly wasmdocument_collabState: (a: number) => [number, number];
    readonly wasmdocument_commentThread: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_contentControlAt: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_contentControls: (a: number) => [number, number];
    readonly wasmdocument_contentDigest: (a: number) => [number, number];
    readonly wasmdocument_contentsLevelAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_continueList: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_convertNotes: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_convertTableToText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_convertTextToTable: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number) => [number, number, number];
    readonly wasmdocument_copyBlockOutline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_copyRichRuns: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_copyStructured: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_copyText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_createBookmark: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_createRunningContent: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_createStyleFromSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_decideAllRevisions: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_decideMovePair: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_decideRevision: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_decideRevisionGroup: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_decorationRects: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_decorationRectsOnPages: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_defaultTabStop: (a: number) => number;
    readonly wasmdocument_deleteBackward: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_deleteBookmark: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteColumn: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteComment: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteForward: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_deleteGroupMember: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteObject: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteRange: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_deleteReply: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteRow: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_deleteStyle: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteTable: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_deleteTableCells: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_deleteWordBackward: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_deleteWordForward: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_distributeTableColumns: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_distributeTableRows: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_documentMetadata: (a: number) => [number, number];
    readonly wasmdocument_documentOutline: (a: number) => [number, number];
    readonly wasmdocument_documentProperties: (a: number) => [number, number];
    readonly wasmdocument_documentProtection: (a: number) => [number, number];
    readonly wasmdocument_documentStats: (a: number) => number;
    readonly wasmdocument_drawTable: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_drawTableLine: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_dropCap: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_editImageText: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_editingUnavailableReason: (a: number) => [number, number];
    readonly wasmdocument_estimatedPageCount: (a: number) => number;
    readonly wasmdocument_exportAs: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_exportDocx: (a: number) => [number, number, number, number];
    readonly wasmdocument_extendMeasures: (a: number, b: number) => number;
    readonly wasmdocument_fieldRangeEntries: (a: number) => [number, number];
    readonly wasmdocument_fieldRangeSpans: (a: number) => [number, number];
    readonly wasmdocument_fillContentControl: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_fillPictureContentControl: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_findText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
    readonly wasmdocument_firstParagraphIn: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_firstPosition: (a: number) => number;
    readonly wasmdocument_foldAll: (a: number) => [number, number, number, number];
    readonly wasmdocument_foldState: (a: number) => [number, number];
    readonly wasmdocument_foldToLevel: (a: number, b: number) => [number, number, number, number];
    readonly wasmdocument_formCheckboxAt: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_formCheckboxChecked: (a: number, b: number, c: number) => number;
    readonly wasmdocument_formRoles: (a: number) => [number, number];
    readonly wasmdocument_formatAt: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly wasmdocument_formatSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_formatText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_formattingMarks: (a: number) => [number, number];
    readonly wasmdocument_groupObjects: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_hitTest: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_hyperlinkTouches: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly wasmdocument_identitySpace: (a: number) => [number, number];
    readonly wasmdocument_imageTextState: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_importReportJson: (a: number) => [number, number];
    readonly wasmdocument_inTable: (a: number, b: number, c: number) => number;
    readonly wasmdocument_insertBlankPage: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertBreak: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_insertCaption: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => [number, number, number];
    readonly wasmdocument_insertChart: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_insertColumn: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertContentControl: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_insertCrossReference: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_insertDocumentFile: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_insertEndnote: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertField: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_insertFootnote: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertImage: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_insertLineBreak: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertPictureContentControl: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_insertPlainText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_insertPlainTextAs: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_insertRow: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertRunningPageNumber: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number) => [number, number, number];
    readonly wasmdocument_insertSectionBreak: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_insertShape: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_insertStyledText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number) => [number, number, number];
    readonly wasmdocument_insertStyledTextWithUnderline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number) => [number, number, number];
    readonly wasmdocument_insertTab: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_insertTable: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_insertTableCells: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_insertTableOfContents: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_insertTableOfContentsWith: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_insertText: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_insertTextBox: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_languageAt: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_languageSpans: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_lastPosition: (a: number) => number;
    readonly wasmdocument_layoutView: (a: number) => [number, number];
    readonly wasmdocument_lineNumbering: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_lineSpacingAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_linkAt: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_listBookmarks: (a: number) => [number, number];
    readonly wasmdocument_listComments: (a: number) => [number, number];
    readonly wasmdocument_listFormatAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_listLevelAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_listRevisions: (a: number) => [number, number];
    readonly wasmdocument_listSettings: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_listStyleAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_listStyles: (a: number) => [number, number];
    readonly wasmdocument_listTableStyles: (a: number) => [number, number];
    readonly wasmdocument_mergeTableCellRange: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_mergeTableSelection: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_mirroredMargins: (a: number) => number;
    readonly wasmdocument_missingCoverage: (a: number) => [number, number];
    readonly wasmdocument_moveCaret: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_moveGroupChildBy: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_moveInlineObject: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_moveTabStop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_moveTableCell: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_moveTableColumn: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_moveTableColumnBoundary: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_moveTableRow: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_nodeAtStoryPath: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_noteReferences: (a: number) => [number, number];
    readonly wasmdocument_noteSettings: (a: number, b: number, c: number, d: number, e: number) => [number, number, number, number];
    readonly wasmdocument_objectAt: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_objectCrop: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectDescendantAt: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly wasmdocument_objectDescendants: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectDescr: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectExtent: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectFrame: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectHandles: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectOrder: (a: number) => [number, number];
    readonly wasmdocument_objectPosition: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectRect: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectTransform: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_objectWrap: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_pageBorders: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_pageColor: (a: number) => [number, number];
    readonly wasmdocument_pageCount: (a: number) => number;
    readonly wasmdocument_pageCountIsExact: (a: number) => number;
    readonly wasmdocument_pageRulerGeometry: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_pageSetup: (a: number) => [number, number];
    readonly wasmdocument_pageSetupSections: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_pageSize: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_paragraphAdvanced: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_paragraphBorderEdges: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphBorders: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_paragraphFlags: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphIndent: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphLength: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphShadingAt: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphSpacing: (a: number, b: number, c: number) => number;
    readonly wasmdocument_paragraphStyleAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_paragraphTabs: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_paragraphTabsWithLeaders: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_participantCapabilities: (a: number) => [number, number];
    readonly wasmdocument_pasteExternalStructured: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_pasteRichRuns: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_pasteStructured: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_pdfLayout: (a: number) => [number, number];
    readonly wasmdocument_pdfOcrSummaryJson: (a: number) => [number, number];
    readonly wasmdocument_pdfOrigin: (a: number) => number;
    readonly wasmdocument_pdfOriginal: (a: number) => [number, number];
    readonly wasmdocument_pictureBytes: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_pictureMediaType: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_pictureNaturalSize: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_proofWindow: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_protectDocument: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_protectionPassword: (a: number) => [number, number];
    readonly wasmdocument_rasterizeClipboard: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_redo: (a: number) => [number, number, number];
    readonly wasmdocument_redoLabel: (a: number) => [number, number];
    readonly wasmdocument_referenceTargets: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_reflowTableOverflows: (a: number, b: number) => [number, number];
    readonly wasmdocument_registerFallbackFont: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmdocument_registerFont: (a: number, b: number, c: number) => void;
    readonly wasmdocument_registerFonts: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_removeContentControl: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_removeHyperlink: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_removeRunningContent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_removeTabStop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_removeTableOfContents: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_renameBookmark: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_renderPage: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_renderReflowTableStrip: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_replacePicture: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_replaceRanges: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_replaceRangesEach: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_replaceSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_replyMentioning: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly wasmdocument_replyToComment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_resizeObject: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_resolveClick: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_restartList: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_restoreImageText: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_restoreStyleDefault: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_reviewSummary: (a: number) => [number, number];
    readonly wasmdocument_revisionThread: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_runningBands: (a: number, b: number) => [number, number];
    readonly wasmdocument_runningContentCaret: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_runningHitTest: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_runningLinkState: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmdocument_runningSnap: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
    readonly wasmdocument_runningVariants: (a: number, b: number) => [number, number];
    readonly wasmdocument_searchableText: (a: number) => [number, number];
    readonly wasmdocument_sectionLayout: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_selectionCharacterFormat: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly wasmdocument_selectionDocument: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_selectionEdge: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_selectionFormat: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmdocument_selectionParagraphAdvanced: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_selectionParagraphState: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmdocument_selectionRects: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_selectionRunStyle: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmdocument_setActiveAuthor: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmdocument_setAlignment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setAuthorPersistence: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_setCellBorder: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_setCellBorderRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly wasmdocument_setCellShading: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_setCellShadingRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setCellTextDirection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_setCellVerticalAlign: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setCellVerticalAlignRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_setCharacterFormat: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setChartData: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setCommentResolved: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setContentControlProperties: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setDefaultTabStop: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setDocumentProperties: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setDocumentProtection: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setDropCap: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_setEditContext: (a: number, b: number, c: number, d: number) => void;
    readonly wasmdocument_setEvenOddVariant: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_setFirstLineIndent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setFirstPageVariant: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setFold: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly wasmdocument_setFoldSet: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_setFont: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setFontSize: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setFormFillRole: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_setFormRoles: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_setFormattingMarks: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_setHighlight: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setHyperlink: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setImageCrop: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setKeepLinesTogether: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setKeepWithNext: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setLayoutView: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly wasmdocument_setLeftIndent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setLineNumbering: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setLineSpacing: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setLineSpacingExact: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setListFormat: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setListNumberingValue: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setListPictureBullet: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setListSettings: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setMirroredMargins: (a: number, b: number) => [number, number, number];
    readonly wasmdocument_setMultilevelList: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setNoteSettings: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setObjectAnchorKind: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_setObjectAnchorPosition: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectDescr: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectExtent: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectFlip: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectPosition: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectRotation: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectWrap: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setObjectZOrder: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setPageBorders: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setPageBreakBefore: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setPageColor: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setPageSetup: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setParagraphBorder: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly wasmdocument_setParagraphBorderAdvanced: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number) => [number, number, number];
    readonly wasmdocument_setParagraphContextualSpacing: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setParagraphDirection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setParagraphOutlineLevel: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setParagraphPagination: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_setParagraphShading: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_setParagraphStyle: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setParagraphTracking: (a: number, b: number, c: number, d: number) => void;
    readonly wasmdocument_setParagraphWidowControl: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setReflowTableScroll: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly wasmdocument_setRightIndent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setRunningLinked: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setSectionLayout: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_setShapeEditPoints: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setShapeFill: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setShapeGradient: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setShapeOutline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_setShapeOutlineStyle: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setShapeShadow: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setShowChanges: (a: number, b: number) => [number, number];
    readonly wasmdocument_setSpaceAfter: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setSpaceBefore: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setStyleNext: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setSuppressLineNumbers: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setTabStop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setTabStopWithLeader: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_setTableAlignment: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setTableBorder: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_setTableCellMargins: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableCellSpacing: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableColumnWidth: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableColumnWidthAt: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setTableFixedLayout: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableFloatPosition: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setTableHeaderRow: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableIndent: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTableLookOption: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_setTableRowHeight: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_setTableWidth: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_setTextBoxBodyProperties: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setTextColor: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_setTextDirection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_setTrackRevisions: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_setUnderlineColor: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setUnderlineStyle: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setVertAlign: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_setWatermark: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_shapeEditPoints: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_shapeFormat: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_shapeShadow: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_showAsOriginal: (a: number) => [number, number, number];
    readonly wasmdocument_showComparison: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly wasmdocument_showingChanges: (a: number) => number;
    readonly wasmdocument_sortTable: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmdocument_sourceFormat: (a: number) => [number, number];
    readonly wasmdocument_splitMergedCell: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_splitParagraph: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmdocument_splitTable: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_staleCaptionNumbers: (a: number) => [number, number];
    readonly wasmdocument_storyEdge: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_storyKind: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_styleNext: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_stylePreview: (a: number, b: number, c: number) => number;
    readonly wasmdocument_suggestCharacterFormat: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_suggestDelete: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_suggestDeleteParagraphMark: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmdocument_suggestDeleteRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_suggestFormat: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number) => [number, number, number];
    readonly wasmdocument_suggestInsert: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number];
    readonly wasmdocument_suggestReplace: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number) => [number, number, number];
    readonly wasmdocument_suggestReplaceRange: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly wasmdocument_suggestSplit: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmdocument_suggestStyledInsert: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number, x: number) => [number, number, number];
    readonly wasmdocument_suggestTextToTable: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number) => [number, number, number];
    readonly wasmdocument_suggestUnderline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly wasmdocument_tableBorderState: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly wasmdocument_tableCellRange: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly wasmdocument_tableCellRangeAnchorNodes: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_tableCellRangeRects: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_tableChromeOnPage: (a: number, b: number) => [number, number];
    readonly wasmdocument_tableColumnResizeHandles: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_tableColumnWidthAt: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_tableFloatPosition: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_tableInfo: (a: number, b: number, c: number) => number;
    readonly wasmdocument_tableLookOptions: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_tableOfContentsSettings: (a: number, b: number, c: number) => [number, number, number, number];
    readonly wasmdocument_tableSelectionAnchorNodes: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_tableSelectionRects: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly wasmdocument_tableStyleAt: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_textBoxBodyProperties: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_textBoxCaret: (a: number, b: number, c: number) => number;
    readonly wasmdocument_textBoxHitTest: (a: number, b: number, c: number, d: number) => number;
    readonly wasmdocument_textDirectionState: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
    readonly wasmdocument_textToTableColumns: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
    readonly wasmdocument_toggleChecklistItem: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_toggleFormCheckbox: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_toggleList: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_trackRevisions: (a: number) => number;
    readonly wasmdocument_typeCharacterText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number, x: number, y: number, z: number, a1: number, b1: number, c1: number) => [number, number, number];
    readonly wasmdocument_typeStyledText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number) => [number, number, number];
    readonly wasmdocument_typeStyledTextWithUnderline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number, r: number, s: number, t: number, u: number, v: number, w: number, x: number) => [number, number, number];
    readonly wasmdocument_typeText: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmdocument_undo: (a: number) => [number, number, number];
    readonly wasmdocument_undoLabel: (a: number) => [number, number];
    readonly wasmdocument_unfoldAll: (a: number) => [number, number, number, number];
    readonly wasmdocument_ungroupObject: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmdocument_updateCaptionNumbers: (a: number) => [number, number, number];
    readonly wasmdocument_updateComment: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_updateStyleFromSelection: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmdocument_updateTableOfContents: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmdocument_watermark: (a: number, b: number, c: number) => [number, number];
    readonly wasmdocument_wordAt: (a: number, b: number, c: number, d: number) => [number, number];
    readonly wasmexportartifact_bytes: (a: number) => [number, number];
    readonly wasmexportartifact_format: (a: number) => [number, number];
    readonly wasmexportartifact_mimeType: (a: number) => [number, number];
    readonly wasmexportartifact_reportJson: (a: number) => [number, number];
    readonly wasmexportartifact_suggestedExtension: (a: number) => [number, number];
    readonly wasmexportartifact_version: (a: number) => [number, number];
    readonly wasmroster_caretFrame: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number, number];
    readonly wasmroster_caretFrameWithAgent: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => [number, number, number, number];
    readonly wasmroster_clear: (a: number) => void;
    readonly wasmroster_forget: (a: number, b: bigint) => number;
    readonly wasmroster_isEmpty: (a: number) => number;
    readonly wasmroster_me: (a: number) => [number, number];
    readonly wasmroster_participantCount: (a: number) => number;
    readonly wasmroster_participants: (a: number) => [number, number];
    readonly wasmroster_payloadOf: (a: number, b: bigint) => [number, number];
    readonly wasmroster_presenceUpdate: (a: number, b: bigint, c: bigint, d: number, e: number) => [number, number, number, number];
    readonly wasmroster_receiveFrame: (a: number, b: number, c: number) => [number, number];
    readonly wasmroster_remoteSelections: (a: number, b: number) => [number, number];
    readonly wasmversiondiff_blockTextAt: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmversiondiff_blocksProjected: (a: number) => number;
    readonly wasmversiondiff_blocksTotal: (a: number) => number;
    readonly wasmversiondiff_cancel: (a: number) => void;
    readonly wasmversiondiff_result: (a: number) => [number, number];
    readonly wasmversiondiff_step: (a: number, b: number) => [number, number, number, number];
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
