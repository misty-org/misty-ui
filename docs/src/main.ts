// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Misty Docs WASM viewer — P1G-001 harness.
//
// Loads `misty-docs-wasm`, opens a local `.docx`, and paints pages on canvas: the
// browser-first surface the viewer→editor is built and fine-tuned on (docs 56/57);
// no server, deployable as static files (e.g. GitHub Pages).

// The measurement layer's five free functions. FREE, not methods on a document,
// because a unit preference belongs to the person and governs dialogs that open
// with nothing loaded — which is also why they are handed to
// `measurement_units.mjs` rather than reached for there (that module stays
// browser-free and engine-free, so its policy is answerable in node).
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { type DocsRoot, clearDocsRoot, setDocsRoot } from "./dom_root";
import { editRefusalMessage, mutationBlockedMessage, readRevision } from "./edit_errors";
import { renderAccessibilityMirror } from "./a11y_mirror";
import { createPagesPanel } from "./pages_panel";
import {
  reflectReviewSurface,
} from "./ribbon_surface";
import { createStyleAdvanced } from "./style_advanced";
import { createListAdvanced } from "./list_advanced";
import { previewPx } from "./style_picker";
import { styleDisplayName } from "./style_names";
import { applyPreviewInk, installStylePreview } from "./style_preview";
import { INSERT_REASON_KEYS, listNumberingStates, reflectEnablement } from "./control_reasons";
import { attachHostBridge } from "./host_bridge";
import { createHostSession } from "./host_session";
import {
  buildPageBand,
  pageBandPitch,
} from "./page_scroll";
import { keyboardPlatform } from "./keyboard";
import { chordTitle } from "./keymap";
import { modalIsOpen, registerModal } from "./modal";
import { objectBarPosition } from "./object_guides";
// Own lines (anti-conflict): the two direct-manipulation geometry gestures.
import { positionPayload, readGroupability, rotationPlan } from "./object_arrange";
import { t } from "./i18n";
import { authoredTitle } from "./localize";
import { localizeShortcutGlyphs, localizeShortcutText } from "./shortcut_labels";
import { installPopoverManager, onButton, registerPopover } from "./popover_manager";
import { reflectOpenPopovers } from "./popover_manager";
import { createViewZoom, nextZoomStep } from "./view_zoom";
import { createPhoneChrome } from "./phone_chrome";
import { DEFAULT_SETTINGS, installSettingsDefaults } from "./settings_defaults";
import { editingModeFor, hostCapabilities, hostChrome, hostConfig } from "./capabilities";
// Own line (anti-conflict): the chart's tab, panel, data dialog and commands.
import { createCollaborationShell } from "./collab_shell";
import { createReviewTracking } from "./review_tracking";
import { sessionAccess } from "./session_access"; // the ROOM's grant, a different authority from the container's
// One line, deliberately: main.js is on a line ratchet (`module_seams`).
import { sameModelPosition } from "./caret_navigation";
import { createCommentEditState, createCommentQuotes } from "./review_comment_card";
import {
  TWIPS_PER_INCH,
  round2,
  twipsToDialogInches,
} from "./units";
import {
  isObjectSelectionStatus,
  statusClassName,
} from "./status_policy";
import {
  renderExportPane,
  renderFilePageInfo,
} from "./command_menu";
import {
  showSettingsPane,
} from "./file_pane";
import { createBackgroundMeasure } from "./background_measure";
import { createTableRange } from "./table_range";
import { createRuler } from "./ruler";
import { createFontAdvanced } from "./font_advanced";
import { createParagraphAdvanced } from "./paragraph_advanced";
import { createTabStopsDialog } from "./tab_stops_dialog";
import { stampRibbonFaces } from "./ribbon_faces";
import { tableBandStates, tableContextLabel } from "./table_band";
import { createRegionCycle } from "./region_focus";
import { loadPrefObject, savePrefObject } from "./prefs";
import { applyRegions } from "./chrome_regions";
import { createFind } from "./editor_find";
import { createDrafts } from "./editor_drafts";
import { createVersions } from "./editor_versions";
import { createReviewDisplay } from "./review_display";
import { createNoteCommands } from "./note_commands";
import { createSettings } from "./editor_settings";
import { createPalette } from "./editor_palette";
import { createDialogs } from "./editor_dialogs";
import { createLinkDialog } from "./editor_link_dialog";
import { createPaletteUi } from "./editor_palette_ui";
import { createFileOpen } from "./editor_file_open";
import { createDirtyTracking } from "./editor_dirty";
import { createEditPipeline } from "./editor_edit_pipeline";
import { createCaretNav } from "./editor_caret_nav";
import { createReviewDecisions } from "./editor_review_decisions";
import { createSelectionToolbar } from "./editor_selection_toolbar";
import { createSave } from "./editor_save";
import { createSelectionCommands } from "./editor_selection_commands";
import { createClipboard } from "./editor_clipboard";
import { createObjectInsert } from "./object_insert";
import { createZoom } from "./editor_zoom";
import { createTextInput } from "./editor_text_input";
import { createKeyboard } from "./editor_keyboard";
import { createFilePick } from "./editor_file_pick";
import { createContextMenu } from "./editor_context_menu";
import { createMenuRender } from "./editor_menu_render";
import { createFormatting } from "./editor_formatting";
import { createFormatPainter } from "./editor_format_painter";
import { createOutline } from "./editor_outline";
import { createProofing } from "./editor_proofing";
import { createHeaderFooter } from "./editor_header_footer";
import { createPaint } from "./editor_paint";
import type { ObjectCropSession, ObjectSelection } from "./editor_objects";
import type { ObjectMoveDrag } from "./editor_object_moves";
import type { PointerGesture, PointerLink } from "./editor_pointer";
import type { VersionsPreviewHome } from "./editor_versions";
import type { ReviewAnchorIndexEntry, ReviewCardEntry, ReviewLayoutEntry, ReviewMarginData } from "./editor_review_margin";
import type { PaintPageWrap } from "./editor_paint";
import { createObjectMoves } from "./editor_object_moves";
import { createOverlayPaint } from "./editor_overlay_paint";
import { createPointer } from "./editor_pointer";
import { createSelection } from "./editor_selection";
import { createObjects } from "./editor_objects";
import { createFontColor } from "./editor_font_color";
import { createShapeChrome } from "./editor_shape_chrome";
import { createFontMenu } from "./editor_font_menu";
import { createShapeGallery } from "./editor_shape_gallery";
import { createParagraphInspector } from "./editor_paragraph_inspector";
import { createTableFormat } from "./editor_table_format";
import { createDocTools } from "./editor_doc_tools";
import { createForms } from "./editor_forms";
import { createViewTextExtras } from "./editor_view_text";
import { createTableProps } from "./editor_table_props";
import { createFilePage } from "./editor_file_page";
import { createRibbon } from "./editor_ribbon";
import { createReviewMargin } from "./editor_review_margin";
import { createFonts } from "./editor_fonts";
import { createCommandSurfaces } from "./editor_command_surfaces";
import { createScroll } from "./editor_scroll";
import { createDocumentSettings } from "./editor_document_settings";
import { createChromeModes } from "./editor_chrome_modes";
import { followPropertiesTab, startDockManager } from "./dock_manager";
import { installKeyTips } from "./key_tips";
import type { createPdfCommands } from "./pdf_commands";
import type { createCompactToolbar } from "./compact_toolbar";
import type { offerableDrafts } from "./drafts";
import { clearDocsHost, setDocsHost, type DocsHost } from "./docs_host";
import { bootSlice, type DocsScope } from "./scope";
import { rootSlice, setRootAttribute, setRootClass, setRootData, setRootStyle } from "./root_state";
import { installFooterStatusLine, installFooterWiring } from "./footer_wiring";
import { installViewportWiring } from "./viewport_wiring";
import { installDocumentChromeOpenWiring, installDocumentChromeWiring } from "./document_chrome_wiring";
import { installHeaderModeMenuWiring, installHeaderModeWiring } from "./header_mode_wiring";
import { installPanelHomeWiring } from "./panel_home_wiring";
import { installSelToolbarWiring } from "./sel_toolbar_wiring";
import { installParagraphPropertiesWiring, paraPanelStylesSlice } from "./paragraph_properties_wiring";
import { installPanelTableWiring } from "./panel_table_wiring";
import { installTablePropertiesWiring } from "./table_properties_wiring";
import { installSplitCellDialogWiring } from "./split_cell_dialog_wiring";
import { installPanelInsertWiring } from "./panel_insert_wiring";
import { installPanelLayoutWiring } from "./panel_layout_wiring";
import { installPanelReferencesWiring } from "./panel_references_wiring";
import { installPanelReviewWiring } from "./panel_review_wiring";
import { installPanelViewWiring } from "./panel_view_wiring";
import { installPanelFileWiring } from "./panel_file_wiring";
import { installRibbonTabsWiring } from "./ribbon_tabs_wiring";
import { installWorkareaWiring } from "./workarea_wiring";
import { installOutlinePanelWiring } from "./outline_panel_wiring";
import { installPagesPanelWiring } from "./pages_panel_wiring";
import { installReviewSidebarWiring } from "./review_sidebar_wiring";
import { installReviewBannersWiring } from "./review_banners_wiring";
import { installLinkChipWiring } from "./link_chip_wiring";


export interface ModelPoint {
  node: string;
  offset: number;
}

export interface ModelSelection {
  anchor: ModelPoint;
  focus: ModelPoint;
}

export interface PageRecord {
  pageNumber: number;
  wrap: PaintPageWrap | null;
  overlay: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  wTwip: number;
  hTwip: number;
  visible: boolean;
}

export interface PendingFormat {
  bold?: boolean | null;
  italic?: boolean | null;
  underline?: boolean | null;
  strike?: boolean | null;
  sizeHalfPoints?: number | null;
  font?: string | null;
  color?: string | null;
  highlight?: string | null;
  underlineStyle?: string | null;
  underlineColor?: string | null;
  vertAlign?: string | null;
  [key: string]: unknown;
}

export interface ReviewCommentRef {
  id: string;
  anchor?: { node?: string; start?: unknown; end?: unknown } | null;
  [key: string]: unknown;
}

export interface ReviewComposerState {
  draft?: string;
  isDraft?: boolean;
  [key: string]: unknown;
}

export interface ReviewData {
  comments: ReviewMarginData[];
  revisions: ReviewMarginData[];
}

export interface FormatPainterState {
  fmt: NonNullable<Parameters<typeof createFormatPainter>[0]["formatPainter"]>["fmt"];
  sticky: boolean;
}

export interface FontState {
  provisionedFallbackKeys: Set<string>;
  inFlightFallbackKeys: Set<string>;
  retired: boolean;
}

export interface PageWindow {
  first: number;
  last: number;
}

type HostSession = ReturnType<typeof createHostSession>;
type CollabShell = ReturnType<typeof createCollaborationShell>;
type CollabTransport = Parameters<Parameters<typeof createCollaborationShell>[0]["setTransport"]>[0];
type FindApi = ReturnType<typeof createFind>;
type RibbonApi = ReturnType<typeof createRibbon>;
type ReviewMarginApi = ReturnType<typeof createReviewMargin>;
type FileOpenApi = ReturnType<typeof createFileOpen>;
type FontsApi = ReturnType<typeof createFonts>;
type PaintApi = ReturnType<typeof createPaint>;
type SelectionApi = ReturnType<typeof createSelection>;
type ProofingApi = ReturnType<typeof createProofing>;
type ObjectsApi = ReturnType<typeof createObjects>;
type HeaderFooterApi = ReturnType<typeof createHeaderFooter>;
type ObjectMovesApi = ReturnType<typeof createObjectMoves>;
type OverlayPaintApi = ReturnType<typeof createOverlayPaint>;
type PointerApi = ReturnType<typeof createPointer>;
type ContextMenuApi = ReturnType<typeof createContextMenu>;
type MenuRenderApi = ReturnType<typeof createMenuRender>;
type CommandSurfacesApi = ReturnType<typeof createCommandSurfaces>;
type FormsApi = ReturnType<typeof createForms>;
type ScrollApi = ReturnType<typeof createScroll>;
type DirtyApi = ReturnType<typeof createDirtyTracking>;
type EditPipelineApi = ReturnType<typeof createEditPipeline>;
type CaretNavApi = ReturnType<typeof createCaretNav>;
type FormattingApi = ReturnType<typeof createFormatting>;
type FormatPainterApi = ReturnType<typeof createFormatPainter>;
type FontColorApi = ReturnType<typeof createFontColor>;
type ShapeChromeApi = ReturnType<typeof createShapeChrome>;
type FontMenuApi = ReturnType<typeof createFontMenu>;
type ShapeGalleryApi = ReturnType<typeof createShapeGallery>;
type ParagraphInspectorApi = ReturnType<typeof createParagraphInspector>;
type TableFormatApi = ReturnType<typeof createTableFormat>;
type DocToolsApi = ReturnType<typeof createDocTools>;
type TablePropsApi = ReturnType<typeof createTableProps>;
type OutlineApi = ReturnType<typeof createOutline>;
type ReviewDecisionsApi = ReturnType<typeof createReviewDecisions>;
type PaletteApi = ReturnType<typeof createPalette>;
type FilePageApi = ReturnType<typeof createFilePage>;
type DialogsApi = ReturnType<typeof createDialogs>;
type LinkDialogApi = ReturnType<typeof createLinkDialog>;
type PaletteUiApi = ReturnType<typeof createPaletteUi>;
type SelectionToolbarApi = ReturnType<typeof createSelectionToolbar>;
type SaveApi = ReturnType<typeof createSave>;
type SelectionCommandsApi = ReturnType<typeof createSelectionCommands>;
type ClipboardApi = ReturnType<typeof createClipboard>;
type TextInputApi = ReturnType<typeof createTextInput>;
type FilePickApi = ReturnType<typeof createFilePick>;
type ZoomApi = ReturnType<typeof createZoom>;
type DraftsApi = ReturnType<typeof createDrafts>;
type VersionsApi = ReturnType<typeof createVersions>;
type SettingsApi = ReturnType<typeof createSettings>;
type DocumentSettingsApi = ReturnType<typeof createDocumentSettings>;

export interface BootOptions {
  root: DocsRoot;
  scope: DocsScope;
  host?: DocsHost;
}

function createEditor(options: BootOptions) {
  /** Settings' two homes, for `revealOnSettings`. The gear is deliberately NOT
   *  routed through this: it TOGGLES, which is a real difference. */
  const SETTINGS_SURFACE = { showPane: () => showSettingsPane(), openDialog: () => toggleSettings(true) };

  interface EditorContext {
    readonly scope: DocsScope;
    readonly AUTOSAVE_ALLOWED_HERE: typeof AUTOSAVE_ALLOWED_HERE;
    readonly BASE_DPI: number;
    readonly BREAK_IO: typeof BREAK_IO;
    readonly EDITOR_KEYBOARD_PLATFORM: typeof EDITOR_KEYBOARD_PLATFORM;
    readonly HOST_CAPS: typeof HOST_CAPS;
    readonly HOST_CHROME: typeof HOST_CHROME;
    readonly HOST_MODE: typeof HOST_MODE;
    readonly INSERT_SURFACE: typeof INSERT_SURFACE;
    readonly LAYOUT_SURFACE: typeof LAYOUT_SURFACE;
    readonly NO_TABLE_STYLE: typeof NO_TABLE_STYLE;
    readonly OBJECT_CAPABILITY_KEYS: typeof OBJECT_CAPABILITY_KEYS;
    readonly REFERENCE_SURFACE: typeof REFERENCE_SURFACE;
    readonly REVIEW_SURFACE: typeof REVIEW_SURFACE;
    readonly REVIEW_TEXTLESS_KINDS: typeof REVIEW_TEXTLESS_KINDS;
    readonly REVIEW_WINDOW_OVERSCAN: number;
    readonly SESSION: typeof SESSION;
    readonly SETTINGS_SURFACE: typeof SETTINGS_SURFACE;
    readonly SHAPE_MENU_COLORS: typeof SHAPE_MENU_COLORS;
    readonly TWIPS_PER_POINT: typeof TWIPS_PER_POINT;
    readonly TYPING_PAUSE_MS: number;
    readonly UNDERLINE_STYLE_LABELS: typeof UNDERLINE_STYLE_LABELS;
    readonly ZOOM_MAX: number;
    readonly ZOOM_MIN: number;
    readonly accessChrome: typeof accessChrome;
    activatingRestore: typeof activatingRestore;
    activeLink: typeof activeLink;
    activeReviewCommentId: typeof activeReviewCommentId;
    activeReviewItemId: typeof activeReviewItemId;
    readonly addWordToDictionary: typeof addWordToDictionary;
    readonly adjustIndentCommand: typeof adjustIndentCommand;
    readonly adoptDraftDocument: typeof adoptDraftDocument;
    readonly alignBtns: typeof homeUi.alignBtns;
    readonly anchorAt: typeof anchorAt;
    readonly announceReview: typeof viewportUi.announceReview;
    readonly applyActiveAuthorToDocument: typeof applyActiveAuthorToDocument;
    readonly applyChangeCase: typeof applyChangeCase;
    readonly applyEditResult: typeof applyEditResult;
    readonly applyFontFamily: typeof applyFontFamily;
    readonly applyFontSize: typeof applyFontSize;
    readonly applyHighlight: typeof applyHighlight;
    readonly applyListFormatCommand: typeof applyListFormatCommand;
    readonly applyShapeFill: typeof applyShapeFill;
    readonly applyShapeOutline: typeof applyShapeOutline;
    readonly applyTextColor: typeof applyTextColor;
    readonly applyUnderlineStyle: typeof applyUnderlineStyle;
    readonly armBackgroundMeasure: typeof armBackgroundMeasure;
    readonly armFormatPainter: typeof armFormatPainter;
    readonly armOrApplyRun: typeof armOrApplyRun;
    readonly arrangeState: typeof arrangeState;
    readonly autoCorrect: typeof autoCorrect;
    readonly autoCorrectDialog: typeof autoCorrectDialog;
    readonly languageSelection: typeof languageSelection;
    readonly autosaveToggle: typeof autosaveToggle;
    backgroundMeasure: typeof backgroundMeasure;
    readonly bandEl: typeof bandEl;
    bandOffset: typeof bandOffset;
    readonly bandTopInScroller: typeof bandTopInScroller;
    readonly blockMutationInViewing: typeof blockMutationInViewing;
    readonly blockUntrackedInSuggesting: typeof blockUntrackedInSuggesting;
    readonly blockedFromPageSetup: typeof blockedFromPageSetup;
    readonly bookmarkManager: typeof bookmarkManager;
    readonly breakTypingSession: typeof breakTypingSession;
    readonly buildAccessibilityTree: typeof buildAccessibilityTree;
    readonly buildCommands: typeof buildCommands;
    readonly buildContextCommands: typeof buildContextCommands;
    readonly buildOutline: typeof buildOutline;
    readonly buildShortcutsReference: typeof buildShortcutsReference;
    readonly bulletGalleryMenu: typeof homeUi.bulletGalleryMenu;
    readonly bulletListBtn: typeof homeUi.bulletListBtn;
    readonly bulletListMenuBtn: typeof homeUi.bulletListMenuBtn;
    readonly cancelCrop: typeof cancelCrop;
    readonly cancelObjectMove: typeof cancelObjectMove;
    readonly caretIsImplicit: typeof caretIsImplicit;
    readonly caretTableColumn: typeof caretTableColumn;
    readonly changeCaseBtn: typeof homeUi.changeCaseBtn;
    readonly changeCaseMenu: typeof homeUi.changeCaseMenu;
    readonly chartSurface: typeof chartSurface;
    readonly checkListBtn: typeof homeUi.checkListBtn;
    readonly chromeShows: typeof chromeShows;
    readonly clearAllDrafts: typeof clearAllDrafts;
    readonly clearFindParagraphCache: typeof clearFindParagraphCache;
    readonly clearFormattingBtn: typeof homeUi.clearFormattingBtn;
    readonly clearObjectStatus: typeof clearObjectStatus;
    readonly clearOverlays: typeof clearOverlays;
    readonly clearSnapGuides: typeof clearSnapGuides;
    readonly clientPointEvent: typeof clientPointEvent;
    readonly climbOutOfGroup: typeof climbOutOfGroup;
    readonly closeAppMenu: typeof closeAppMenu;
    readonly closeFilePage: typeof filePageUi.closeFilePage;
    readonly closeFlankingPanel: typeof closeFlankingPanel;
    readonly closeReviewInlineCard: typeof closeReviewInlineCard;
    readonly closeReviewPopover: typeof closeReviewPopover;
    readonly cmdInput: typeof cmdInput;
    readonly cmdList: typeof cmdList;
    readonly cmdPalette: typeof cmdPalette;
    readonly collab: typeof collab;
    readonly collabFeatureCommands: typeof collabFeatureCommands;
    readonly commentEdit: typeof commentEdit;
    readonly commentQuotes: typeof commentQuotes;
    readonly commitComposedText: typeof commitComposedText;
    readonly commitCrop: typeof commitCrop;
    compactToolbarUi: typeof compactToolbarUi;
    readonly comparePanel: typeof comparePanel;
    readonly contentControls: typeof contentControls;
    readonly formRoles: typeof formRoles;
    readonly imageText: typeof imageText;
    readonly compatFindings: typeof chromeUi.compatFindings;
    composingText: typeof composingText;
    readonly computeFitZoom: typeof computeFitZoom;
    readonly confirmDiscardIfEdited: typeof confirmDiscardIfEdited;
    readonly confirmModal: typeof confirmModal;
    readonly containerCanEdit: typeof containerCanEdit;
    readonly contextAt: typeof contextAt;
    readonly continueListBtn: typeof homeUi.continueListBtn;
    readonly copySelection: typeof copySelection;
    readonly createStyleFromSelection: typeof createStyleFromSelection;
    readonly cropKeyIo: typeof cropKeyIo;
    readonly currentDpi: typeof currentDpi;
    currentFontFamily: typeof currentFontFamily;
    currentName: typeof currentName;
    readonly currentParagraphStyleName: typeof currentParagraphStyleName;
    readonly currentReviewTimestamp: typeof currentReviewTimestamp;
    currentRevision: typeof currentRevision;
    currentSourceFormat: typeof currentSourceFormat;
    readonly currentStoryKey: typeof currentStoryKey;
    currentUnderlineColor: typeof currentUnderlineColor;
    currentUnderlineMixed: typeof currentUnderlineMixed;
    currentUnderlineStyle: typeof currentUnderlineStyle;
    readonly cut: typeof cut;
    readonly cycleReviewMode: typeof cycleReviewMode;
    readonly decideAllReviewChanges: typeof decideAllReviewChanges;
    readonly decideContextRevision: typeof decideContextRevision;
    readonly decideReviewAndAdvance: typeof decideReviewAndAdvance;
    readonly decideReviewAtCaret: typeof decideReviewAtCaret;
    readonly deleteSelectedObject: typeof deleteSelectedObject;
    readonly descendIntoSelectedGroup: typeof descendIntoSelectedGroup;
    readonly descendSelectedGroup: typeof descendSelectedGroup;
    readonly disarmFormatPainter: typeof disarmFormatPainter;
    readonly discardOwnDraft: typeof discardOwnDraft;
    doc: typeof doc;
    readonly docTitleEl: typeof chromeUi.docTitleEl;
    readonly documentChrome: typeof chromeUi.documentChrome;
    documentEpoch: typeof documentEpoch;
    readonly documentHasObjects: typeof documentHasObjects;
    readonly documentHasTrackedChanges: typeof documentHasTrackedChanges;
    readonly documentIsDirty: typeof documentIsDirty;
    readonly documentProtection: typeof documentProtection;
    readonly documentVersion: typeof documentVersion;
    draftDocKey: typeof draftDocKey;
    draftOffers: typeof draftOffers;
    readonly draftsClearBtn: typeof draftsClearBtn;
    dragging: typeof dragging;
    readonly drawRunningBands: typeof drawRunningBands;
    readonly drawSelection: typeof drawSelection;
    readonly dropCapDialog: typeof dropCapDialog;
    readonly editRunningContent: typeof editRunningContent;
    readonly editSelectionLink: typeof editSelectionLink;
    readonly editorCommands: typeof editorCommands;
    readonly editorContextMenu: typeof editorContextMenu;
    readonly editorSurfaceHasFocus: typeof editorSurfaceHasFocus;
    readonly editorTextInputEl: typeof viewportUi.editorTextInputEl;
    readonly editorTextInputEvent: typeof editorTextInputEvent;
    readonly ensureGlyphCoverage: typeof ensureGlyphCoverage;
    readonly enterCropMode: typeof enterCropMode;
    readonly enterObjectEditMode: typeof enterObjectEditMode;
    readonly eventTargetsEditor: typeof eventTargetsEditor;
    readonly exitRunningEdit: typeof exitRunningEdit;
    readonly exportDocumentAs: typeof exportDocumentAs;
    readonly fileEl: typeof chromeFileUi.fileEl;
    readonly filePageBody: typeof filePageUi.filePageBody;
    readonly findSession: typeof findSession;
    readonly finishObjectMove: typeof finishObjectMove;
    readonly fmtButtons: typeof homeUi.fmtButtons;
    readonly focusEditorSurface: typeof focusEditorSurface;
    readonly focusReviewComment: typeof focusReviewComment;
    readonly focusReviewRevision: typeof focusReviewRevision;
    readonly foldView: typeof foldView;
    readonly followTocEntry: typeof followTocEntry;
    readonly fontAdvanced: typeof fontAdvanced;
    readonly fontCache: typeof fontCache;
    readonly fontFamilyBtn: typeof homeUi.fontFamilyBtn;
    readonly fontFamilyLabel: typeof homeUi.fontFamilyLabel;
    readonly fontInventory: typeof fontInventory;
    readonly fontMenu: typeof homeUi.fontMenu;
    readonly fontMenuEmpty: typeof homeUi.fontMenuEmpty;
    readonly fontMenuInput: typeof homeUi.fontMenuInput;
    readonly fontMenuList: typeof homeUi.fontMenuList;
    readonly fontSizeSel: typeof homeUi.fontSizeSel;
    fontState: typeof fontState;
    formatPainter: typeof formatPainter;
    readonly formatPainterBtn: typeof homeUi.formatPainterBtn;
    readonly formatToggleCache: typeof formatToggleCache;
    readonly formattingMarks: typeof formattingMarks;
    readonly grammarCheckToggle: typeof grammarCheckToggle;
    readonly growFontBtn: typeof homeUi.growFontBtn;
    readonly handOverDraftBeforeOpen: typeof handOverDraftBeforeOpen;
    readonly handleFile: typeof handleFile;
    readonly hasRange: typeof hasRange;
    readonly headerFooterSettings: typeof headerFooterSettings;
    readonly headerFooterSettingsBtn: typeof insertUi.headerFooterSettingsBtn;
    readonly hexToRgb: typeof hexToRgb;
    readonly hideImePreedit: typeof hideImePreedit;
    readonly hideLinkChip: typeof hideLinkChip;
    readonly hidePasteOptions: typeof hidePasteOptions;
    readonly hideRunningMarker: typeof hideRunningMarker;
    readonly highlightApplyBtn: typeof homeUi.highlightApplyBtn;
    readonly highlightBar: typeof homeUi.highlightBar;
    readonly highlightCaret: typeof homeUi.highlightCaret;
    readonly highlightMenu: typeof homeUi.highlightMenu;
    readonly highlightPopover: typeof highlightPopover;
    readonly hostSession: typeof hostSession;
    implicitCaretAt: typeof implicitCaretAt;
    readonly indentDecBtn: typeof homeUi.indentDecBtn;
    readonly indentIncBtn: typeof homeUi.indentIncBtn;
    readonly indentLeftInput: typeof paraPropsUi.indentLeftInput;
    readonly indentRightInput: typeof paraPropsUi.indentRightInput;
    readonly indentSpecialByInput: typeof paraPropsUi.indentSpecialByInput;
    readonly indentSpecialSel: typeof paraPropsUi.indentSpecialSel;
    readonly insertBookmarkBtn: typeof insertUi.insertBookmarkBtn;
    readonly insertChartBtn: typeof insertUi.insertChartBtn;
    readonly insertChartWithData: typeof insertChartWithData;
    readonly insertCommandEnabled: typeof insertCommandEnabled;
    readonly insertCommentBtn: typeof insertUi.insertCommentBtn;
    readonly insertDateBtn: typeof insertUi.insertDateBtn;
    readonly insertDropCapBtn: typeof insertUi.insertDropCapBtn;
    readonly insertEmojiBtn: typeof insertUi.insertEmojiBtn;
    readonly insertEvenOddVariantBtn: typeof insertUi.insertEvenOddVariantBtn;
    readonly insertFieldAtCaret: typeof insertFieldAtCaret;
    readonly insertFieldBtn: typeof insertUi.insertFieldBtn;
    readonly insertFirstPageVariantBtn: typeof insertUi.insertFirstPageVariantBtn;
    readonly insertFooterBtn: typeof insertUi.insertFooterBtn;
    readonly insertHeaderBtn: typeof insertUi.insertHeaderBtn;
    readonly insertImageFromBlob: typeof insertImageFromBlob;
    readonly insertImageFromFile: typeof insertImageFromFile;
    readonly insertLineBreakAtSelection: typeof insertLineBreakAtSelection;
    readonly insertLinkBtn: typeof insertUi.insertLinkBtn;
    readonly insertNote: typeof insertNote;
    readonly insertPageNumberBtn: typeof insertUi.insertPageNumberBtn;
    readonly insertPictureBtn: typeof insertUi.insertPictureBtn;
    readonly insertShapeBtn: typeof insertUi.insertShapeBtn;
    readonly insertShapeObject: typeof insertShapeObject;
    readonly insertSymbolBtn: typeof insertUi.insertSymbolBtn;
    readonly insertTableBtn: typeof insertUi.insertTableBtn;
    readonly insertTableMenu: typeof insertUi.insertTableMenu;
    readonly insertTextBoxBtn: typeof insertUi.insertTextBoxBtn;
    readonly insertTextBoxObject: typeof insertTextBoxObject;
    readonly insideGroupSelection: typeof insideGroupSelection;
    readonly isInteractiveChromeTarget: typeof isInteractiveChromeTarget;
    readonly keyboardObjectMove: typeof keyboardObjectMove;
    readonly labelledObjectMenuButton: typeof labelledObjectMenuButton;
    lastHighlight: typeof lastHighlight;
    lastTextColor: typeof lastTextColor;
    lastTypingAt: typeof lastTypingAt;
    readonly layoutBringForwardBtn: typeof layoutUi.layoutBringForwardBtn;
    readonly layoutColumnsBtn: typeof layoutUi.layoutColumnsBtn;
    readonly layoutGroupBtn: typeof layoutUi.layoutGroupBtn;
    readonly layoutIndentDecBtn: typeof layoutUi.layoutIndentDecBtn;
    readonly layoutIndentFieldsBtn: typeof layoutUi.layoutIndentFieldsBtn;
    readonly layoutIndentIncBtn: typeof layoutUi.layoutIndentIncBtn;
    readonly layoutMarginsBtn: typeof layoutUi.layoutMarginsBtn;
    readonly layoutOrientationBtn: typeof layoutUi.layoutOrientationBtn;
    readonly layoutPositionBtn: typeof layoutUi.layoutPositionBtn;
    readonly layoutRotateBtn: typeof layoutUi.layoutRotateBtn;
    readonly layoutSendBackwardBtn: typeof layoutUi.layoutSendBackwardBtn;
    readonly layoutSizeBtn: typeof layoutUi.layoutSizeBtn;
    readonly layoutSpacingFieldsBtn: typeof layoutUi.layoutSpacingFieldsBtn;
    readonly layoutUngroupBtn: typeof layoutUi.layoutUngroupBtn;
    readonly layoutWrapBtn: typeof layoutUi.layoutWrapBtn;
    readonly leaveSharedDocument: typeof leaveSharedDocument;
    readonly lineNumbersBtn: typeof layoutUi.lineNumbersBtn;
    readonly linkAt: typeof linkAt;
    readonly linkChip: typeof linkChipUi.linkChip;
    readonly linkChipAction: typeof linkChipUi.linkChipAction;
    readonly linkChipEdit: typeof linkChipUi.linkChipEdit;
    readonly linkChipKind: typeof linkChipUi.linkChipKind;
    readonly linkChipRemove: typeof linkChipUi.linkChipRemove;
    readonly linkChipTarget: typeof linkChipUi.linkChipTarget;
    readonly listAdvanced: typeof listAdvanced;
    readonly markDocumentSaved: typeof markDocumentSaved;
    readonly materializedPages: typeof materializedPages;
    readonly measurement: typeof measurement;
    readonly mergeCellsBtn: typeof tablePanelUi.mergeCellsBtn;
    readonly navByViewport: typeof navByViewport;
    readonly navCaret: typeof navCaret;
    readonly navToPosition: typeof navToPosition;
    readonly navigateReview: typeof navigateReview;
    readonly navigateToAnchor: typeof navigateToAnchor;
    readonly newBlankDocument: typeof newBlankDocument;
    readonly noteCommands: typeof noteCommands;
    readonly viewText: typeof viewText;
    readonly noteDocumentEdited: typeof noteDocumentEdited;
    readonly noteDraftDirty: typeof noteDraftDirty;
    readonly nudgeSelectedObject: typeof nudgeSelectedObject;
    readonly numberGalleryMenu: typeof homeUi.numberGalleryMenu;
    readonly numberedListBtn: typeof homeUi.numberedListBtn;
    readonly numberedListMenuBtn: typeof homeUi.numberedListMenuBtn;
    readonly objectArrange: typeof objectArrange;
    readonly objectArrangeBtn: typeof objectArrangeBtn;
    readonly objectCapabilities: typeof objectCapabilities;
    readonly objectContextAtEvent: typeof objectContextAtEvent;
    readonly objectContextMenuHost: typeof objectContextMenuHost;
    objectCropSession: typeof objectCropSession;
    readonly objectEditBlocked: typeof objectEditBlocked;
    readonly objectInsert: typeof objectInsert;
    readonly objectInspector: typeof objectInspector;
    objectMoveDrag: typeof objectMoveDrag;
    readonly objectPositionBtn: typeof objectPositionBtn;
    readonly objectPresence: typeof objectPresence;
    readonly objectReference: typeof objectReference;
    readonly objectResize: typeof objectResize;
    readonly objectRotate: typeof objectRotate;
    readonly objectRotateBtn: typeof objectRotateBtn;
    objectSelection: typeof objectSelection;
    readonly objectTextDrag: typeof objectTextDrag;
    readonly objectTextIo: typeof objectTextIo;
    readonly openAltTextDialog: typeof openAltTextDialog;
    readonly openBookmarkManager: typeof openBookmarkManager;
    readonly openBtn: typeof chromeFileUi.openBtn;
    readonly openBytes: typeof openBytes;
    readonly openCmd: typeof openCmd;
    readonly openEmojiPicker: typeof openEmojiPicker;
    readonly openFieldDialog: typeof openFieldDialog;
    readonly openFind: typeof openFind;
    readonly openLinkDialog: typeof openLinkDialog;
    readonly openReviewComposer: typeof openReviewComposer;
    readonly openShapeGallery: typeof openShapeGallery;
    readonly openSymbolPicker: typeof openSymbolPicker;
    readonly outlineBody: typeof outlineUi.outlineBody;
    readonly outlineClose: typeof outlineUi.outlineClose;
    readonly outlinePanel: typeof outlineUi.outlinePanel;
    readonly pageBandModel: typeof pageBandModel;
    readonly pageFromClientPoint: typeof pageFromClientPoint;
    readonly pageFromEvent: typeof pageFromEvent;
    readonly pageIndexOfWrap: typeof pageIndexOfWrap;
    readonly pageSetup: typeof pageSetup;
    readonly pageSetupBtn: typeof viewUi.pageSetupBtn;
    pageWindow: typeof pageWindow;
    readonly pages: typeof pages;
    pdfCommands: typeof pdfCommands;
    headerFooterBand: typeof headerFooterBand;
    readonly pagesEl: typeof viewportUi.pagesEl;
    readonly pagesPanel: typeof pagesPanelUi.pagesPanel;
    readonly pagesPanelView: typeof pagesPanelView;
    readonly paintChecklistMarkers: typeof paintChecklistMarkers;
    readonly paintFormatFromGesture: typeof paintFormatFromGesture;
    readonly paintObjectCrop: typeof paintObjectCrop;
    readonly paintOverlayLayer: typeof paintOverlayLayer;
    readonly paintPageCanvas: typeof paintPageCanvas;
    readonly paintPagesInView: typeof paintPagesInView;
    readonly paintReviewMarkers: typeof paintReviewMarkers;
    readonly paintSelection: typeof paintSelection;
    readonly paintSnapGuides: typeof paintSnapGuides;
    readonly paraBordersMixed: typeof paraPropsUi.paraBordersMixed;
    readonly paraControls: typeof homeUi.paraControls;
    readonly paraLineSpacing: typeof paraPropsUi.paraLineSpacing;
    readonly paraOptsBtn: typeof homeUi.paraOptsBtn;
    readonly paraPanelAlign: typeof paraPropsUi.paraPanelAlign;
    readonly paraPanelStyle: typeof paraPropsUi.paraPanelStyle;
    readonly paraShade: typeof paraPropsUi.paraShade;
    readonly paraShadeMixed: typeof paraPropsUi.paraShadeMixed;
    readonly paraShadeNone: typeof paraPropsUi.paraShadeNone;
    readonly paraSpaceAfter: typeof paraPropsUi.paraSpaceAfter;
    readonly paraSpaceBefore: typeof paraPropsUi.paraSpaceBefore;
    readonly paragraphAdvanced: typeof paragraphAdvanced;
    readonly paragraphPropertiesContext: typeof paraPropsUi.paragraphPropertiesContext;
    readonly paragraphPropertiesPanel: typeof paraPropsUi.paragraphPropertiesPanel;
    readonly paragraphRevisionRects: typeof paragraphRevisionRects;
    readonly paste: typeof paste;
    readonly pasteAsText: typeof pasteAsText;
    readonly pasteOptionsShowing: typeof pasteOptionsShowing;
    readonly pasteRichRunsJson: typeof pasteRichRunsJson;
    readonly pasteText: typeof pasteText;
    pendingFormat: typeof pendingFormat;
    readonly pgBreakBefore: typeof paraPropsUi.pgBreakBefore;
    readonly pgKeepLines: typeof paraPropsUi.pgKeepLines;
    readonly pgKeepNext: typeof paraPropsUi.pgKeepNext;
    readonly phoneChrome: typeof phoneChrome;
    readonly pictureReplace: typeof pictureReplace;
    readonly place: typeof place;
    readonly plainTableInfo: typeof plainTableInfo;
    readonly pointInsideObject: typeof pointInsideObject;
    readonly pointToTwip: typeof pointToTwip;
    pointerGesture: typeof pointerGesture;
    readonly pointerHover: typeof pointerHover;
    readonly populateStyles: typeof populateStyles;
    readonly populateTableStyles: typeof populateTableStyles;
    readonly positionEditorTextInput: typeof positionEditorTextInput;
    readonly positionSelToolbar: typeof positionSelToolbar;
    readonly proofing: typeof proofing;
    readonly propertiesUi: typeof propertiesUi;
    readonly provisionFonts: typeof provisionFonts;
    readonly queueDraftWork: typeof queueDraftWork;
    readonly railOutline: typeof workareaUi.railOutline;
    readonly railPages: typeof workareaUi.railPages;
    readonly railReview: typeof workareaUi.railReview;
    readOnlyReason: typeof readOnlyReason;
    readonly readReviewData: typeof readReviewData;
    readonly reanchorPageOverlays: typeof reanchorPageOverlays;
    readonly recentHighlights: typeof recentHighlights;
    readonly recentTextColors: typeof recentTextColors;
    readonly recordRecent: typeof recordRecent;
    readonly redlineOf: typeof redlineOf;
    readonly refBookmarkBtn: typeof referencesUi.refBookmarkBtn;
    readonly refCaptionBtn: typeof referencesUi.refCaptionBtn;
    readonly refCrossRefBtn: typeof referencesUi.refCrossRefBtn;
    readonly refEndnoteBtn: typeof referencesUi.refEndnoteBtn;
    readonly refFieldBtn: typeof referencesUi.refFieldBtn;
    readonly refFootnoteBtn: typeof referencesUi.refFootnoteBtn;
    readonly refGoToHeadingBtn: typeof referencesUi.refGoToHeadingBtn;
    readonly refTocBtn: typeof referencesUi.refTocBtn;
    readonly refUpdateCaptionsBtn: typeof referencesUi.refUpdateCaptionsBtn;
    readonly refUpdateFieldsBtn: typeof referencesUi.refUpdateFieldsBtn;
    readonly referenceCommands: typeof referenceCommands;
    readonly referenceObjectMenuRows: typeof referenceObjectMenuRows;
    readonly reflectChrome: typeof reflectChrome;
    readonly reflectFontFamily: typeof reflectFontFamily;
    readonly reflectHighlightSwatch: typeof reflectHighlightSwatch;
    readonly reflectListGallery: typeof reflectListGallery;
    readonly reflectReviewBanners: typeof bannersUi.reflectReviewBanners;
    readonly reflectShapeFormatState: typeof reflectShapeFormatState;
    readonly reflectShapeSwatches: typeof reflectShapeSwatches;
    readonly reflectShowingChangesState: typeof reflectShowingChangesState;
    readonly reflectTextColorSwatch: typeof reflectTextColorSwatch;
    readonly reflowView: typeof reflowView;
    readonly refreshDraftOffers: typeof refreshDraftOffers;
    readonly refusedObjectDrag: typeof refusedObjectDrag;
    readonly regionCycle: typeof regionCycle;
    readonly releasePageCanvas: typeof releasePageCanvas;
    readonly remotePresence: typeof remotePresence;
    readonly renderAll: typeof renderAll;
    readonly renderCommands: typeof renderCommands;
    readonly renderFilePage: typeof renderFilePage;
    readonly renderStylesGallery: typeof renderStylesGallery;
    readonly repaintPage: typeof repaintPage;
    readonly replaceMisspelling: typeof replaceMisspelling;
    readonly resetDirtyTracking: typeof resetDirtyTracking;
    readonly resetPointerGesture: typeof resetPointerGesture;
    readonly restartListBtn: typeof homeUi.restartListBtn;
    restoredFromDraft: typeof restoredFromDraft;
    readonly reviewAcceptAll: typeof reviewSidebarUi.reviewAcceptAll;
    readonly reviewAcceptAllBtn: typeof reviewUi.reviewAcceptAllBtn;
    readonly reviewAcceptBtn: typeof reviewUi.reviewAcceptBtn;
    reviewAnchorIndex: typeof reviewAnchorIndex;
    readonly reviewBtn: typeof viewUi.reviewBtn;
    readonly reviewBulkActions: typeof reviewSidebarUi.reviewBulkActions;
    readonly reviewCardCache: typeof reviewCardCache;
    readonly reviewClose: typeof reviewSidebarUi.reviewClose;
    reviewColumnStartMemo: typeof reviewColumnStartMemo;
    readonly reviewCommentActions: typeof reviewCommentActions;
    readonly reviewCommentBtn: typeof reviewUi.reviewCommentBtn;
    reviewComposerState: typeof reviewComposerState;
    readonly reviewContextAt: typeof reviewContextAt;
    readonly reviewDeleteBtn: typeof reviewUi.reviewDeleteBtn;
    reviewDeleteConfirmId: typeof reviewDeleteConfirmId;
    readonly reviewDisplay: typeof reviewDisplay;
    reviewFilter: typeof reviewFilter;
    readonly reviewFilters: typeof reviewSidebarUi.reviewFilters;
    readonly reviewGrammarCheckBtn: typeof reviewUi.reviewGrammarCheckBtn;
    reviewInlineCard: typeof reviewInlineCard;
    reviewLayout: typeof reviewLayout;
    readonly reviewMarginCommentBtn: typeof viewportUi.reviewMarginCommentBtn;
    reviewMarginFrame: typeof reviewMarginFrame;
    reviewMode: typeof reviewMode;
    readonly reviewModeButtons: typeof headerModeUi.reviewModeButtons;
    readonly reviewMoveEndButton: typeof reviewMoveEndButton;
    readonly reviewNext: typeof reviewSidebarUi.reviewNext;
    readonly reviewNextBtn: typeof reviewUi.reviewNextBtn;
    readonly reviewPanelBtn: typeof reviewUi.reviewPanelBtn;
    readonly reviewPrevBtn: typeof reviewUi.reviewPrevBtn;
    readonly reviewPrevious: typeof reviewSidebarUi.reviewPrevious;
    readonly reviewProofLanguagesBtn: typeof reviewUi.reviewProofLanguagesBtn;
    readonly reviewRangeClientRect: typeof reviewRangeClientRect;
    readonly reviewRejectAll: typeof reviewSidebarUi.reviewRejectAll;
    readonly reviewRejectAllBtn: typeof reviewUi.reviewRejectAllBtn;
    readonly reviewRejectBtn: typeof reviewUi.reviewRejectBtn;
    readonly reviewResolveBtn: typeof reviewUi.reviewResolveBtn;
    readonly reviewSheetMode: typeof reviewSheetMode;
    readonly reviewShowChangesBtn: typeof reviewUi.reviewShowChangesBtn;
    readonly reviewSidebar: typeof reviewSidebarUi.reviewSidebar;
    readonly reviewSidebarBody: typeof reviewSidebarUi.reviewSidebarBody;
    readonly reviewSidebarHeader: typeof reviewSidebarUi.reviewSidebarHeader;
    reviewSidebarPreference: typeof reviewSidebarPreference;
    readonly reviewSmartQuotesBtn: typeof reviewUi.reviewSmartQuotesBtn;
    readonly reviewSpellCheckBtn: typeof reviewUi.reviewSpellCheckBtn;
    readonly reviewTrackBtn: typeof reviewUi.reviewTrackBtn;
    readonly reviewTracking: typeof reviewTracking;
    reviewWindowFrame: typeof reviewWindowFrame;
    readonly revisionRange: typeof revisionRange;
    revisionUnreadable: typeof revisionUnreadable;
    readonly ribbonBodyEl: typeof ribbonBodyEl;
    readonly ribbonOverflowBtn: typeof ribbonOverflowBtn;
    readonly ribbonOverflowMenu: typeof ribbonOverflowMenu;
    readonly ribbonPanels: typeof ribbonTabsUi.ribbonPanels;
    readonly ribbonTabs: typeof ribbonTabsUi.ribbonTabs;
    readonly ribbonSurfaceEnabled: typeof ribbonSurfaceEnabled;
    readonly ribbonSurfaceReason: typeof ribbonSurfaceReason;
    ribbonViewCollapsed: typeof ribbonViewCollapsed;
    readonly rulerView: typeof rulerView;
    readonly runControls: typeof homeUi.runControls;
    readonly runEdit: typeof runEdit;
    readonly runNodeEdit: typeof runNodeEdit;
    readonly runToolbarEdit: typeof runToolbarEdit;
    readonly runningBandAt: typeof runningBandAt;
    runningEditBand: typeof runningEditBand;
    runningEditPage: typeof runningEditPage;
    readonly runningEditPageOrView: typeof runningEditPageOrView;
    readonly saveBtn: typeof chromeUi.saveBtn;
    readonly saveDocument: typeof saveDocument;
    readonly saveFormatEl: typeof chromeUi.saveFormatEl;
    readonly saveSettings: typeof saveSettings;
    readonly scaleOf: typeof scaleOf;
    readonly scheduleChromeRefresh: typeof scheduleChromeRefresh;
    readonly wordCount: typeof wordCount;
    readonly scheduleReviewInlineCardHide: typeof scheduleReviewInlineCardHide;
    readonly scheduleReviewMarginRender: typeof scheduleReviewMarginRender;
    readonly scrollCaretIntoView: typeof scrollCaretIntoView;
    readonly scrollFindMatchIntoView: typeof scrollFindMatchIntoView;
    readonly scrollModelRectIntoView: typeof scrollModelRectIntoView;
    readonly scrollOverlayIntoView: typeof scrollOverlayIntoView;
    readonly scrollReviewSelectionIntoView: typeof scrollReviewSelectionIntoView;
    readonly searchTrigger: typeof searchTrigger;
    readonly selComment: typeof selToolbarUi.selComment;
    readonly selEndpoints: typeof selEndpoints;
    readonly selHighlightBar: typeof selToolbarUi.selHighlightBar;
    readonly selHighlightBtn: typeof selToolbarUi.selHighlightBtn;
    readonly selHighlightMenu: typeof selToolbarUi.selHighlightMenu;
    readonly selTextColorBar: typeof selToolbarUi.selTextColorBar;
    readonly selTextColorBtn: typeof selToolbarUi.selTextColorBtn;
    readonly selTextColorMenu: typeof selToolbarUi.selTextColorMenu;
    readonly selectAll: typeof selectAll;
    readonly selectObject: typeof selectObject;
    readonly selectRibbonTab: typeof ribbonTabsUi.selectRibbonTab;
    readonly selectTableContext: typeof selectTableContext;
    readonly selectedObjectContext: typeof selectedObjectContext;
    readonly selectedShapeFormat: typeof selectedShapeFormat;
    selection: typeof selection;
    selectionAutoScrollFrame: typeof selectionAutoScrollFrame;
    readonly selectionContainsClientPoint: typeof selectionContainsClientPoint;
    readonly selectionModelRect: typeof selectionModelRect;
    readonly setDocumentState: typeof chromeUi.setDocumentState;
    readonly setDraftStatus: typeof setDraftStatus;
    readonly setGrammarCheckEnabled: typeof setGrammarCheckEnabled;
    readonly setObjectWrap: typeof setObjectWrap;
    readonly setReviewMode: typeof setReviewMode;
    readonly setRibbonCollapsed: typeof setRibbonCollapsed;
    readonly setRunningContext: typeof setRunningContext;
    readonly setShowingChanges: typeof setShowingChanges;
    readonly setSpellCheckEnabled: typeof setSpellCheckEnabled;
    readonly setStatus: typeof setStatus;
    readonly setZoom: typeof setZoom;
    readonly setZoomMode: typeof setZoomMode;
    settings: typeof settings;
    readonly settingsBtn: typeof chromeFileUi.settingsBtn;
    readonly shapeDrawMode: typeof shapeDrawMode;
    readonly shapeFillBtn: typeof shapeFillBtn;
    readonly shapeOutlineBtn: typeof shapeOutlineBtn;
    readonly sharedRestoreRefusal: typeof sharedRestoreRefusal;
    readonly sharedHistory: typeof sharedHistory;
    readonly showChange: typeof showChange;
    readonly showContextMenu: typeof showContextMenu;
    readonly showDraftRecovery: typeof showDraftRecovery;
    readonly showImePreedit: typeof showImePreedit;
    readonly showReviewInlineCard: typeof showReviewInlineCard;
    readonly showVersionPreview: typeof showVersionPreview;
    showingChanges: typeof showingChanges;
    readonly shrinkFontBtn: typeof homeUi.shrinkFontBtn;
    readonly snapContextFor: typeof snapContextFor;
    readonly spacingMenuControl: typeof spacingMenuControl;
    readonly spellCheckToggle: typeof spellCheckToggle;
    readonly spellChecker: typeof spellChecker;
    readonly splitCellBtn: typeof tablePanelUi.splitCellBtn;
    readonly splitCellCancel: typeof splitCellUi.splitCellCancel;
    readonly splitCellClose: typeof splitCellUi.splitCellClose;
    readonly splitCellColumns: typeof splitCellUi.splitCellColumns;
    readonly splitCellConfirm: typeof splitCellUi.splitCellConfirm;
    readonly splitCellDialog: typeof splitCellUi.splitCellDialog;
    readonly splitCellRows: typeof splitCellUi.splitCellRows;
    readonly startCollaboration: typeof startCollaboration;
    readonly startDrafts: typeof startDrafts;
    readonly startObjectMove: typeof startObjectMove;
    readonly statusChannel: typeof footerUi.statusChannel;
    readonly statusEl: typeof footerUi.statusEl;
    readonly stepFontSize: typeof stepFontSize;
    readonly stepZoom: typeof stepZoom;
    readonly styleAdvanced: typeof styleAdvanced;
    readonly stylesMenu: typeof stylesMenu;
    readonly stylesMenuInput: typeof stylesMenuInput;
    readonly stylesPopover: typeof stylesPopover;
    readonly stylesTrigger: typeof stylesTrigger;
    readonly subBtn: typeof homeUi.subBtn;
    readonly suggestAcrossParagraphs: typeof suggestAcrossParagraphs;
    readonly suggestingBannerEdit: typeof bannersUi.suggestingBannerEdit;
    readonly superBtn: typeof homeUi.superBtn;
    readonly syncActiveReviewCommentToCaret: typeof syncActiveReviewCommentToCaret;
    readonly syncRibbonTabStops: typeof ribbonTabsUi.syncRibbonTabStops;
    readonly syncSelectionToCellRange: typeof syncSelectionToCellRange;
    readonly syncStylesGalleryActive: typeof syncStylesGalleryActive;
    readonly tabStopsDialog: typeof tabStopsDialog;
    readonly tableAlign: typeof tablePropsUi.tableAlign;
    readonly tableBtn: typeof tablePanelUi.tableBtn;
    readonly tableCaption: typeof tablePropsUi.tableCaption;
    readonly tableCellMargin: typeof tablePropsUi.tableCellMargin;
    readonly tableCellSpacing: typeof tablePropsUi.tableCellSpacing;
    readonly tableChrome: typeof tableChrome;
    readonly tableColumnWidth: typeof tablePropsUi.tableColumnWidth;
    readonly tableColumnWidthNote: typeof tablePropsUi.tableColumnWidthNote;
    readonly tableDescription: typeof tablePropsUi.tableDescription;
    readonly tableFixedLayout: typeof tablePropsUi.tableFixedLayout;
    readonly tableFmtMenu: typeof tablePanelUi.tableFmtMenu;
    readonly tableFormula: typeof tablePropsUi.tableFormula;
    readonly tableFormulaApply: typeof tablePropsUi.tableFormulaApply;
    readonly tableGutter: typeof tableGutter;
    readonly tableHeaderRow: typeof tablePropsUi.tableHeaderRow;
    readonly tableIndent: typeof tablePropsUi.tableIndent;
    readonly tablePopover: typeof tablePopover;
    readonly tablePropertiesBtn: typeof tablePanelUi.tablePropertiesBtn;
    readonly tablePropertiesContext: typeof tablePropsUi.tablePropertiesContext;
    readonly tablePropertiesPanel: typeof tablePropsUi.tablePropertiesPanel;
    readonly tableRange: typeof tableRange;
    readonly tableRibbon: typeof tablePanelUi.tableRibbon;
    readonly tableRowHeight: typeof tablePropsUi.tableRowHeight;
    readonly tableRowHeightRule: typeof tablePropsUi.tableRowHeightRule;
    readonly tableStyleBtn: typeof tablePanelUi.tableStyleBtn;
    readonly tableStyleMenu: typeof tablePanelUi.tableStyleMenu;
    tableStylePopover: typeof tableStylePopover;
    readonly tableToolCommands: typeof tableToolCommands;
    readonly tableWidth: typeof tablePropsUi.tableWidth;
    readonly takeDraftSnapshot: typeof takeDraftSnapshot;
    readonly textColorApplyBtn: typeof homeUi.textColorApplyBtn;
    readonly textColorBar: typeof homeUi.textColorBar;
    readonly textColorCaret: typeof homeUi.textColorCaret;
    readonly textColorInput: typeof homeUi.textColorInput;
    readonly textColorMenu: typeof homeUi.textColorMenu;
    readonly textColorPopover: typeof textColorPopover;
    readonly tocCommands: typeof tocCommands;
    readonly tocEntryTargetAt: typeof tocEntryTargetAt;
    readonly toggleAbout: typeof toggleAbout;
    readonly toggleChecklistCommand: typeof toggleChecklistCommand;
    readonly toggleFormCheckboxAt: typeof toggleFormCheckboxAt;
    readonly toggleFormat: typeof toggleFormat;
    readonly toggleObjectInspector: typeof toggleObjectInspector;
    readonly toggleOutline: typeof toggleOutline;
    readonly toggleParagraphProperties: typeof toggleParagraphProperties;
    readonly toggleReview: typeof toggleReview;
    readonly displaceReview: typeof displaceReview;
    readonly restoreReview: typeof restoreReview;
    readonly toggleShortcutsReference: typeof toggleShortcutsReference;
    readonly toggleShowChanges: typeof toggleShowChanges;
    readonly toggleSplitCellDialog: typeof toggleSplitCellDialog;
    readonly toggleTableProperties: typeof toggleTableProperties;
    readonly touchSelection: typeof touchSelection;
    readonly traverseObjects: typeof traverseObjects;
    typingSession: typeof typingSession;
    typingSessionActive: typeof typingSessionActive;
    readonly typingSessionForKey: typeof typingSessionForKey;
    readonly underlineColorInput: typeof homeUi.underlineColorInput;
    readonly underlineMenu: typeof homeUi.underlineMenu;
    readonly underlineMenuBtn: typeof homeUi.underlineMenuBtn;
    readonly updateImePreedit: typeof updateImePreedit;
    readonly updateObjectContextBar: typeof updateObjectContextBar;
    readonly updateObjectMove: typeof updateObjectMove;
    readonly updateObjectSelectionState: typeof updateObjectSelectionState;
    readonly updatePageNumber: typeof footerUi.updatePageNumber;
    readonly updatePageWindow: typeof updatePageWindow;
    readonly updateReviewControls: typeof updateReviewControls;
    readonly updateRibbonOverflow: typeof updateRibbonOverflow;
    readonly updateRunningMarker: typeof updateRunningMarker;
    readonly updateStats: typeof footerUi.updateStats;
    readonly updateStyleFromSelection: typeof updateStyleFromSelection;
    readonly updateToolbar: typeof updateToolbar;
    readonly versionHistory: typeof versionHistory;
    versionPreviewHome: typeof versionPreviewHome;
    readonly verticalGoal: typeof verticalGoal;
    readonly viewZoom: typeof viewZoom;
    readonly viewingBannerEdit: typeof bannersUi.viewingBannerEdit;
    readonly viewportEl: typeof viewportUi.viewportEl;
    readonly watermarkBtn: typeof layoutUi.watermarkBtn;
    readonly zoomEl: typeof footerUi.zoomEl;
    readonly zoomFactor: typeof zoomFactor;
    readonly zoomMenu: typeof zoomMenu;
    zoomMode: typeof zoomMode;
  }

  // editor-context:begin
  /** The editor context (docs/177): the one object every extracted module is handed.
   *  Each entry is a live view of a binding this file still owns, read lazily, so a
   *  module sees the value at call time exactly as the code did before it moved. */
  const editorScope = options.scope;

  const ed: EditorContext = {
    get scope() { return editorScope; },
    get AUTOSAVE_ALLOWED_HERE() { return AUTOSAVE_ALLOWED_HERE; },
    get BASE_DPI() { return BASE_DPI; },
    get BREAK_IO() { return BREAK_IO; },
    get EDITOR_KEYBOARD_PLATFORM() { return EDITOR_KEYBOARD_PLATFORM; },
    get HOST_CAPS() { return HOST_CAPS; },
    get HOST_CHROME() { return HOST_CHROME; },
    get HOST_MODE() { return HOST_MODE; },
    get INSERT_SURFACE() { return INSERT_SURFACE; },
    get LAYOUT_SURFACE() { return LAYOUT_SURFACE; },
    get NO_TABLE_STYLE() { return NO_TABLE_STYLE; },
    get OBJECT_CAPABILITY_KEYS() { return OBJECT_CAPABILITY_KEYS; },
    get REFERENCE_SURFACE() { return REFERENCE_SURFACE; },
    get REVIEW_SURFACE() { return REVIEW_SURFACE; },
    get REVIEW_TEXTLESS_KINDS() { return REVIEW_TEXTLESS_KINDS; },
    get REVIEW_WINDOW_OVERSCAN() { return REVIEW_WINDOW_OVERSCAN; },
    get SESSION() { return SESSION; },
    get SETTINGS_SURFACE() { return SETTINGS_SURFACE; },
    get SHAPE_MENU_COLORS() { return SHAPE_MENU_COLORS; },
    get TWIPS_PER_POINT() { return TWIPS_PER_POINT; },
    get TYPING_PAUSE_MS() { return TYPING_PAUSE_MS; },
    get UNDERLINE_STYLE_LABELS() { return UNDERLINE_STYLE_LABELS; },
    get ZOOM_MAX() { return ZOOM_MAX; },
    get ZOOM_MIN() { return ZOOM_MIN; },
    get accessChrome() { return accessChrome; },
    get activatingRestore() { return activatingRestore; }, set activatingRestore(v: typeof activatingRestore) { activatingRestore = v; },
    get activeLink() { return activeLink; }, set activeLink(v: typeof activeLink) { activeLink = v; },
    get activeReviewCommentId() { return activeReviewCommentId; }, set activeReviewCommentId(v: typeof activeReviewCommentId) { activeReviewCommentId = v; },
    get activeReviewItemId() { return activeReviewItemId; }, set activeReviewItemId(v: typeof activeReviewItemId) { activeReviewItemId = v; },
    get addWordToDictionary() { return addWordToDictionary; },
    get adjustIndentCommand() { return adjustIndentCommand; },
    get adoptDraftDocument() { return adoptDraftDocument; },
    get alignBtns() { return homeUi.alignBtns; },
    get anchorAt() { return anchorAt; },
    get announceReview() { return viewportUi.announceReview; },
    get applyActiveAuthorToDocument() { return applyActiveAuthorToDocument; },
    get applyChangeCase() { return applyChangeCase; },
    get applyEditResult() { return applyEditResult; },
    get applyFontFamily() { return applyFontFamily; },
    get applyFontSize() { return applyFontSize; },
    get applyHighlight() { return applyHighlight; },
    get applyListFormatCommand() { return applyListFormatCommand; },
    get applyShapeFill() { return applyShapeFill; },
    get applyShapeOutline() { return applyShapeOutline; },
    get applyTextColor() { return applyTextColor; },
    get applyUnderlineStyle() { return applyUnderlineStyle; },
    get armBackgroundMeasure() { return armBackgroundMeasure; },
    get armFormatPainter() { return armFormatPainter; },
    get armOrApplyRun() { return armOrApplyRun; },
    get arrangeState() { return arrangeState; },
    get autoCorrect() { return autoCorrect; }, get autoCorrectDialog() { return autoCorrectDialog; }, get languageSelection() { return languageSelection; },
    get autosaveToggle() { return autosaveToggle; },
    get backgroundMeasure() { return backgroundMeasure; }, set backgroundMeasure(v: typeof backgroundMeasure) { backgroundMeasure = v; },
    get bandEl() { return bandEl; },
    get bandOffset() { return bandOffset; }, set bandOffset(v: typeof bandOffset) { bandOffset = v; },
    get bandTopInScroller() { return bandTopInScroller; },
    get blockMutationInViewing() { return blockMutationInViewing; },
    get blockUntrackedInSuggesting() { return blockUntrackedInSuggesting; },
    get blockedFromPageSetup() { return blockedFromPageSetup; },
    get bookmarkManager() { return bookmarkManager; },
    get breakTypingSession() { return breakTypingSession; },
    get buildAccessibilityTree() { return buildAccessibilityTree; },
    get buildCommands() { return buildCommands; },
    get buildContextCommands() { return buildContextCommands; },
    get buildOutline() { return buildOutline; },
    get buildShortcutsReference() { return buildShortcutsReference; },
    get bulletGalleryMenu() { return homeUi.bulletGalleryMenu; },
    get bulletListBtn() { return homeUi.bulletListBtn; },
    get bulletListMenuBtn() { return homeUi.bulletListMenuBtn; },
    get cancelCrop() { return cancelCrop; },
    get cancelObjectMove() { return cancelObjectMove; },
    get caretIsImplicit() { return caretIsImplicit; },
    get caretTableColumn() { return caretTableColumn; },
    get changeCaseBtn() { return homeUi.changeCaseBtn; },
    get changeCaseMenu() { return homeUi.changeCaseMenu; },
    get chartSurface() { return chartSurface; },
    get checkListBtn() { return homeUi.checkListBtn; },
    get chromeShows() { return chromeShows; },
    get clearAllDrafts() { return clearAllDrafts; },
    get clearFindParagraphCache() { return clearFindParagraphCache; },
    get clearFormattingBtn() { return homeUi.clearFormattingBtn; },
    get clearObjectStatus() { return clearObjectStatus; },
    get clearOverlays() { return clearOverlays; },
    get clearSnapGuides() { return clearSnapGuides; },
    get clientPointEvent() { return clientPointEvent; },
    get climbOutOfGroup() { return climbOutOfGroup; },
    get closeAppMenu() { return closeAppMenu; },
    get closeFilePage() { return filePageUi.closeFilePage; },
    get closeFlankingPanel() { return closeFlankingPanel; },
    get closeReviewInlineCard() { return closeReviewInlineCard; },
    get closeReviewPopover() { return closeReviewPopover; },
    get cmdInput() { return cmdInput; },
    get cmdList() { return cmdList; },
    get cmdPalette() { return cmdPalette; },
    get collab() { return collab; },
    get collabFeatureCommands() { return collabFeatureCommands; },
    get commentEdit() { return commentEdit; },
    get commentQuotes() { return commentQuotes; },
    get commitComposedText() { return commitComposedText; },
    get commitCrop() { return commitCrop; },
    get compactToolbarUi() { return compactToolbarUi; }, set compactToolbarUi(v: typeof compactToolbarUi) { compactToolbarUi = v; },
    get comparePanel() { return comparePanel; }, get contentControls() { return contentControls; }, get formRoles() { return formRoles; }, get imageText() { return imageText; },
    get compatFindings() { return chromeUi.compatFindings; },
    get composingText() { return composingText; }, set composingText(v: typeof composingText) { composingText = v; },
    get computeFitZoom() { return computeFitZoom; },
    get confirmDiscardIfEdited() { return confirmDiscardIfEdited; },
    get confirmModal() { return confirmModal; },
    get containerCanEdit() { return containerCanEdit; },
    get contextAt() { return contextAt; },
    get continueListBtn() { return homeUi.continueListBtn; },
    get copySelection() { return copySelection; },
    get createStyleFromSelection() { return createStyleFromSelection; },
    get cropKeyIo() { return cropKeyIo; },
    get currentDpi() { return currentDpi; },
    get currentFontFamily() { return currentFontFamily; }, set currentFontFamily(v: typeof currentFontFamily) { currentFontFamily = v; },
    get currentName() { return currentName; }, set currentName(v: typeof currentName) { currentName = v; },
    get currentParagraphStyleName() { return currentParagraphStyleName; },
    get currentReviewTimestamp() { return currentReviewTimestamp; },
    get currentRevision() { return currentRevision; }, set currentRevision(v: typeof currentRevision) { currentRevision = v; },
    get currentSourceFormat() { return currentSourceFormat; }, set currentSourceFormat(v: typeof currentSourceFormat) { currentSourceFormat = v; },
    get currentStoryKey() { return currentStoryKey; },
    get currentUnderlineColor() { return currentUnderlineColor; }, set currentUnderlineColor(v: typeof currentUnderlineColor) { currentUnderlineColor = v; },
    get currentUnderlineMixed() { return currentUnderlineMixed; }, set currentUnderlineMixed(v: typeof currentUnderlineMixed) { currentUnderlineMixed = v; },
    get currentUnderlineStyle() { return currentUnderlineStyle; }, set currentUnderlineStyle(v: typeof currentUnderlineStyle) { currentUnderlineStyle = v; },
    get cut() { return cut; },
    get cycleReviewMode() { return cycleReviewMode; },
    get decideAllReviewChanges() { return decideAllReviewChanges; },
    get decideContextRevision() { return decideContextRevision; },
    get decideReviewAndAdvance() { return decideReviewAndAdvance; },
    get decideReviewAtCaret() { return decideReviewAtCaret; },
    get deleteSelectedObject() { return deleteSelectedObject; },
    get descendIntoSelectedGroup() { return descendIntoSelectedGroup; },
    get descendSelectedGroup() { return descendSelectedGroup; },
    get disarmFormatPainter() { return disarmFormatPainter; },
    get discardOwnDraft() { return discardOwnDraft; },
    get doc() { return doc; }, set doc(v: typeof doc) { doc = v; },
    get docTitleEl() { return chromeUi.docTitleEl; },
    get documentChrome() { return chromeUi.documentChrome; },
    get documentEpoch() { return documentEpoch; }, set documentEpoch(v: typeof documentEpoch) { documentEpoch = v; },
    get documentHasObjects() { return documentHasObjects; },
    get documentHasTrackedChanges() { return documentHasTrackedChanges; },
    get documentIsDirty() { return documentIsDirty; },
    get documentProtection() { return documentProtection; },
    get documentVersion() { return documentVersion; },
    get draftDocKey() { return draftDocKey; }, set draftDocKey(v: typeof draftDocKey) { draftDocKey = v; },
    get draftOffers() { return draftOffers; }, set draftOffers(v: typeof draftOffers) { draftOffers = v; },
    get draftsClearBtn() { return draftsClearBtn; },
    get dragging() { return dragging; }, set dragging(v: typeof dragging) { dragging = v; },
    get drawRunningBands() { return drawRunningBands; },
    get drawSelection() { return drawSelection; },
    get dropCapDialog() { return dropCapDialog; },
    get editRunningContent() { return editRunningContent; },
    get editSelectionLink() { return editSelectionLink; },
    get editorCommands() { return editorCommands; },
    get editorContextMenu() { return editorContextMenu; },
    get editorSurfaceHasFocus() { return editorSurfaceHasFocus; },
    get editorTextInputEl() { return viewportUi.editorTextInputEl; },
    get editorTextInputEvent() { return editorTextInputEvent; },
    get ensureGlyphCoverage() { return ensureGlyphCoverage; },
    get enterCropMode() { return enterCropMode; },
    get enterObjectEditMode() { return enterObjectEditMode; },
    get eventTargetsEditor() { return eventTargetsEditor; },
    get exitRunningEdit() { return exitRunningEdit; },
    get exportDocumentAs() { return exportDocumentAs; },
    get fileEl() { return chromeFileUi.fileEl; },
    get filePageBody() { return filePageUi.filePageBody; },
    get findSession() { return findSession; },
    get finishObjectMove() { return finishObjectMove; },
    get fmtButtons() { return homeUi.fmtButtons; },
    get focusEditorSurface() { return focusEditorSurface; },
    get focusReviewComment() { return focusReviewComment; },
    get focusReviewRevision() { return focusReviewRevision; },
    get foldView() { return foldView; },
    get followTocEntry() { return followTocEntry; },
    get fontAdvanced() { return fontAdvanced; },
    get fontCache() { return fontCache; },
    get fontFamilyBtn() { return homeUi.fontFamilyBtn; },
    get fontFamilyLabel() { return homeUi.fontFamilyLabel; },
    get fontInventory() { return fontInventory; },
    get fontMenu() { return homeUi.fontMenu; },
    get fontMenuEmpty() { return homeUi.fontMenuEmpty; },
    get fontMenuInput() { return homeUi.fontMenuInput; },
    get fontMenuList() { return homeUi.fontMenuList; },
    get fontSizeSel() { return homeUi.fontSizeSel; },
    get fontState() { return fontState; }, set fontState(v: typeof fontState) { fontState = v; },
    get formatPainter() { return formatPainter; }, set formatPainter(v: typeof formatPainter) { formatPainter = v; },
    get formatPainterBtn() { return homeUi.formatPainterBtn; },
    get formatToggleCache() { return formatToggleCache; },
    get formattingMarks() { return formattingMarks; },
    get grammarCheckToggle() { return grammarCheckToggle; },
    get growFontBtn() { return homeUi.growFontBtn; },
    get handOverDraftBeforeOpen() { return handOverDraftBeforeOpen; },
    get handleFile() { return handleFile; },
    get hasRange() { return hasRange; },
    get headerFooterSettings() { return headerFooterSettings; },
    get headerFooterSettingsBtn() { return insertUi.headerFooterSettingsBtn; },
    get hexToRgb() { return hexToRgb; },
    get hideImePreedit() { return hideImePreedit; },
    get hideLinkChip() { return hideLinkChip; },
    get hidePasteOptions() { return hidePasteOptions; },
    get hideRunningMarker() { return hideRunningMarker; },
    get highlightApplyBtn() { return homeUi.highlightApplyBtn; },
    get highlightBar() { return homeUi.highlightBar; },
    get highlightCaret() { return homeUi.highlightCaret; },
    get highlightMenu() { return homeUi.highlightMenu; },
    get highlightPopover() { return highlightPopover; },
    get hostSession() { return hostSession; },
    get implicitCaretAt() { return implicitCaretAt; }, set implicitCaretAt(v: typeof implicitCaretAt) { implicitCaretAt = v; },
    get indentDecBtn() { return homeUi.indentDecBtn; },
    get indentIncBtn() { return homeUi.indentIncBtn; },
    get indentLeftInput() { return paraPropsUi.indentLeftInput; },
    get indentRightInput() { return paraPropsUi.indentRightInput; },
    get indentSpecialByInput() { return paraPropsUi.indentSpecialByInput; },
    get indentSpecialSel() { return paraPropsUi.indentSpecialSel; },
    get insertBookmarkBtn() { return insertUi.insertBookmarkBtn; },
    get insertChartBtn() { return insertUi.insertChartBtn; },
    get insertChartWithData() { return insertChartWithData; },
    get insertCommandEnabled() { return insertCommandEnabled; },
    get insertCommentBtn() { return insertUi.insertCommentBtn; },
    get insertDateBtn() { return insertUi.insertDateBtn; },
    get insertDropCapBtn() { return insertUi.insertDropCapBtn; },
    get insertEmojiBtn() { return insertUi.insertEmojiBtn; },
    get insertEvenOddVariantBtn() { return insertUi.insertEvenOddVariantBtn; },
    get insertFieldAtCaret() { return insertFieldAtCaret; },
    get insertFieldBtn() { return insertUi.insertFieldBtn; },
    get insertFirstPageVariantBtn() { return insertUi.insertFirstPageVariantBtn; },
    get insertFooterBtn() { return insertUi.insertFooterBtn; },
    get insertHeaderBtn() { return insertUi.insertHeaderBtn; },
    get insertImageFromBlob() { return insertImageFromBlob; },
    get insertImageFromFile() { return insertImageFromFile; },
    get insertLineBreakAtSelection() { return insertLineBreakAtSelection; },
    get insertLinkBtn() { return insertUi.insertLinkBtn; },
    get insertNote() { return insertNote; },
    get insertPageNumberBtn() { return insertUi.insertPageNumberBtn; },
    get insertPictureBtn() { return insertUi.insertPictureBtn; },
    get insertShapeBtn() { return insertUi.insertShapeBtn; },
    get insertShapeObject() { return insertShapeObject; },
    get insertSymbolBtn() { return insertUi.insertSymbolBtn; },
    get insertTableBtn() { return insertUi.insertTableBtn; },
    get insertTableMenu() { return insertUi.insertTableMenu; },
    get insertTextBoxBtn() { return insertUi.insertTextBoxBtn; },
    get insertTextBoxObject() { return insertTextBoxObject; },
    get insideGroupSelection() { return insideGroupSelection; },
    get isInteractiveChromeTarget() { return isInteractiveChromeTarget; },
    get keyboardObjectMove() { return keyboardObjectMove; },
    get labelledObjectMenuButton() { return labelledObjectMenuButton; },
    get lastHighlight() { return lastHighlight; }, set lastHighlight(v: typeof lastHighlight) { lastHighlight = v; },
    get lastTextColor() { return lastTextColor; }, set lastTextColor(v: typeof lastTextColor) { lastTextColor = v; },
    get lastTypingAt() { return lastTypingAt; }, set lastTypingAt(v: typeof lastTypingAt) { lastTypingAt = v; },
    get layoutBringForwardBtn() { return layoutUi.layoutBringForwardBtn; },
    get layoutColumnsBtn() { return layoutUi.layoutColumnsBtn; },
    get layoutGroupBtn() { return layoutUi.layoutGroupBtn; },
    get layoutIndentDecBtn() { return layoutUi.layoutIndentDecBtn; },
    get layoutIndentFieldsBtn() { return layoutUi.layoutIndentFieldsBtn; },
    get layoutIndentIncBtn() { return layoutUi.layoutIndentIncBtn; },
    get layoutMarginsBtn() { return layoutUi.layoutMarginsBtn; },
    get layoutOrientationBtn() { return layoutUi.layoutOrientationBtn; },
    get layoutPositionBtn() { return layoutUi.layoutPositionBtn; },
    get layoutRotateBtn() { return layoutUi.layoutRotateBtn; },
    get layoutSendBackwardBtn() { return layoutUi.layoutSendBackwardBtn; },
    get layoutSizeBtn() { return layoutUi.layoutSizeBtn; },
    get layoutSpacingFieldsBtn() { return layoutUi.layoutSpacingFieldsBtn; },
    get layoutUngroupBtn() { return layoutUi.layoutUngroupBtn; },
    get layoutWrapBtn() { return layoutUi.layoutWrapBtn; },
    get leaveSharedDocument() { return leaveSharedDocument; },
    get lineNumbersBtn() { return layoutUi.lineNumbersBtn; },
    get linkAt() { return linkAt; },
    get linkChip() { return linkChipUi.linkChip; },
    get linkChipAction() { return linkChipUi.linkChipAction; },
    get linkChipEdit() { return linkChipUi.linkChipEdit; },
    get linkChipKind() { return linkChipUi.linkChipKind; },
    get linkChipRemove() { return linkChipUi.linkChipRemove; },
    get linkChipTarget() { return linkChipUi.linkChipTarget; },
    get listAdvanced() { return listAdvanced; },
    get markDocumentSaved() { return markDocumentSaved; },
    get materializedPages() { return materializedPages; },
    get measurement() { return measurement; },
    get mergeCellsBtn() { return tablePanelUi.mergeCellsBtn; },
    get navByViewport() { return navByViewport; },
    get navCaret() { return navCaret; },
    get navToPosition() { return navToPosition; },
    get navigateReview() { return navigateReview; },
    get navigateToAnchor() { return navigateToAnchor; },
    get newBlankDocument() { return newBlankDocument; },
    get noteCommands() { return noteCommands; },
    get viewText() { return viewText; },
    get noteDocumentEdited() { return noteDocumentEdited; },
    get noteDraftDirty() { return noteDraftDirty; },
    get nudgeSelectedObject() { return nudgeSelectedObject; },
    get numberGalleryMenu() { return homeUi.numberGalleryMenu; },
    get numberedListBtn() { return homeUi.numberedListBtn; },
    get numberedListMenuBtn() { return homeUi.numberedListMenuBtn; },
    get objectArrange() { return objectArrange; },
    get objectArrangeBtn() { return objectArrangeBtn; },
    get objectCapabilities() { return objectCapabilities; },
    get objectContextAtEvent() { return objectContextAtEvent; },
    get objectContextMenuHost() { return objectContextMenuHost; },
    get objectCropSession() { return objectCropSession; }, set objectCropSession(v: typeof objectCropSession) { objectCropSession = v; },
    get objectEditBlocked() { return objectEditBlocked; },
    get objectInsert() { return objectInsert; },
    get objectInspector() { return objectInspector; },
    get objectMoveDrag() { return objectMoveDrag; }, set objectMoveDrag(v: typeof objectMoveDrag) { objectMoveDrag = v; },
    get objectPositionBtn() { return objectPositionBtn; },
    get objectPresence() { return objectPresence; },
    get objectReference() { return objectReference; },
    get objectResize() { return objectResize; },
    get objectRotate() { return objectRotate; },
    get objectRotateBtn() { return objectRotateBtn; },
    get objectSelection() { return objectSelection; }, set objectSelection(v: typeof objectSelection) { objectSelection = v; },
    get objectTextDrag() { return objectTextDrag; },
    get objectTextIo() { return objectTextIo; },
    get openAltTextDialog() { return openAltTextDialog; },
    get openBookmarkManager() { return openBookmarkManager; },
    get openBtn() { return chromeFileUi.openBtn; },
    get openBytes() { return openBytes; },
    get openCmd() { return openCmd; },
    get openEmojiPicker() { return openEmojiPicker; },
    get openFieldDialog() { return openFieldDialog; },
    get openFind() { return openFind; },
    get openLinkDialog() { return openLinkDialog; },
    get openReviewComposer() { return openReviewComposer; },
    get openShapeGallery() { return openShapeGallery; },
    get openSymbolPicker() { return openSymbolPicker; },
    get outlineBody() { return outlineUi.outlineBody; },
    get outlineClose() { return outlineUi.outlineClose; },
    get outlinePanel() { return outlineUi.outlinePanel; },
    get pageBandModel() { return pageBandModel; },
    get pageFromClientPoint() { return pageFromClientPoint; },
    get pageFromEvent() { return pageFromEvent; },
    get pageIndexOfWrap() { return pageIndexOfWrap; },
    get pageSetup() { return pageSetup; },
    get pageSetupBtn() { return viewUi.pageSetupBtn; },
    get pageWindow() { return pageWindow; }, set pageWindow(v: typeof pageWindow) { pageWindow = v; },
    get pages() { return pages; },
    get pdfCommands() { return pdfCommands; }, set pdfCommands(v: typeof pdfCommands) { pdfCommands = v; },
    get headerFooterBand() { return headerFooterBand; }, set headerFooterBand(v: typeof headerFooterBand) { headerFooterBand = v; },
    get pagesEl() { return viewportUi.pagesEl; },
    get pagesPanel() { return pagesPanelUi.pagesPanel; },
    get pagesPanelView() { return pagesPanelView; },
    get paintChecklistMarkers() { return paintChecklistMarkers; },
    get paintFormatFromGesture() { return paintFormatFromGesture; },
    get paintObjectCrop() { return paintObjectCrop; },
    get paintOverlayLayer() { return paintOverlayLayer; },
    get paintPageCanvas() { return paintPageCanvas; },
    get paintPagesInView() { return paintPagesInView; },
    get paintReviewMarkers() { return paintReviewMarkers; },
    get paintSelection() { return paintSelection; },
    get paintSnapGuides() { return paintSnapGuides; },
    get paraBordersMixed() { return paraPropsUi.paraBordersMixed; },
    get paraControls() { return homeUi.paraControls; },
    get paraLineSpacing() { return paraPropsUi.paraLineSpacing; },
    get paraOptsBtn() { return homeUi.paraOptsBtn; },
    get paraPanelAlign() { return paraPropsUi.paraPanelAlign; },
    get paraPanelStyle() { return paraPropsUi.paraPanelStyle; },
    get paraShade() { return paraPropsUi.paraShade; },
    get paraShadeMixed() { return paraPropsUi.paraShadeMixed; },
    get paraShadeNone() { return paraPropsUi.paraShadeNone; },
    get paraSpaceAfter() { return paraPropsUi.paraSpaceAfter; },
    get paraSpaceBefore() { return paraPropsUi.paraSpaceBefore; },
    get paragraphAdvanced() { return paragraphAdvanced; },
    get paragraphPropertiesContext() { return paraPropsUi.paragraphPropertiesContext; },
    get paragraphPropertiesPanel() { return paraPropsUi.paragraphPropertiesPanel; },
    get paragraphRevisionRects() { return paragraphRevisionRects; },
    get paste() { return paste; },
    get pasteAsText() { return pasteAsText; },
    get pasteOptionsShowing() { return pasteOptionsShowing; },
    get pasteRichRunsJson() { return pasteRichRunsJson; },
    get pasteText() { return pasteText; },
    get pendingFormat() { return pendingFormat; }, set pendingFormat(v: typeof pendingFormat) { pendingFormat = v; },
    get pgBreakBefore() { return paraPropsUi.pgBreakBefore; },
    get pgKeepLines() { return paraPropsUi.pgKeepLines; },
    get pgKeepNext() { return paraPropsUi.pgKeepNext; },
    get phoneChrome() { return phoneChrome; },
    get pictureReplace() { return pictureReplace; },
    get place() { return place; },
    get plainTableInfo() { return plainTableInfo; },
    get pointInsideObject() { return pointInsideObject; },
    get pointToTwip() { return pointToTwip; },
    get pointerGesture() { return pointerGesture; }, set pointerGesture(v: typeof pointerGesture) { pointerGesture = v; },
    get pointerHover() { return pointerHover; },
    get populateStyles() { return populateStyles; },
    get populateTableStyles() { return populateTableStyles; },
    get positionEditorTextInput() { return positionEditorTextInput; },
    get positionSelToolbar() { return positionSelToolbar; },
    get proofing() { return proofing; },
    get propertiesUi() { return propertiesUi; },
    get provisionFonts() { return provisionFonts; },
    get queueDraftWork() { return queueDraftWork; },
    get railOutline() { return workareaUi.railOutline; },
    get railPages() { return workareaUi.railPages; },
    get railReview() { return workareaUi.railReview; },
    get readOnlyReason() { return readOnlyReason; }, set readOnlyReason(v: typeof readOnlyReason) { readOnlyReason = v; },
    get readReviewData() { return readReviewData; },
    get reanchorPageOverlays() { return reanchorPageOverlays; },
    get recentHighlights() { return recentHighlights; },
    get recentTextColors() { return recentTextColors; },
    get recordRecent() { return recordRecent; },
    get redlineOf() { return redlineOf; },
    get refBookmarkBtn() { return referencesUi.refBookmarkBtn; },
    get refCaptionBtn() { return referencesUi.refCaptionBtn; },
    get refCrossRefBtn() { return referencesUi.refCrossRefBtn; },
    get refEndnoteBtn() { return referencesUi.refEndnoteBtn; },
    get refFieldBtn() { return referencesUi.refFieldBtn; },
    get refFootnoteBtn() { return referencesUi.refFootnoteBtn; },
    get refGoToHeadingBtn() { return referencesUi.refGoToHeadingBtn; },
    get refTocBtn() { return referencesUi.refTocBtn; },
    get refUpdateCaptionsBtn() { return referencesUi.refUpdateCaptionsBtn; },
    get refUpdateFieldsBtn() { return referencesUi.refUpdateFieldsBtn; },
    get referenceCommands() { return referenceCommands; },
    get referenceObjectMenuRows() { return referenceObjectMenuRows; },
    get reflectChrome() { return reflectChrome; },
    get reflectFontFamily() { return reflectFontFamily; },
    get reflectHighlightSwatch() { return reflectHighlightSwatch; },
    get reflectListGallery() { return reflectListGallery; },
    get reflectReviewBanners() { return bannersUi.reflectReviewBanners; },
    get reflectShapeFormatState() { return reflectShapeFormatState; },
    get reflectShapeSwatches() { return reflectShapeSwatches; },
    get reflectShowingChangesState() { return reflectShowingChangesState; },
    get reflectTextColorSwatch() { return reflectTextColorSwatch; },
    get reflowView() { return reflowView; },
    get refreshDraftOffers() { return refreshDraftOffers; },
    get refusedObjectDrag() { return refusedObjectDrag; },
    get regionCycle() { return regionCycle; },
    get releasePageCanvas() { return releasePageCanvas; },
    get remotePresence() { return remotePresence; },
    get renderAll() { return renderAll; },
    get renderCommands() { return renderCommands; },
    get renderFilePage() { return renderFilePage; },
    get renderStylesGallery() { return renderStylesGallery; },
    get repaintPage() { return repaintPage; },
    get replaceMisspelling() { return replaceMisspelling; },
    get resetDirtyTracking() { return resetDirtyTracking; },
    get resetPointerGesture() { return resetPointerGesture; },
    get restartListBtn() { return homeUi.restartListBtn; },
    get restoredFromDraft() { return restoredFromDraft; }, set restoredFromDraft(v: typeof restoredFromDraft) { restoredFromDraft = v; },
    get reviewAcceptAll() { return reviewSidebarUi.reviewAcceptAll; },
    get reviewAcceptAllBtn() { return reviewUi.reviewAcceptAllBtn; },
    get reviewAcceptBtn() { return reviewUi.reviewAcceptBtn; },
    get reviewAnchorIndex() { return reviewAnchorIndex; }, set reviewAnchorIndex(v: typeof reviewAnchorIndex) { reviewAnchorIndex = v; },
    get reviewBtn() { return viewUi.reviewBtn; },
    get reviewBulkActions() { return reviewSidebarUi.reviewBulkActions; },
    get reviewCardCache() { return reviewCardCache; },
    get reviewClose() { return reviewSidebarUi.reviewClose; },
    get reviewColumnStartMemo() { return reviewColumnStartMemo; }, set reviewColumnStartMemo(v: typeof reviewColumnStartMemo) { reviewColumnStartMemo = v; },
    get reviewCommentActions() { return reviewCommentActions; },
    get reviewCommentBtn() { return reviewUi.reviewCommentBtn; },
    get reviewComposerState() { return reviewComposerState; }, set reviewComposerState(v: typeof reviewComposerState) { reviewComposerState = v; },
    get reviewContextAt() { return reviewContextAt; },
    get reviewDeleteBtn() { return reviewUi.reviewDeleteBtn; },
    get reviewDeleteConfirmId() { return reviewDeleteConfirmId; }, set reviewDeleteConfirmId(v: typeof reviewDeleteConfirmId) { reviewDeleteConfirmId = v; },
    get reviewDisplay() { return reviewDisplay; },
    get reviewFilter() { return reviewFilter; }, set reviewFilter(v: typeof reviewFilter) { reviewFilter = v; },
    get reviewFilters() { return reviewSidebarUi.reviewFilters; },
    get reviewGrammarCheckBtn() { return reviewUi.reviewGrammarCheckBtn; },
    get reviewInlineCard() { return reviewInlineCard; }, set reviewInlineCard(v: typeof reviewInlineCard) { reviewInlineCard = v; },
    get reviewLayout() { return reviewLayout; }, set reviewLayout(v: typeof reviewLayout) { reviewLayout = v; },
    get reviewMarginCommentBtn() { return viewportUi.reviewMarginCommentBtn; },
    get reviewMarginFrame() { return reviewMarginFrame; }, set reviewMarginFrame(v: typeof reviewMarginFrame) { reviewMarginFrame = v; },
    get reviewMode() { return reviewMode; }, set reviewMode(v: typeof reviewMode) { reviewMode = v; },
    get reviewModeButtons() { return headerModeUi.reviewModeButtons; },
    get reviewMoveEndButton() { return reviewMoveEndButton; },
    get reviewNext() { return reviewSidebarUi.reviewNext; },
    get reviewNextBtn() { return reviewUi.reviewNextBtn; },
    get reviewPanelBtn() { return reviewUi.reviewPanelBtn; },
    get reviewPrevBtn() { return reviewUi.reviewPrevBtn; },
    get reviewPrevious() { return reviewSidebarUi.reviewPrevious; },
    get reviewProofLanguagesBtn() { return reviewUi.reviewProofLanguagesBtn; },
    get reviewRangeClientRect() { return reviewRangeClientRect; },
    get reviewRejectAll() { return reviewSidebarUi.reviewRejectAll; },
    get reviewRejectAllBtn() { return reviewUi.reviewRejectAllBtn; },
    get reviewRejectBtn() { return reviewUi.reviewRejectBtn; },
    get reviewResolveBtn() { return reviewUi.reviewResolveBtn; },
    get reviewSheetMode() { return reviewSheetMode; },
    get reviewShowChangesBtn() { return reviewUi.reviewShowChangesBtn; },
    get reviewSidebar() { return reviewSidebarUi.reviewSidebar; },
    get reviewSidebarBody() { return reviewSidebarUi.reviewSidebarBody; },
    get reviewSidebarHeader() { return reviewSidebarUi.reviewSidebarHeader; },
    get reviewSidebarPreference() { return reviewSidebarPreference; }, set reviewSidebarPreference(v: typeof reviewSidebarPreference) { reviewSidebarPreference = v; },
    get reviewSmartQuotesBtn() { return reviewUi.reviewSmartQuotesBtn; },
    get reviewSpellCheckBtn() { return reviewUi.reviewSpellCheckBtn; },
    get reviewTrackBtn() { return reviewUi.reviewTrackBtn; },
    get reviewTracking() { return reviewTracking; },
    get reviewWindowFrame() { return reviewWindowFrame; }, set reviewWindowFrame(v: typeof reviewWindowFrame) { reviewWindowFrame = v; },
    get revisionRange() { return revisionRange; },
    get revisionUnreadable() { return revisionUnreadable; }, set revisionUnreadable(v: typeof revisionUnreadable) { revisionUnreadable = v; },
    get ribbonBodyEl() { return ribbonBodyEl; },
    get ribbonOverflowBtn() { return ribbonOverflowBtn; },
    get ribbonOverflowMenu() { return ribbonOverflowMenu; },
    get ribbonPanels() { return ribbonTabsUi.ribbonPanels; },
    get ribbonTabs() { return ribbonTabsUi.ribbonTabs; },
    get ribbonSurfaceEnabled() { return ribbonSurfaceEnabled; },
    get ribbonSurfaceReason() { return ribbonSurfaceReason; },
    get ribbonViewCollapsed() { return ribbonViewCollapsed; }, set ribbonViewCollapsed(v: typeof ribbonViewCollapsed) { ribbonViewCollapsed = v; },
    get rulerView() { return rulerView; },
    get runControls() { return homeUi.runControls; },
    get runEdit() { return runEdit; },
    get runNodeEdit() { return runNodeEdit; },
    get runToolbarEdit() { return runToolbarEdit; },
    get runningBandAt() { return runningBandAt; },
    get runningEditBand() { return runningEditBand; }, set runningEditBand(v: typeof runningEditBand) { runningEditBand = v; },
    get runningEditPage() { return runningEditPage; }, set runningEditPage(v: typeof runningEditPage) { runningEditPage = v; },
    get runningEditPageOrView() { return runningEditPageOrView; },
    get saveBtn() { return chromeUi.saveBtn; },
    get saveDocument() { return saveDocument; },
    get saveFormatEl() { return chromeUi.saveFormatEl; },
    get saveSettings() { return saveSettings; },
    get scaleOf() { return scaleOf; },
    get scheduleChromeRefresh() { return scheduleChromeRefresh; }, get wordCount() { return wordCount; },
    get scheduleReviewInlineCardHide() { return scheduleReviewInlineCardHide; },
    get scheduleReviewMarginRender() { return scheduleReviewMarginRender; },
    get scrollCaretIntoView() { return scrollCaretIntoView; },
    get scrollFindMatchIntoView() { return scrollFindMatchIntoView; },
    get scrollModelRectIntoView() { return scrollModelRectIntoView; },
    get scrollOverlayIntoView() { return scrollOverlayIntoView; },
    get scrollReviewSelectionIntoView() { return scrollReviewSelectionIntoView; },
    get searchTrigger() { return searchTrigger; },
    get selComment() { return selToolbarUi.selComment; },
    get selEndpoints() { return selEndpoints; },
    get selHighlightBar() { return selToolbarUi.selHighlightBar; },
    get selHighlightBtn() { return selToolbarUi.selHighlightBtn; },
    get selHighlightMenu() { return selToolbarUi.selHighlightMenu; },
    get selTextColorBar() { return selToolbarUi.selTextColorBar; },
    get selTextColorBtn() { return selToolbarUi.selTextColorBtn; },
    get selTextColorMenu() { return selToolbarUi.selTextColorMenu; },
    get selectAll() { return selectAll; },
    get selectObject() { return selectObject; },
    get selectRibbonTab() { return ribbonTabsUi.selectRibbonTab; },
    get selectTableContext() { return selectTableContext; },
    get selectedObjectContext() { return selectedObjectContext; },
    get selectedShapeFormat() { return selectedShapeFormat; },
    get selection() { return selection; }, set selection(v: typeof selection) { selection = v; },
    get selectionAutoScrollFrame() { return selectionAutoScrollFrame; }, set selectionAutoScrollFrame(v: typeof selectionAutoScrollFrame) { selectionAutoScrollFrame = v; },
    get selectionContainsClientPoint() { return selectionContainsClientPoint; },
    get selectionModelRect() { return selectionModelRect; },
    get setDocumentState() { return chromeUi.setDocumentState; },
    get setDraftStatus() { return setDraftStatus; },
    get setGrammarCheckEnabled() { return setGrammarCheckEnabled; },
    get setObjectWrap() { return setObjectWrap; },
    get setReviewMode() { return setReviewMode; },
    get setRibbonCollapsed() { return setRibbonCollapsed; },
    get setRunningContext() { return setRunningContext; },
    get setShowingChanges() { return setShowingChanges; },
    get setSpellCheckEnabled() { return setSpellCheckEnabled; },
    get setStatus() { return setStatus; },
    get setZoom() { return setZoom; },
    get setZoomMode() { return setZoomMode; },
    get settings() { return settings; }, set settings(v: typeof settings) { settings = v; },
    get settingsBtn() { return chromeFileUi.settingsBtn; },
    get shapeDrawMode() { return shapeDrawMode; },
    get shapeFillBtn() { return shapeFillBtn; },
    get shapeOutlineBtn() { return shapeOutlineBtn; },
    get sharedRestoreRefusal() { return sharedRestoreRefusal; }, get sharedHistory() { return sharedHistory; },
    get showChange() { return showChange; },
    get showContextMenu() { return showContextMenu; },
    get showDraftRecovery() { return showDraftRecovery; },
    get showImePreedit() { return showImePreedit; },
    get showReviewInlineCard() { return showReviewInlineCard; },
    get showVersionPreview() { return showVersionPreview; },
    get showingChanges() { return showingChanges; }, set showingChanges(v: typeof showingChanges) { showingChanges = v; },
    get shrinkFontBtn() { return homeUi.shrinkFontBtn; },
    get snapContextFor() { return snapContextFor; },
    get spacingMenuControl() { return spacingMenuControl; },
    get spellCheckToggle() { return spellCheckToggle; },
    get spellChecker() { return spellChecker; },
    get splitCellBtn() { return tablePanelUi.splitCellBtn; },
    get splitCellCancel() { return splitCellUi.splitCellCancel; },
    get splitCellClose() { return splitCellUi.splitCellClose; },
    get splitCellColumns() { return splitCellUi.splitCellColumns; },
    get splitCellConfirm() { return splitCellUi.splitCellConfirm; },
    get splitCellDialog() { return splitCellUi.splitCellDialog; },
    get splitCellRows() { return splitCellUi.splitCellRows; },
    get startCollaboration() { return startCollaboration; },
    get startDrafts() { return startDrafts; },
    get startObjectMove() { return startObjectMove; },
    get statusChannel() { return footerUi.statusChannel; },
    get statusEl() { return footerUi.statusEl; },
    get stepFontSize() { return stepFontSize; },
    get stepZoom() { return stepZoom; },
    get styleAdvanced() { return styleAdvanced; },
    get stylesMenu() { return stylesMenu; },
    get stylesMenuInput() { return stylesMenuInput; },
    get stylesPopover() { return stylesPopover; },
    get stylesTrigger() { return stylesTrigger; },
    get subBtn() { return homeUi.subBtn; },
    get suggestAcrossParagraphs() { return suggestAcrossParagraphs; },
    get suggestingBannerEdit() { return bannersUi.suggestingBannerEdit; },
    get superBtn() { return homeUi.superBtn; },
    get syncActiveReviewCommentToCaret() { return syncActiveReviewCommentToCaret; },
    get syncRibbonTabStops() { return ribbonTabsUi.syncRibbonTabStops; },
    get syncSelectionToCellRange() { return syncSelectionToCellRange; },
    get syncStylesGalleryActive() { return syncStylesGalleryActive; },
    get tabStopsDialog() { return tabStopsDialog; },
    get tableAlign() { return tablePropsUi.tableAlign; },
    get tableBtn() { return tablePanelUi.tableBtn; },
    get tableCaption() { return tablePropsUi.tableCaption; },
    get tableCellMargin() { return tablePropsUi.tableCellMargin; },
    get tableCellSpacing() { return tablePropsUi.tableCellSpacing; },
    get tableChrome() { return tableChrome; },
    get tableColumnWidth() { return tablePropsUi.tableColumnWidth; },
    get tableColumnWidthNote() { return tablePropsUi.tableColumnWidthNote; },
    get tableDescription() { return tablePropsUi.tableDescription; },
    get tableFixedLayout() { return tablePropsUi.tableFixedLayout; },
    get tableFmtMenu() { return tablePanelUi.tableFmtMenu; },
    get tableFormula() { return tablePropsUi.tableFormula; },
    get tableFormulaApply() { return tablePropsUi.tableFormulaApply; },
    get tableGutter() { return tableGutter; },
    get tableHeaderRow() { return tablePropsUi.tableHeaderRow; },
    get tableIndent() { return tablePropsUi.tableIndent; },
    get tablePopover() { return tablePopover; },
    get tablePropertiesBtn() { return tablePanelUi.tablePropertiesBtn; },
    get tablePropertiesContext() { return tablePropsUi.tablePropertiesContext; },
    get tablePropertiesPanel() { return tablePropsUi.tablePropertiesPanel; },
    get tableRange() { return tableRange; },
    get tableRibbon() { return tablePanelUi.tableRibbon; },
    get tableRowHeight() { return tablePropsUi.tableRowHeight; },
    get tableRowHeightRule() { return tablePropsUi.tableRowHeightRule; },
    get tableStyleBtn() { return tablePanelUi.tableStyleBtn; },
    get tableStyleMenu() { return tablePanelUi.tableStyleMenu; },
    get tableStylePopover() { return tableStylePopover; }, set tableStylePopover(v: typeof tableStylePopover) { tableStylePopover = v; },
    get tableToolCommands() { return tableToolCommands; },
    get tableWidth() { return tablePropsUi.tableWidth; },
    get takeDraftSnapshot() { return takeDraftSnapshot; },
    get textColorApplyBtn() { return homeUi.textColorApplyBtn; },
    get textColorBar() { return homeUi.textColorBar; },
    get textColorCaret() { return homeUi.textColorCaret; },
    get textColorInput() { return homeUi.textColorInput; },
    get textColorMenu() { return homeUi.textColorMenu; },
    get textColorPopover() { return textColorPopover; },
    get tocCommands() { return tocCommands; },
    get tocEntryTargetAt() { return tocEntryTargetAt; },
    get toggleAbout() { return toggleAbout; },
    get toggleChecklistCommand() { return toggleChecklistCommand; },
    get toggleFormCheckboxAt() { return toggleFormCheckboxAt; },
    get toggleFormat() { return toggleFormat; },
    get toggleObjectInspector() { return toggleObjectInspector; },
    get toggleOutline() { return toggleOutline; },
    get toggleParagraphProperties() { return toggleParagraphProperties; },
    get toggleReview() { return toggleReview; }, get displaceReview() { return displaceReview; }, get restoreReview() { return restoreReview; },
    get toggleShortcutsReference() { return toggleShortcutsReference; },
    get toggleShowChanges() { return toggleShowChanges; },
    get toggleSplitCellDialog() { return toggleSplitCellDialog; },
    get toggleTableProperties() { return toggleTableProperties; },
    get touchSelection() { return touchSelection; },
    get traverseObjects() { return traverseObjects; },
    get typingSession() { return typingSession; }, set typingSession(v: typeof typingSession) { typingSession = v; },
    get typingSessionActive() { return typingSessionActive; }, set typingSessionActive(v: typeof typingSessionActive) { typingSessionActive = v; },
    get typingSessionForKey() { return typingSessionForKey; },
    get underlineColorInput() { return homeUi.underlineColorInput; },
    get underlineMenu() { return homeUi.underlineMenu; },
    get underlineMenuBtn() { return homeUi.underlineMenuBtn; },
    get updateImePreedit() { return updateImePreedit; },
    get updateObjectContextBar() { return updateObjectContextBar; },
    get updateObjectMove() { return updateObjectMove; },
    get updateObjectSelectionState() { return updateObjectSelectionState; },
    get updatePageNumber() { return footerUi.updatePageNumber; },
    get updatePageWindow() { return updatePageWindow; },
    get updateReviewControls() { return updateReviewControls; },
    get updateRibbonOverflow() { return updateRibbonOverflow; },
    get updateRunningMarker() { return updateRunningMarker; },
    get updateStats() { return footerUi.updateStats; },
    get updateStyleFromSelection() { return updateStyleFromSelection; },
    get updateToolbar() { return updateToolbar; },
    get versionHistory() { return versionHistory; },
    get versionPreviewHome() { return versionPreviewHome; }, set versionPreviewHome(v: typeof versionPreviewHome) { versionPreviewHome = v; },
    get verticalGoal() { return verticalGoal; },
    get viewZoom() { return viewZoom; },
    get viewingBannerEdit() { return bannersUi.viewingBannerEdit; },
    get viewportEl() { return viewportUi.viewportEl; },
    get watermarkBtn() { return layoutUi.watermarkBtn; },
    get zoomEl() { return footerUi.zoomEl; },
    get zoomFactor() { return zoomFactor; },
    get zoomMenu() { return zoomMenu; },
    get zoomMode() { return zoomMode; }, set zoomMode(v: typeof zoomMode) { zoomMode = v; },
  };
  // editor-context:end

  /** url → fetched or pending font bytes (persists across documents). */
  let fontCache!: Map<string, Uint8Array | Promise<Uint8Array>>;

  let footerUi!: ReturnType<typeof installFooterWiring>;
  let viewportUi!: ReturnType<typeof installViewportWiring>;
  let chromeFileUi!: ReturnType<typeof installDocumentChromeOpenWiring>;
  let chromeUi!: ReturnType<typeof installDocumentChromeWiring>;
  let homeUi!: ReturnType<typeof installPanelHomeWiring>;
  let selToolbarUi!: ReturnType<typeof installSelToolbarWiring>;
  let paraPropsUi!: ReturnType<typeof installParagraphPropertiesWiring>;
  let tablePanelUi!: ReturnType<typeof installPanelTableWiring>;
  let tablePropsUi!: ReturnType<typeof installTablePropertiesWiring>;
  let splitCellUi!: ReturnType<typeof installSplitCellDialogWiring>;
  let insertUi!: ReturnType<typeof installPanelInsertWiring>;
  let layoutUi!: ReturnType<typeof installPanelLayoutWiring>;
  let referencesUi!: ReturnType<typeof installPanelReferencesWiring>;
  let reviewUi!: ReturnType<typeof installPanelReviewWiring>;
  let viewUi!: ReturnType<typeof installPanelViewWiring>;
  let filePageUi!: ReturnType<typeof installPanelFileWiring>;
  let ribbonTabsUi!: ReturnType<typeof installRibbonTabsWiring>;
  let workareaUi!: ReturnType<typeof installWorkareaWiring>;
  let outlineUi!: ReturnType<typeof installOutlinePanelWiring>;
  let pagesPanelUi!: ReturnType<typeof installPagesPanelWiring>;
  let reviewSidebarUi!: ReturnType<typeof installReviewSidebarWiring>;
  let headerModeUi!: ReturnType<typeof installHeaderModeWiring>;
  let bannersUi!: ReturnType<typeof installReviewBannersWiring>;
  let linkChipUi!: ReturnType<typeof installLinkChipWiring>;
  const ZOOM_MIN = 0.25;
  const ZOOM_MAX = 5;
  let zoomFactor!: number;
  let zoomMode!: string;
  let clearFindParagraphCache!: FindApi["clearFindParagraphCache"];
  let findBtn!: FindApi["findBtn"];
  let findSession!: FindApi["findSession"];
  let openFind!: FindApi["openFind"];
  let ribbonViewCollapsed!: boolean;
  let buildStylesGallery!: RibbonApi["buildStylesGallery"];
  let confirmDiscardIfEdited!: RibbonApi["confirmDiscardIfEdited"];
  let confirmModal!: RibbonApi["confirmModal"];
  let copyBtn!: RibbonApi["copyBtn"];
  let createStyleFromSelection!: RibbonApi["createStyleFromSelection"];
  let currentParagraphStyleName!: RibbonApi["currentParagraphStyleName"];
  let cutBtn!: RibbonApi["cutBtn"];
  let pasteBtn!: RibbonApi["pasteBtn"];
  let reflectParagraphStyle!: RibbonApi["reflectParagraphStyle"];
  let renderStylesGallery!: RibbonApi["renderStylesGallery"];
  let replaceBtn!: RibbonApi["replaceBtn"];
  let ribbonBodyEl!: RibbonApi["ribbonBodyEl"];
  let ribbonOverflowBtn!: RibbonApi["ribbonOverflowBtn"];
  let ribbonOverflowMenu!: RibbonApi["ribbonOverflowMenu"];
  let scheduleRibbonOverflow!: RibbonApi["scheduleRibbonOverflow"];
  let setRibbonCollapsed!: RibbonApi["setRibbonCollapsed"];
  let stylesMenu!: RibbonApi["stylesMenu"];
  let stylesMenuInput!: RibbonApi["stylesMenuInput"];
  let stylesTrigger!: RibbonApi["stylesTrigger"];
  let syncStylesGalleryActive!: RibbonApi["syncStylesGalleryActive"];
  let updateRibbonOverflow!: RibbonApi["updateRibbonOverflow"];
  let updateStyleFromSelection!: RibbonApi["updateStyleFromSelection"];
  let viewZoom!: ReturnType<typeof createViewZoom>;
  // The host's grant, resolved once: a `readonly` embed is Viewing ON ARRIVAL,
  // not an Editing page with disabled buttons. See `capabilities.mjs`.
  let HOST_CAPS!: ReturnType<typeof hostCapabilities>;
  /** Whether this CONTAINER may ever change the document — the host's grant, not
   *  the review mode: a mode is reversible and explains itself, a grant is final
   *  and is composed away silently. */
  let containerCanEdit!: boolean;
  let HOST_MODE!: ReturnType<typeof editingModeFor>;
  /** The ROOM's grant — what THIS PARTICIPANT may do, as against what this container may. `session_access.mjs`. */
  let SESSION!: ReturnType<typeof sessionAccess>;
  /** Which chrome this container paints (`docs/126` phase 3), in both of its shapes:
   *  the container's own, and the same container with its editing chrome composed
   *  away. Resolved from the same URL the capability set came from, applied BEFORE
   *  first paint, and a different question from the capability set — a withheld
   *  region is a presentation decision, a withheld capability is a permission. */
  let HOST_CHROME!: ReturnType<typeof hostChrome>;
  /** Composes the chrome for the document on screen: the reading chrome whenever it
   *  cannot be edited, the container's own otherwise.
   *
   *  Two things mean that, asked as one question: `readOnlyReason` (the engine
   *  refusing the document, or a version preview standing in for it) and Viewing
   *  MODE. The mode was left out at first, on the reading that it is "not right
   *  now" rather than "never, for you" — but a reader in Viewing mode cannot change
   *  the document by any route, and a full ribbon over it is eight bands of controls
   *  every one of which refuses; Google Docs collapses its toolbar there for that
   *  reason. The mode control is in the footer's `status` region, which reading
   *  chrome keeps, so the way back is on screen throughout.
   *
   *  Leaving restores exactly what was there, the active ribbon tab included:
   *  `applyRegions` re-selects a band only when the one on screen is stranded, and
   *  reading chrome has no band to move to, so `aria-selected` is untouched.
   *  O(regions). */
  function reflectChrome() {
    applyRegions({
      body: {
        classList: { toggle: (name: string, on: boolean) => setRootClass("body", name, on, editorScope) },
        dataset: { set chromeWithheld(value: string) { setRootData("body", "chromeWithheld", value, editorScope); } },
      },
      root: { getElementById: (id) => ribbonTabsUi.ribbonTabs.find((tab) => tab.id === id) ?? null },
      regions: composedChrome(),
      selectBand: (band) => ribbonTabsUi.selectRibbonTab(band),
    });
  }
  /** The region set in force right now — the same object `reflectChrome` hands the
   *  stylesheet, so a gesture and a rule cannot disagree. O(1). */
  function composedChrome() {
    return !readOnlyReason && reviewMode !== "viewing" ? HOST_CHROME.editing : HOST_CHROME.reading;
  }
  /** Whether this container paints `region` at all.
   *
   *  THE GATE, and the reason there is one: `display: none` takes a thing off the
   *  screen without taking the GESTURE away. A withheld `objects` region that only
   *  hid the outline would leave a click still selecting the image and Delete still
   *  aimed at it — "present but unreachable" (`docs/99` §9.4). */
  function chromeShows(region: string) {
    return composedChrome().has(region);
  }
  /** The host contract (`docs/126` phase 2), built at the END of this file because
   *  its command registry cannot exist until everything below is declared, and
   *  declared HERE because the hooks that feed it are scattered up the file. Every
   *  hook is `hostSession?.`: a status published during boot is not reported, which
   *  is correct — no host has been handed the session yet. */
  let hostSession!: HostSession | null;
  let reviewMode!: string;
  let reviewTracking!: ReturnType<typeof createReviewTracking>;
  /** Why this DOCUMENT cannot be edited at all, or "" when it can be.
   *
   *  The engine answers this (`editingUnavailableReason`), and exactly one
   *  document in the product says anything: one too large to lay out whole, which
   *  the viewer opens one page-window at a time (`docs/113` §8.3/§8.7). Unlike
   *  Viewing mode — a choice the reader can reverse — this one cannot be switched
   *  off, which is why the mode buttons are disabled and the banner loses its
   *  "Switch to editing" escape. */
  let readOnlyReason!: string;
  let activeReviewCommentId!: string | null;

  // The "Show changes" markup preview (docs/93): renders struck deletions +
  // author-colored insertions + highlighted comments from the engine's markup
  // layout. A view toggle — it never changes the model or the caret. Reachable
  // from the View menu / palette (`view.showChanges`), and bound to the review
  // mode: Suggesting turns it on automatically, and a document that arrives with
  // tracked changes shows markup by default (review UX v2 Q1). The manual toggle
  // stays available in every mode.
  let showingChanges!: boolean;

  /** Mirrors `showingChanges` onto the document element (a `.showing-changes`
   *  body class + the View menu / palette pressed state) so the redline's on/off
   *  status is visible and discoverable, not a silent internal flag. */
  function reflectShowingChangesState() {
    setRootClass("body", "showing-changes", showingChanges, editorScope);
    reviewDisplay.reflect(); // the Display-for-review picker derives its mode from this
  }

  /** The single entry point for turning the markup preview on or off. Re-renders
   *  through the engine's markup vs. editing layout (`renderAll` → `setShowChanges`)
   *  only when the state actually changes, so callers can request a state
   *  idempotently (e.g. entering Suggesting when it is already on). */
  async function setShowingChanges(on: unknown) {
    const next = !!on;
    if (next === showingChanges) {
      reflectShowingChangesState();
      return;
    }
    showingChanges = next;
    reflectShowingChangesState();
    if (doc) await renderAll();
  }

  async function toggleShowChanges() {
    if (!doc) return;
    await setShowingChanges(!showingChanges);
  }

  /** Whether the open document currently carries any tracked revision, used to
   *  decide whether markup should be shown by default on open (Q1). */
  function documentHasTrackedChanges() {
    if (!doc) return false;
    try {
      return ((JSON.parse(doc.listRevisions()) as unknown[] | null) ?? []).length > 0;
    } catch {
      return false;
    }
  }
  let activeReviewItemId!: string | null;
  let reviewPopover!: HTMLElement | null;
  let reviewSidebarPreference!: boolean | null;
  let reviewComposerState!: ReviewComposerState | null;
  let reviewDeleteConfirmId!: string | null;
  let reviewMarginFrame!: number;
  // Sidebar virtualization (REVIEW-GAP-020). The full render (on content edit /
  // resize) computes every item's stacked document-scroll position once and keeps
  // it in `reviewLayout`; scrolling only re-windows that precomputed layout, never
  // re-parsing the review payload or rebuilding cards. `reviewCardCache` retains
  // each item's built DOM + measured height keyed by a content signature, so an
  // unchanged card is never rebuilt or re-measured, and only cards inside (or near)
  // the viewport are ever mounted into the DOM.
  let reviewLayout!: ReviewLayoutEntry[];
  // A caret→card index rebuilt each render: for every shown item, its card id and
  // the model anchor range (node + byte offsets) its text occupies, so a caret
  // landing in a commented or tracked-changed range can expand that exact card
  // (REVIEW-GAP-019 caret-driven expansion, for comments AND revisions).
  let reviewAnchorIndex!: ReviewAnchorIndexEntry[];
  let reviewCardCache!: Map<string, ReviewCardEntry>;
  // RC-12 / RC-11: the quoted anchor text per comment, and the comment being edited, outlive a card rebuild.
  let commentQuotes!: ReturnType<typeof createCommentQuotes>;
  let commentEdit!: ReturnType<typeof createCommentEditState>;
  let reviewWindowFrame!: number;
  // Pixels above and below the viewport to keep mounted, so a scroll reveals an
  // already-present card instead of a blank gap before the next frame mounts it.
  const REVIEW_WINDOW_OVERSCAN = 800;
  // The responsive ladder — both rungs, the `phone-mode` class and the soft
  // keyboard's inset — is `phone_chrome.mjs` (docs/148). Crossing a rung swaps
  // the layout SHAPE, so it needs a re-render, not a repaint.
  let phoneChrome!: ReturnType<typeof createPhoneChrome>;
  /** True while the review surface should render as a bottom sheet (HF-088). */
  const reviewSheetMode = () => phoneChrome.reviewSheet();

  /** Reads the typed comment/revision review data (docs/81 REVIEW-GAP-022's
   *  `listComments`/`listRevisions`), shaped like the legacy combined
   *  `reviewSummary()` payload so `summary.comments`/`summary.revisions` call
   *  sites are unchanged. Prefer `doc.listComments()`/`doc.listRevisions()`
   *  directly when only one of the two is needed. */
  function readReviewData(doc: WasmDocument): ReviewData {
    let comments: ReviewMarginData[] = [];
    let revisions: ReviewMarginData[] = [];
    try { comments = JSON.parse(doc.listComments()) ?? []; } catch { comments = []; }
    try { revisions = JSON.parse(doc.listRevisions()) ?? []; } catch { revisions = []; }
    return { comments, revisions };
  }

  /** Revision kinds that are real, visitable changes despite carrying no text. */
  const REVIEW_TEXTLESS_KINDS = new Set([
    "formatting",
    "paragraph_format",
    "paragraph_mark_insertion",
    "paragraph_mark_deletion",
  ]);

  /** Where a paragraph-level revision is drawn (docs/108 Decision 4).
   *
   *  A paragraph mark revision is a pilcrow-sized marker at the end of the
   *  paragraph, where the mark is. A paragraph formatting change is a bar in the
   *  margin beside the whole paragraph, one per page it spans — Word's "changed
   *  lines" bar — because the change applies to the paragraph, not to a span of
   *  its text. Returns flat `[page, x, y, w, h]` rects in twips, like the engine's
   *  own rect calls. */
  // Per-paint memo for `paragraphColumnStart`: `pageSetupSections` walks every
  // paragraph, and a heavily reviewed document can carry a formatting change on
  // most of them. Reset at the start of each marker paint.
  let reviewColumnStartMemo!: Map<string, number>;
  let paragraphRevisionRects!: ReviewMarginApi["paragraphRevisionRects"];
  let reviewRangeClientRect!: ReviewMarginApi["reviewRangeClientRect"];
  let revisionRange!: ReviewMarginApi["revisionRange"];
  let scheduleReviewMarginRender!: ReviewMarginApi["scheduleReviewMarginRender"];
  let setReviewMode!: ReviewMarginApi["setReviewMode"];
  let updateReviewControls!: ReviewMarginApi["updateReviewControls"];
  let reviewDisplay!: ReturnType<typeof createReviewDisplay>;
  let noteCommands!: ReturnType<typeof createNoteCommands>;
  let viewText!: ReturnType<typeof createViewTextExtras>;

  // The engine `render_page(i, dpi)` rasterizes at `dpi` device px per inch
  // (device_px = twip / 1440 * dpi). We render at 96·zoom·backingDpr() for a crisp
  // result on HiDPI screens (the DPR factor is capped — see MAX_BACKING_DPR), then
  // present at the logical page size (the wrap's CSS box) via the canvas element.
  const BASE_DPI = 96;

  /** Cap on the devicePixelRatio factor for the raster *backing store*. Was 1.5,
   * which on a Retina display rasterized at 1.5x and stretched by 1.33x — read as
   * "pixelated". The memory it bought is no longer needed (#566/#570, and canvases
   * mount only near the viewport). Capped so a dpr-3 phone does not pay 4x for an
   * invisible gain. Logical page size is dpr-independent: never moves a hit-test. */
  const MAX_BACKING_DPR = 2;

  /** The clamped devicePixelRatio used only for the raster backing store. */
  function backingDpr() {
    return Math.min(window.devicePixelRatio || 1, MAX_BACKING_DPR);
  }

  /** The currently open document handle (or null). Kept so a zoom change re-renders. */
  let doc!: WasmDocument | null;
  /** F6 / Shift+F6 between the window's regions (`region_focus.mjs`); early, because the registry reads it. */
  let regionCycle!: ReturnType<typeof createRegionCycle>;
  /** The shared session's byte pipe, or `null` in the standalone mode (`152` §2a). */
  let collab!: CollabTransport | null;
  let remotePresence!: CollabShell["presence"];
  let strip!: CollabShell["strip"];
  let recovery!: CollabShell["recovery"];
  let startCollaboration!: CollabShell["start"];
  let collabFeatureCommands!: CollabShell["commands"];
  let leaveSharedDocument!: CollabShell["beforeReplace"];
  let sharedRestoreRefusal!: CollabShell["restoreRefusal"];
  let sharedHistory!: CollabShell["sharedHistory"];

  /** Arrivals paint one at a time: two must not interleave two `renderAll()`s. */
  let arrivalPaint!: Promise<unknown>;
  /** Measures the rest of a document that opened on a prefix (`docs/116` §7). */
  let backgroundMeasure!: ReturnType<typeof createBackgroundMeasure> | null;
  /** Monotonic token so a slow render from a previous file/zoom is discarded. */
  let renderToken!: number;
  /** Per-page DOM records: { pageNumber (1-based), wrap, overlay, canvas, wTwip,
   * hTwip, visible }. `wrap` (the sheet box) and `overlay` (caret/selection layer)
   * always exist and are sized from the page geometry; `canvas` is the live raster
   * that is mounted only for pages in/near the viewport (virtualized — see
   * `observePages`) and is `null` for off-screen pages. `visible` mirrors the
   * IntersectionObserver so repaints know whether a live canvas exists. */
  let pages!: PageRecord[];
  /** The document's insertion point as model anchors — a range when `anchor` and
   * `focus` differ, a caret when they coincide. `focus` trails the pointer.
   *
   * `null` means "no document is open", NOT "the user has not clicked yet": Word
   * and Google Docs give an open document a live insertion point at the start of
   * the body, which is why Insert ▸ Picture / Symbol / Field never ask you to
   * click first. `openBytes` seeds this from the engine's own `firstPosition()`
   * for exactly that reason. */
  let selection!: ModelSelection | null; // { anchor: {node, offset}, focus: {node, offset} }
  /** The position `openBytes` seeded the insertion point at, or `null` once the
   * user has taken ownership of the caret. While it is set AND the selection still
   * sits exactly on it, the caret is "implicit": every command acts on it, but the
   * blinking caret is not painted and Find still searches from the top.
   *
   * The paint suppression is not cosmetic. `.overlay .caret` animates
   * unconditionally (style.css) and the editor's keydown handler drops every key
   * unless `#pages` holds focus (`eventTargetsEditor`), so painting a cursor on a
   * document nobody has focused yet would advertise a caret that silently swallows
   * typing.
   *
   * Recording the position rather than a bare flag means any selection MOVE — a
   * click, a Find hit, Select All, arrow keys — makes the caret explicit for free.
   * The three places that clear it outright are the ones where a deliberate action
   * can land back ON the seed and must still show a caret: focusing the surface,
   * navigating from the outline, and applying an edit. */
  let implicitCaretAt!: ModelPoint | null; // { node, offset } | null

  /** Whether `selection` is still the untouched load-time default caret. */
  function caretIsImplicit() {
    if (!implicitCaretAt || !selection) return false;
    const { anchor, focus } = selection;
    return (
      anchor.node === implicitCaretAt.node &&
      anchor.offset === implicitCaretAt.offset &&
      focus.node === implicitCaretAt.node &&
      focus.offset === implicitCaretAt.offset
    );
  }
  /** Current object selection (docs/85 §3.2 `Selection::Object`): a drawing/image/
   * text box selected as a unit, distinct from the text caret/range in `selection`.
   * `mode` is the interaction-grammar state (§4): "selected" shows the outline +
   * handles; "editing" is inside a container object's content. `null` = no object
   * selected. `selection` still holds a caret at the object's surrounding-text
   * anchor so a two-step Escape can collapse back to it. */
  let objectSelection!: ObjectSelection | null; // { node, kind, mode: "selected" | "editing" } | null
  /** Active object resize drag (docs/85 §5.3): a handle drag that previews as host
   * chrome and commits ONE `SetExtent` op on release. `null` when not resizing. */
  /** Active image-crop session — the Word/Docs-style direct-manipulation crop: the
   * selected image shows crop handles + a dimmed overlay of the region being cut,
   * dragged live and committed as ONE `SetImageCrop` op on Enter / click-away.
   * `{ node, box:[x,y,w,h twips], crop:{l,t,r,b fractions}, handleDrag }` or null. */
  let objectCropSession!: ObjectCropSession | null;
  /** Active floating-object move drag (docs/85 §5.3): a body drag that previews an
   * outline and commits ONE `SetAnchor` (position) on release. `null` when idle. */
  let objectMoveDrag!: ObjectMoveDrag | null;
  /** Current table-cell selection overlay, separate from text ranges. */
  // The table CELL SELECTION (`docs/141` D-3). One rectangle, `{ anchorNode,
  // focusNode }`, for every shape of table selection there is — a drag, a row, a
  // column, the whole table — because three degenerate rectangles and a real one
  // are one type, not two (`table_range.mjs`).
  let tableRange!: ReturnType<typeof createTableRange>;
  let dragging!: boolean;
  /** Primary-pointer gesture retained until pointerup so link activation is
   * suppressed after a drag/Shift extension. */
  let pointerGesture!: PointerGesture | null;
  let selectionAutoScrollFrame!: number;
  let chromeRefreshFrame!: number;
  let chromeRefreshStats!: boolean;
  let chromeRefreshOutline!: boolean;
  let chromeRefreshA11y!: boolean;
  /** The model-derived link currently represented by the host-owned link chip. */
  let activeLink!: PointerLink | null;
  /** The PDF commands (`pdf_commands.mjs`), set by the file-open module. */
  let pdfCommands!: ReturnType<typeof createPdfCommands> | null;
  /** The open band's commands (`editor_header_footer.mjs`), set by that module. */
  let headerFooterBand!: HeaderFooterApi["headerFooterBand"] | null;
  /** Armed run formatting for typing at a collapsed caret (e.g. click Bold with no
   *  selection → next typed characters are bold). `null` when nothing is armed; else
   *  a subset of { bold, italic, underline, strike } → boolean. Cleared whenever the
   *  caret moves for any reason other than the typing that consumes it. */
  let pendingFormat!: PendingFormat | null;
  /** The open document's filename, for the Save download. */
  let currentName!: string;
  // The registered format the current document was opened as; the default target
  // for Save (so an opened .odt saves back as .odt), and the basis for offering the
  // other registered exporters.
  let currentSourceFormat!: string;
  /** Honest local-file lifecycle shown beside the title. Misty Docs does not claim
   * cloud persistence: a mutation is Edited until the user downloads a copy. */
  /** True while an IME composition is active on the canvas editor surface. */
  let composingText!: boolean;
  /** Host gesture identity for history coalescing. The engine also validates exact
   * caret continuity, so this id is permission to merge, never the sole criterion. */
  let typingSession!: number;
  let typingSessionActive!: boolean;
  let lastTypingAt!: number;
  const TYPING_PAUSE_MS = 1000;
  let EDITOR_KEYBOARD_PLATFORM!: ReturnType<typeof keyboardPlatform>;

  function focusEditorSurface() {
    // Never steal the keyboard from a modal. Repaints and deferred edit results
    // both call this, and either can land while a dialog is open; the dialog's
    // focus trap would then be fighting the editor for the caret.
    if (modalIsOpen()) return;
    // Focus the editable proxy, not `#pages`. Both are treated as the editor
    // surface by `eventTargetsEditor`, so the existing document-level handlers are
    // unaffected — but only a focused *editable* element raises the soft keyboard
    // and delivers composition events (docs/105 UX-001).
    const target = viewportUi.editorTextInputEl ?? viewportUi.pagesEl;
    target.focus({ preventScroll: true });
    positionEditorTextInput();
  }

  /** Moves the editable proxy to the caret. An IME candidate window and the iOS
   *  autocorrect bar anchor to the focused element's box, so a proxy parked
   *  off-screen would put the candidate list somewhere the user is not looking.
   *  Viewport coordinates, because the proxy is `position: fixed` and must not
   *  re-parent as pages mount and unmount under virtualization. */
  function positionEditorTextInput(focus: ModelPoint | undefined = selection?.focus) {
    if (!viewportUi.editorTextInputEl) return;
    if (!doc || !focus) return;
    const flat = doc.caretRect(focus.node, focus.offset);
    if (!flat || flat.length < 5) return;
    const [pageNumber, x, y, , h] = flat;
    const page = pages[pageNumber - 1];
    if (!page) return;
    // `pages[]` holds page RECORDS, not elements — the sheet element is
    // `page.wrap`, and `scaleOf` already measures it, so reuse that rect rather
    // than taking a second one.
    const { rect, sx, sy } = scaleOf(page);
    viewportUi.editorTextInputEl.style.left = `${rect.left + x * sx}px`;
    viewportUi.editorTextInputEl.style.top = `${rect.top + y * sy}px`;
    viewportUi.editorTextInputEl.style.height = `${Math.max(1, h * sy)}px`;
  }

  function resetPointerGesture() {
    pointerGesture = null;
    dragging = false;
    if (selectionAutoScrollFrame) cancelAnimationFrame(selectionAutoScrollFrame);
    selectionAutoScrollFrame = 0;
  }

  function isInteractiveChromeTarget(target: EventTarget | null) {
    if (!(target instanceof Element)) return false;
    // The editable proxy IS the editor surface. It must be excluded before the
    // selector below, which matches bare `textarea` — otherwise the proxy
    // classifies itself as chrome and every composition event is rejected.
    if (viewportUi.editorTextInputEl && target === viewportUi.editorTextInputEl) return false;
    return !!target.closest(
      "input, select, textarea, button, [contenteditable='true'], .context-menu, .settings-panel, .cmd-overlay, .find-panel, .link-chip",
    );
  }

  /** True when focus is anywhere on the editing surface — either the paint
   *  surface itself or the editable proxy that now owns text input. Several call
   *  sites used `document.activeElement === pagesEl` as shorthand for this; that
   *  shorthand became wrong the moment the proxy started taking focus. */
  function editorSurfaceHasFocus() {
    const active = document.activeElement;
    return active === viewportUi.pagesEl || (!!viewportUi.editorTextInputEl && active === viewportUi.editorTextInputEl);
  }

  function eventTargetsEditor(event: Event) {
    // A container with no `caret` region has no keyboard surface on the document
    // either: arrows, typing and copy all funnel through this one predicate. A
    // selection nobody can see that Shift+Arrow still extends and ⌘C still copies
    // is the same "present but unreachable" failure in the opposite coat.
    if (!chromeShows("caret")) return false;
    const active = document.activeElement;
    return (
      event.target === viewportUi.pagesEl ||
      viewportUi.pagesEl.contains(event.target as Node | null) ||
      editorSurfaceHasFocus() ||
      // The editable proxy (docs/105 UX-001) is the editor surface too. `#pages`
      // stays valid so anything that focuses it directly — including the browser
      // suite — behaves exactly as before.
      (!!viewportUi.editorTextInputEl && (event.target === viewportUi.editorTextInputEl || active === viewportUi.editorTextInputEl))
    );
  }

  function clientPointEvent(clientX: number, clientY: number) {
    return { clientX, clientY };
  }

  let statusClearTimer!: number;

  function setStatus(text: string, kind = "", { timeout = 0 }: { timeout?: number } = {}) {
    clearTimeout(statusClearTimer);
    statusClearTimer = 0;
    footerUi.statusEl.textContent = text;
    footerUi.statusEl.className = statusClassName(kind);
    footerUi.statusChannel.publish(text, kind);
    // The host contract listening on the one feedback channel: a refusal a person
    // sees must also be a refusal a host can hear, or an embedding host re-issues
    // it forever (`docs/126` phase 2).
    hostSession?.noteStatus(text, kind);
    if (text && timeout > 0) {
      statusClearTimer = window.setTimeout(() => {
        footerUi.statusEl.textContent = "";
        footerUi.statusEl.className = "status";
        statusClearTimer = 0;
      }, timeout);
    }
  }

  function clearObjectStatus() {
    if (isObjectSelectionStatus(footerUi.statusEl.textContent)) setStatus("");
  }

  function scheduleChromeRefresh({ stats = false, outline = false, a11y = false }: { stats?: boolean; outline?: boolean; a11y?: boolean } = {}) {
    chromeRefreshStats ||= stats;
    chromeRefreshOutline ||= outline;
    // The off-screen accessibility tree mirrors document structure, so it is
    // rebuilt on the same content-changed triggers as the outline.
    chromeRefreshA11y ||= a11y || outline;
    if (chromeRefreshFrame) return;
    chromeRefreshFrame = requestAnimationFrame(() => {
      chromeRefreshFrame = 0;
      const refreshStats = chromeRefreshStats;
      const refreshOutline = chromeRefreshOutline;
      const refreshA11y = chromeRefreshA11y;
      chromeRefreshStats = false;
      chromeRefreshOutline = false;
      chromeRefreshA11y = false;
      if (refreshStats) footerUi.updateStats();
      if (refreshOutline) buildOutline();
      if (refreshA11y) buildAccessibilityTree();
    });
  }

  /** Measures the rest of a document that opened on a prefix, between frames.
   *
   *  A document past the engine's open budget opens on a measured PREFIX
   *  (`docs/116` §7): the pages it shows are real, there are just fewer of them
   *  than the document has. Left there, the page count would stay wrong forever
   *  and the end of the document would be unreachable — so the rest is measured
   *  from idle time, on a budget the ticker adapts to this machine.
   *
   *  `doc` is captured rather than read: opening another document frees the
   *  wrapper these ticks would call, and a tick that survives that crosses into
   *  freed memory. The capture plus the identity check is what makes a late tick
   *  a no-op instead of a "null pointer passed to rust". */
  function armBackgroundMeasure() {
    backgroundMeasure?.stop();
    backgroundMeasure = null;
    const measuring = doc;
    if (!measuring || measuring.pageCountIsExact) return;
    backgroundMeasure = createBackgroundMeasure({
      extend: (blocks) => doc !== measuring || measuring.extendMeasures(blocks),
      // Progress moves the ESTIMATE, which is one string; the page set is not
      // rebuilt for it. Rebuilding on every tick would put a whole-document
      // `renderAll` between the ticks this exists to keep small — the jank it
      // was written to avoid — and would do it repeatedly for a scroll height
      // nobody is looking at yet, since the `~` already says the end of the
      // document is not there.
      onProgress: () => {
        if (doc === measuring) footerUi.updatePageNumber();
      },
      // Once. The count is now exact, so the page set is rebuilt to match and
      // every page of the document becomes reachable.
      onDone: () => {
        if (doc !== measuring) return;
        void renderAll().then(() => {
          if (doc === measuring) footerUi.updatePageNumber();
        });
      },
      // `requestIdleCallback` is the right scheduler and Safari does not have
      // it; a timeout is the fallback that keeps the yield rather than the
      // priority. Either way the tick runs BETWEEN frames, which is the point.
      schedule: (run) =>
        typeof requestIdleCallback === "function"
          ? requestIdleCallback(run, { timeout: 500 })
          : setTimeout(run, 0),
      now: () => performance.now(),
    });
    backgroundMeasure.start();
  }

  let boot!: FileOpenApi["boot"];
  let newBlankDocument!: FileOpenApi["newBlankDocument"];
  let openBytes!: FileOpenApi["openBytes"];

  // Provision the host-owned named families in one bounded batch/repagination,
  // then fetch only the script fallbacks this document's uncovered code points
  // require. Network failures do not block opening: the target-bundled
  // metric-compatible faces remain available.
  let fontState!: FontState;
  let ensureGlyphCoverage!: FontsApi["ensureGlyphCoverage"];
  let provisionFonts!: FontsApi["provisionFonts"];
  let materializedPages!: PaintApi["materializedPages"];
  let pageIndexOfWrap!: PaintApi["pageIndexOfWrap"];
  let paintPageCanvas!: PaintApi["paintPageCanvas"];
  let paintPagesInView!: PaintApi["paintPagesInView"];
  let releasePageCanvas!: PaintApi["releasePageCanvas"];
  let updatePageWindow!: PaintApi["updatePageWindow"];
  let virtualPageRect!: PaintApi["virtualPageRect"];
  /** The current page stack + scroll mapping (`buildPageBand`), or null. */
  let pageBandModel!: ReturnType<typeof buildPageBand> | null;
  /** The `.page-band` element holding the materialized sheets, or null. */
  let bandEl!: HTMLDivElement | null;
  /** What a page's document-space top is shifted by to place it in the band;
   *  always 0 while the document fits under `MAX_SCROLL_PX`. */
  let bandOffset!: number;
  /** The band's top in the scroller's own scroll coordinates (the ruler and the
   *  viewport padding sit above it). Measured once per render, not per scroll. */
  let bandTopInScroller!: number;
  /** The materialized page range, inclusive; `last < first` means none. The
   *  Pages navigator keeps its own, because it windows separately. */
  let pageWindow!: PageWindow;
  async function renderAll() {
    if (!doc) return;
    // Keep the engine's render layout in sync with the "Show changes" toggle: a
    // fresh markup layout when on (so a preview reflects the latest document), the
    // live editing layout when off. Caret/selection always use the editing layout.
    doc.setShowChanges(showingChanges);
    clearFindParagraphCache();
    const token = ++renderToken;
    if (zoomMode !== "custom") zoomFactor = computeFitZoom(zoomMode);
    const zoom = zoomFactor;
    updateZoomDisplay();
    // Logical CSS px per twip at this zoom — independent of devicePixelRatio, so
    // the page box geometry (hence scroll height and hit-test scale) is stable.
    const cssPerTwip = (BASE_DPI * zoom) / TWIPS_PER_INCH;
    // The width feed (`docs/151` §6.2). AFTER the zoom, which the measure depends
    // on; BEFORE `pageCount`, which in reflow it decides. O(1) unless the
    // quantised width actually moved — `reflow_view.mjs` says why.
    const reflowing = reflowView.sync(cssPerTwip);
    const count = doc.pageCount;

    // Build the replacement page set off-DOM and publish it atomically. NO sheet
    // elements are created here — only the page records and the band geometry
    // they imply. Sheets, overlays and raster canvases are materialized for the
    // pages near the viewport by `updatePageWindow`, so neither the node count
    // nor the scroll height depends on how long the document is.
    const nextPages: PageRecord[] = [];
    const sizes: { widthTwip: number; heightTwip: number }[] = [];
    const renderingStatus =
      `Rendering ${count} page${count === 1 ? "" : "s"} at ${Math.round(zoom * 100)}%…`;
    footerUi.statusChannel.progress(renderingStatus); // background progress: never over the reader's message

    for (let i = 0; i < count; i++) {
      if (token !== renderToken) return;

      // The page box in twips — the domain of hit-testing and selection geometry,
      // and the source of the sheet's CSS size, so the page holds its space
      // whether or not it currently has a sheet at all.
      const size = doc.pageSize(i);
      const wTwip = size.widthTwip;
      const hTwip = size.heightTwip;
      size.free();
      sizes.push({ widthTwip: wTwip, heightTwip: hTwip });
      nextPages.push({
        pageNumber: i + 1,
        wrap: null,
        overlay: null,
        canvas: null,
        wTwip,
        hTwip,
        visible: false,
      });
    }

    if (token !== renderToken) return;
    pages = nextPages;
    pageBandModel = buildPageBand(sizes, cssPerTwip, pageBandPitch(reflowing));
    // Publish the sheet's rendered width so the stylesheet can size the review
    // gutter against the space that is ACTUALLY spare. CSS cannot know this —
    // it depends on paper size and zoom — and a gutter reserved from space that
    // does not exist pushes the page off the side of the window (docs/64).
    if (count > 0) {
      viewportUi.viewportEl.style.setProperty("--page-width", `${pageBandModel.widths[0]}px`);
    }
    bandEl = document.createElement("div");
    bandEl.className = "page-band";
    bandEl.style.width = `${pageBandModel.width}px`;
    bandEl.style.height = `${pageBandModel.height}px`;
    pageWindow = { first: 0, last: -1 };
    bandOffset = 0;
    viewportUi.pagesEl.replaceChildren(rulerView.element, bandEl); // sits above the pages, same width
    rulerView.build();
    // Measured after the band is in the document and before any sheet is placed:
    // the ruler and the viewport's padding sit above the band, and the mapping
    // between scroll space and document space is band-local.
    bandTopInScroller =
      bandEl.getBoundingClientRect().top - viewportUi.viewportEl.getBoundingClientRect().top + viewportUi.viewportEl.scrollTop;
    updatePageWindow({ force: true }); // materialize the sheets around the viewport
    paintPagesInView(); // paint what is on screen now; the observer handles scroll
    // The page set was replaced, so host chrome attached to the old wraps no
    // longer exists. Running-content identity remains model-owned; reconstruct
    // only its visual band from that retained context at the new geometry.
    if (runningEditBand) drawRunningBands(runningEditBand);
    drawSelection(); // re-place any existing selection at the new zoom
    if (token === renderToken) {
      // The progress above painted only if nobody held the line, so what a command
      // just told the reader survives the render ("Footnote added" did not, when the
      // font upgrade repainted). Clearing our own text hands the line back to any
      // standing condition, e.g. "no dictionary for this document's language".
      if (footerUi.statusEl.textContent === renderingStatus) setStatus(spellChecker.statusNote());
      footerUi.updateStats();
      pagesPanelView.build();
    }
  }
  let anchorAt!: SelectionApi["anchorAt"];
  let clearOverlays!: SelectionApi["clearOverlays"];
  let currentStoryKey!: SelectionApi["currentStoryKey"];
  let paintReviewMarkers!: SelectionApi["paintReviewMarkers"];
  let pointInsideObject!: SelectionApi["pointInsideObject"];
  let pointToTwip!: SelectionApi["pointToTwip"];
  let syncActiveReviewCommentToCaret!: SelectionApi["syncActiveReviewCommentToCaret"];
  let toggleFormCheckboxAt!: SelectionApi["toggleFormCheckboxAt"];
  /** twip → CSS px scale for a page, from the wrap's live on-screen size, so it
   *  tracks the render under any zoom / DPR / CSS scaling. */
  function scaleOf(page: { wrap?: HTMLElement | null; overlay?: HTMLElement | null; pageNumber?: number; wTwip?: number; hTwip?: number }) {
    // Measured from the sheet when there is one — so hit-test/selection geometry
    // holds even when the page's raster canvas is virtualized away — and computed
    // from the band otherwise. The two agree: the computed rect is precisely
    // where `materializePage` would put the sheet. What this buys is that a
    // question about a page nowhere near the viewport (a comment's anchor, a find
    // match 20,000 pages down) has an answer instead of throwing.
    const rect = (page.wrap ? page.wrap.getBoundingClientRect() : virtualPageRect((page.pageNumber ?? 1) - 1)) as DOMRect;
    return { rect, sx: rect.width / (page.wTwip ?? 1), sy: rect.height / (page.hTwip ?? 1) };
  }
  let drawSelection!: ProofingApi["drawSelection"];
  let paintOverlayLayer!: ProofingApi["paintOverlayLayer"];
  let proofing!: ProofingApi["proofing"];
  let replaceMisspelling!: ProofingApi["replaceMisspelling"];
  let setGrammarCheckEnabled!: ProofingApi["setGrammarCheckEnabled"];
  let setSpellCheckEnabled!: ProofingApi["setSpellCheckEnabled"];
  let spellChecker!: ProofingApi["spellChecker"];
  let OBJECT_CAPABILITY_KEYS!: ObjectsApi["OBJECT_CAPABILITY_KEYS"];
  let arrangeState!: ObjectsApi["arrangeState"];
  let cancelCrop!: ObjectsApi["cancelCrop"];
  let chartSurface!: ObjectsApi["chartSurface"];
  let climbOutOfGroup!: ObjectsApi["climbOutOfGroup"];
  let commitCrop!: ObjectsApi["commitCrop"];
  let cropKeyIo!: ObjectsApi["cropKeyIo"];
  let descendIntoSelectedGroup!: ObjectsApi["descendIntoSelectedGroup"];
  let descendSelectedGroup!: ObjectsApi["descendSelectedGroup"];
  let documentHasObjects!: ObjectsApi["documentHasObjects"];
  let enterCropMode!: ObjectsApi["enterCropMode"];
  let insertChartWithData!: ObjectsApi["insertChartWithData"];
  let keyboardObjectMove!: ObjectsApi["keyboardObjectMove"];
  let objectArrange!: ObjectsApi["objectArrange"];
  let objectCapabilities!: ObjectsApi["objectCapabilities"];
  let objectInspector!: ObjectsApi["objectInspector"];
  let objectPresence!: ObjectsApi["objectPresence"];
  let objectReference!: ObjectsApi["objectReference"];
  let objectResize!: ObjectsApi["objectResize"];
  let objectRotate!: ObjectsApi["objectRotate"];
  let objectTextDrag!: ObjectsApi["objectTextDrag"];
  let objectTextIo!: ObjectsApi["objectTextIo"];
  let paintObjectCrop!: ObjectsApi["paintObjectCrop"];
  let reflectShapeFormatState!: ObjectsApi["reflectShapeFormatState"];
  let refusedObjectDrag!: ObjectsApi["refusedObjectDrag"];
  let selectObject!: ObjectsApi["selectObject"];
  let selectedObjectContext!: ObjectsApi["selectedObjectContext"];
  let shapeDrawMode!: ObjectsApi["shapeDrawMode"];
  let toggleObjectInspector!: ObjectsApi["toggleObjectInspector"];
  let traverseObjects!: ObjectsApi["traverseObjects"];
  let updateObjectContextBar!: ObjectsApi["updateObjectContextBar"];
  let updateObjectSelectionState!: ObjectsApi["updateObjectSelectionState"];
  let blockedFromPageSetup!: HeaderFooterApi["blockedFromPageSetup"];
  let deleteSelectedObject!: HeaderFooterApi["deleteSelectedObject"];
  let drawRunningBands!: HeaderFooterApi["drawRunningBands"];
  let editRunningContent!: HeaderFooterApi["editRunningContent"];
  let exitRunningEdit!: HeaderFooterApi["exitRunningEdit"];
  let hideRunningMarker!: HeaderFooterApi["hideRunningMarker"];
  let insertNote!: HeaderFooterApi["insertNote"];
  let pageInView!: HeaderFooterApi["pageInView"];
  let runningBandAt!: HeaderFooterApi["runningBandAt"];
  let runningEditPageOrView!: HeaderFooterApi["runningEditPageOrView"];
  let setObjectWrap!: HeaderFooterApi["setObjectWrap"];
  let setRunningContext!: HeaderFooterApi["setRunningContext"];
  let updateRunningMarker!: HeaderFooterApi["updateRunningMarker"];
  // Word, Docs, OnlyOffice and LibreOffice all treat this as an editing CONTEXT
  // SWITCH — double-click into the band, edit in place with the body
  // de-emphasised, leave with Esc or a click in the body — never a modal dialog
  // and never a document mutation in itself (docs/85 §10.2).
  //
  // There is no sub-document address behind it: `runningHitTest` answers with an
  // ordinary NodeId + offset, and the edit ops already resolve a position in
  // whichever surface owns it, so editing a header is ordinary text editing with a
  // different caret position. This state exists only to drive the chrome and to
  // know what Esc should do.
  let runningEditBand!: string | null; // "header" | "footer" | null
  /** The 1-based page whose band is open — the other half of the editing context. */
  let runningEditPage!: number | null;
  let cancelObjectMove!: ObjectMovesApi["cancelObjectMove"];
  let clearSnapGuides!: ObjectMovesApi["clearSnapGuides"];
  let enterObjectEditMode!: ObjectMovesApi["enterObjectEditMode"];
  let finishObjectMove!: ObjectMovesApi["finishObjectMove"];
  let insideGroupSelection!: ObjectMovesApi["insideGroupSelection"];
  let nudgeSelectedObject!: ObjectMovesApi["nudgeSelectedObject"];
  let objectEditBlocked!: ObjectMovesApi["objectEditBlocked"];
  let openAltTextDialog!: ObjectMovesApi["openAltTextDialog"];
  let paintSnapGuides!: ObjectMovesApi["paintSnapGuides"];
  let snapContextFor!: ObjectMovesApi["snapContextFor"];
  let startObjectMove!: ObjectMovesApi["startObjectMove"];
  let updateObjectMove!: ObjectMovesApi["updateObjectMove"];
  let hideImePreedit!: OverlayPaintApi["hideImePreedit"];
  let navigateToAnchor!: OverlayPaintApi["navigateToAnchor"];
  let paintChecklistMarkers!: OverlayPaintApi["paintChecklistMarkers"];
  let paintSelection!: OverlayPaintApi["paintSelection"];
  let showImePreedit!: OverlayPaintApi["showImePreedit"];
  let updateImePreedit!: OverlayPaintApi["updateImePreedit"];
  /** Places one flat `[page, x, y, w, h]` twip rect as a `kind` box on its page,
   *  converting twips → CSS px with that page's live scale. */
  function place(flat: Int32Array | number[], kind: string) {
    if (flat.length < 5) return null;
    const [pageNumber, x, y, w, h] = flat;
    const page = pages[pageNumber - 1];
    // No sheet means the page is outside the window: nothing on screen to mark.
    // A caller that must SHOW what it places scrolls there first
    // (`scrollModelRectIntoView`), which materializes the page and repaints.
    if (!page?.overlay) return null;
    const { sx, sy } = scaleOf(page);
    const el = document.createElement("div");
    el.className = kind;
    el.style.left = `${x * sx}px`;
    el.style.top = `${y * sy}px`;
    el.style.width = `${Math.max(w * sx, kind === "caret" ? 2 : 0)}px`;
    el.style.height = `${Math.max(h * sy, kind === "caret" ? 2 : 0)}px`; // a turned-cell caret is a bar across the line
    page.overlay.appendChild(el);
    return el;
  }
  let copySelection!: PointerApi["copySelection"];
  let cycleReviewMode!: PointerApi["cycleReviewMode"];
  let followTocEntry!: PointerApi["followTocEntry"];
  let hideLinkChip!: PointerApi["hideLinkChip"];
  let linkAt!: PointerApi["linkAt"];
  let pageFromEvent!: PointerApi["pageFromEvent"];
  let pointerHover!: PointerApi["pointerHover"];
  let syncSelectionToCellRange!: PointerApi["syncSelectionToCellRange"];
  let tableChrome!: PointerApi["tableChrome"];
  let tableGutter!: PointerApi["tableGutter"];
  let tocEntryTargetAt!: PointerApi["tocEntryTargetAt"];
  let touchSelection!: PointerApi["touchSelection"];
  function pageFromClientPoint(clientX: number, clientY: number) {
    const target = document.elementFromPoint(clientX, clientY);
    const direct = target ? pageFromEvent({ target } as unknown as Event) : null;
    if (direct) return direct;
    if (!pages.length) return null;

    // Only the materialized pages: the page nearest a pointer is on screen by
    // construction, and walking 25,556 records per pointer event is not.
    let best: PageRecord | null = null;
    let bestDistance = Infinity;
    for (let i = pageWindow.first; i <= pageWindow.last; i++) {
      const page = pages[i];
      if (!page?.wrap) continue;
      const rect = page.wrap.getBoundingClientRect();
      const dx = clientX < rect.left ? rect.left - clientX : clientX > rect.right ? clientX - rect.right : 0;
      const dy = clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
      const dist = dx * dx + dy * dy;
      if (dist < bestDistance) {
        bestDistance = dist;
        best = page;
      }
    }
    return best;
  }
  let buildContextCommands!: ContextMenuApi["buildContextCommands"];
  let caretTableColumn!: ContextMenuApi["caretTableColumn"];
  let contextAt!: ContextMenuApi["contextAt"];
  let decideContextRevision!: ContextMenuApi["decideContextRevision"];
  let editorContextMenu!: ContextMenuApi["editorContextMenu"];
  let objectContextAtEvent!: ContextMenuApi["objectContextAtEvent"];
  let objectContextMenuHost!: ContextMenuApi["objectContextMenuHost"];
  let plainTableInfo!: ContextMenuApi["plainTableInfo"];
  let reviewContextAt!: ContextMenuApi["reviewContextAt"];
  let selectTableContext!: ContextMenuApi["selectTableContext"];
  let selectionContainsClientPoint!: ContextMenuApi["selectionContainsClientPoint"];
  let tableToolCommands!: ContextMenuApi["tableToolCommands"];
  let foldView!: MenuRenderApi["foldView"];
  let reflowView!: MenuRenderApi["reflowView"];
  let showContextMenu!: MenuRenderApi["showContextMenu"];
  // ---- Horizontal ruler ---------------------------------------------------------
  // The strip itself lives in `ruler.mjs`. It is bound to the live `doc`,
  // `selection`, `pages` and `pageBandModel` through getters rather than values,
  // because all four are replaced wholesale when a document is opened or
  // re-paginated, and a ruler holding a stale one draws the wrong page.
  let rulerView!: ReturnType<typeof createRuler>;

  /** The ruler's second surface. `setTabStop`, `moveTabStop` and `removeTabStop`
   *  had exactly two call sites in the product, both inside `ruler.mjs`, so tab
   *  stops were a one-surface capability at every width (`docs/105` UX-004) — the
   *  phone rung is only where that became visible, because a ruler showing 0-3in
   *  of an 8.5in page is 24px of a 844px screen spent on a control nobody drags
   *  with a finger. Word has had this dialog for thirty years; `docs/148` §9
   *  item 7 is the row that asked for it. */
  let tabStopsDialog!: ReturnType<typeof createTabStopsDialog>;

  let styleAdvanced!: ReturnType<typeof createStyleAdvanced>;
  let listAdvanced!: ReturnType<typeof createListAdvanced>;
  let paragraphAdvanced!: ReturnType<typeof createParagraphAdvanced>;
  let fontAdvanced!: ReturnType<typeof createFontAdvanced>;

  // ---- Editing (keys → semantic edits through the WASM choke point) ------------

  /** Device DPI the pages are rastered at (HiDPI-crisp, DPR-capped for memory). */
  function currentDpi() {
    return BASE_DPI * zoomFactor * backingDpr();
  }

  /** Whether the selection currently spans any text (a real range vs a caret). */
  function hasRange() {
    return (
      selection &&
      (selection.anchor.node !== selection.focus.node || selection.anchor.offset !== selection.focus.offset)
    );
  }

  let BREAK_IO!: CommandSurfacesApi["BREAK_IO"];
  let INSERT_SURFACE!: CommandSurfacesApi["INSERT_SURFACE"];
  let LAYOUT_SURFACE!: CommandSurfacesApi["LAYOUT_SURFACE"];
  let REFERENCE_SURFACE!: CommandSurfacesApi["REFERENCE_SURFACE"];
  let REVIEW_SURFACE!: CommandSurfacesApi["REVIEW_SURFACE"];
  let insertCommandEnabled!: CommandSurfacesApi["insertCommandEnabled"];
  let referenceObjectMenuRows!: CommandSurfacesApi["referenceObjectMenuRows"];
  let reviewCommentActions!: CommandSurfacesApi["reviewCommentActions"];
  let ribbonSurfaceEnabled!: CommandSurfacesApi["ribbonSurfaceEnabled"];
  let ribbonSurfaceReason!: CommandSurfacesApi["ribbonSurfaceReason"];
  let contentControls!: FormsApi["contentControls"];
  let formRoles!: FormsApi["formRoles"];
  let repaintPage!: ScrollApi["repaintPage"];
  let scrollCaretIntoView!: ScrollApi["scrollCaretIntoView"];
  let scrollFindMatchIntoView!: ScrollApi["scrollFindMatchIntoView"];
  let scrollModelRectIntoView!: ScrollApi["scrollModelRectIntoView"];
  let scrollOverlayIntoView!: ScrollApi["scrollOverlayIntoView"];
  let scrollReviewSelectionIntoView!: ScrollApi["scrollReviewSelectionIntoView"];
  let selectionModelRect!: ScrollApi["selectionModelRect"];
  let documentIsDirty!: DirtyApi["documentIsDirty"];
  let markDocumentSaved!: DirtyApi["markDocumentSaved"];
  let noteDocumentEdited!: DirtyApi["noteDocumentEdited"];
  let resetDirtyTracking!: DirtyApi["resetDirtyTracking"];
  let currentRevision!: number;
  let revisionUnreadable!: boolean;
  // A third axis, and the only one that is not about editing: a document restored
  // from a crash draft — or from a version in the timeline (`docs/139` §8.5 step
  // 7) — has never been written out ANYWHERE. Its revision starts at the open-time
  // baseline and its name matches, so both axes above would call it clean — which
  // would re-arm, one level up, exactly the data loss the draft exists to prevent.
  // Both restores set it for the same reason, which is why it is one flag and not
  // two. Cleared by the same two places that clear the others.
  let restoredFromDraft!: boolean;
  /** How many documents this tab has opened.
   *
   *  `currentRevision` restarts at 0 for each one, so it identifies a document's
   *  STATE but not the document — and a cache keyed on it alone silently survives
   *  an open. That is not hypothetical: the contents-entry cache, keyed on the
   *  revision, answered "this document has no table of contents" for a TOC
   *  document, because the demo opened before it had already asked at revision 0.
   *  Paired with the revision, this makes the key identify both. */
  let documentEpoch!: number;
  /** A token that changes whenever the document changes OR is replaced. */
  function documentVersion() {
    return `${documentEpoch}:${currentRevision}`;
  }
  let applyEditResult!: EditPipelineApi["applyEditResult"];
  let blockUntrackedInSuggesting!: EditPipelineApi["blockUntrackedInSuggesting"];
  let breakTypingSession!: EditPipelineApi["breakTypingSession"];
  let paintArrival!: EditPipelineApi["paintArrival"];
  let typingSessionForKey!: EditPipelineApi["typingSessionForKey"];
  let imageText!: EditPipelineApi["imageText"];
  let prepareImageTextEdit!: EditPipelineApi["prepareImageTextEdit"];
  /** True (after showing the read-only status message and returning focus to the
   *  canvas) if Viewing mode should block a document mutation. Viewing is fully
   *  read-only — no Operation reaches apply (docs/68 §"Suggesting mode") — so
   *  every mutation path (typing, deletion, paste, toolbar formatting, table
   *  ops, and comment/revision decisions) fails closed here rather than
   *  depending on any individual command or menu item being disabled
   *  (REVIEW-GAP-014). Navigation, selection, scroll, and copy are not
   *  mutations and are unaffected. */
  function blockMutationInViewing() {
    if (reviewMode !== "viewing") return false;
    // "Switch to Editing" is advice the reader can act on — unless the document
    // itself cannot be edited, in which case it is a wrong instruction. One
    // policy function decides, so this and the engine-refusal path cannot drift
    // (`docs/113` §8.3).
    setStatus(mutationBlockedMessage({ editingUnavailableReason: readOnlyReason }), "error");
    focusEditorSurface();
    return true;
  }
  /** Runs an edit thunk and applies its result; unsupported edits are ignored.
   *  `gate: true` marks a mutation that has no tracked-revision representation
   *  (yet, or ever, per REVIEW-GAP-009's structural backlog): it is blocked
   *  outright in Suggesting mode rather than silently applying untracked.
   *
   *  Returns whether the edit actually landed, so a caller chaining several edits
   *  can stop instead of continuing against a document that never changed. */
  async function runEdit(thunk: () => EditResult, { typing = false, text = false, gate = false, keepView = false, keepSelection = false }: { typing?: boolean; text?: boolean; gate?: boolean; keepView?: boolean; keepSelection?: boolean } = {}) {
    if (blockMutationInViewing()) return false;
    if (!typing) breakTypingSession();
    if (gate && blockUntrackedInSuggesting()) return false;
    if (typing || text) { const ready = prepareImageTextEdit(); if (ready !== true && !(await ready)) return false; } let res: EditResult;
    try {
      res = thunk();
    } catch (err) {
      if (typing) breakTypingSession();
      console.warn("edit ignored:", (err as { message?: unknown } | null)?.message ?? err);
      // The engine's error names (Unsupported, CrossParagraph, …) are internal
      // vocabulary, not user-facing text — a bounded, generic message is enough
      // to stop this from reading as "nothing happened" (docs/67, "Error/
      // reporting UX": never silently do nothing).
      //
      // A refused undo or redo is the one case the generic sentence actively
      // misdescribes: nothing about the *selection* is wrong, the history step
      // simply no longer applies to this document. `apply_group` now restores
      // the pre-edit document and pushes the entry back before returning, so the
      // honest thing to say is that nothing changed (HF-045).
      setStatus(editRefusalMessage(err, { editingUnavailableReason: readOnlyReason, routeRefusal: SESSION.sentenceFor }), "error");
      return false;
    }
    await applyEditResult(res, { keepView, keepSelection });
    return true;
  }
  let navCaret!: CaretNavApi["navCaret"];
  let verticalGoal!: CaretNavApi["verticalGoal"];
  let NO_TABLE_STYLE!: FormattingApi["NO_TABLE_STYLE"];
  let UNDERLINE_STYLE_LABELS!: FormattingApi["UNDERLINE_STYLE_LABELS"];
  let caretFormatState!: FormattingApi["caretFormatState"];
  let editSelectionLink!: FormattingApi["editSelectionLink"];
  let formatToggleButtons!: FormattingApi["formatToggleButtons"];
  let formatToggleCache!: FormattingApi["formatToggleCache"];
  let hexToRgb!: FormattingApi["hexToRgb"];
  let populateTableStyles!: FormattingApi["populateTableStyles"];
  let reflectFontFamily!: FormattingApi["reflectFontFamily"];
  let reflectUnderlineControl!: FormattingApi["reflectUnderlineControl"];
  let selectionFormat!: FormattingApi["selectionFormat"];
  let suggestAcrossParagraphs!: FormattingApi["suggestAcrossParagraphs"];
  let toggleFormat!: FormattingApi["toggleFormat"];
  /** The current selection endpoints as `[sNode, sOff, eNode, eOff]`, or null. */
  function selEndpoints(): [string, number, string, number] | null {
    if (!selection) return null;
    const { anchor, focus } = selection;
    return [anchor.node, anchor.offset, focus.node, focus.offset];
  }
  async function runToolbarEdit(thunk: (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult, { allowInSuggesting = false, paragraphLevel = false }: { allowInSuggesting?: boolean; paragraphLevel?: boolean } = {}) {
    if (blockMutationInViewing()) return;
    breakTypingSession();
    if (!allowInSuggesting && blockUntrackedInSuggesting({ paragraphLevel })) return; await prepareImageTextEdit();
    const ends = selEndpoints();
    if (!ends) return;
    let res: EditResult;
    try {
      res = thunk(...ends);
    } catch (err) {
      console.warn("edit ignored:", (err as { message?: unknown } | null)?.message ?? err);
      setStatus(editRefusalMessage(err, { editingUnavailableReason: readOnlyReason, routeRefusal: SESSION.sentenceFor }), "error");
      return;
    }
    const dirty = res.dirtyPages;
    const newCount = res.pageCount;
    const revision = readRevision(res);
    res.free();
    noteDocumentEdited(revision);
    if (newCount !== pages.length) await renderAll();
    else {
      for (const i of dirty) repaintPage(i);
      drawSelection();
    }
    scheduleChromeRefresh({ outline: true });
  }
  /** Reflects an authored font family without restricting imported documents to
   * the toolbar's starter list. The temporary option is presentation-only: the
   * renderer's physical substitution/fallback family is never written back as the
   * document's requested font. */
  let currentFontFamily!: string;
  let currentUnderlineStyle!: string;
  let currentUnderlineColor!: string;
  let currentUnderlineMixed!: boolean;
  /** The compact bar, assigned once its dependencies exist (bottom of the file).
   *  Declared here because `updateToolbar` runs before that point and reflecting
   *  alignment into an uninitialised `const` would be a temporal-dead-zone throw
   *  rather than a no-op. */
  let compactToolbarUi!: ReturnType<typeof createCompactToolbar> | null;

  /** Reflects the selection in the toolbar: active states + which controls are
   *  enabled (run controls need a text range; paragraph controls need a caret). */
  function updateToolbar() { fontAdvanced.reflect();
    strip.reflect();
    const hasSel = !!selection;
    const range = hasRange();
    const runState = selectionFormat();

    // B/I/U/S work with a range (format it) or a collapsed caret (arm it for typing),
    // so they are enabled whenever there is any selection. Pressed state: a range
    // reflects its uniform run format; a caret reflects the armed format (if any) over
    // the format new typing would inherit.
    const caretFmt = !range && hasSel ? caretFormatState() : null;
    for (const key of ["bold", "italic", "underline", "strike"] as const) {
      homeUi.fmtButtons[key].disabled = !hasSel;
      const mixed = range && runState?.[`${key}State`] === 2;
      const pressed = range
        ? runState && runState[key]
        : (pendingFormat?.[key] ?? (caretFmt ? caretFmt[key] : false));
      const state = mixed ? "mixed" : String(!!pressed);
      // Every surface that toggles this format, not just the ribbon. The floating
      // bar sits directly over the selection — it is the one the user is looking
      // at — and reading neutral over already-bold text made clicking B remove
      // bold instead of applying it, with no pressed state announced either.
      for (const button of formatToggleButtons(key)) button.setAttribute("aria-pressed", state);
    }
    // Run controls work with a range (apply) or a caret (arm for typing), so they are
    // enabled whenever there is a selection.
    for (const el of homeUi.runControls) el.disabled = !hasSel;
    for (const el of homeUi.paraControls) el.disabled = !hasSel;
    // Style cards are rebuilt as the offered set changes, so they cannot live in the
    // static `paraControls` list — but they must still refuse honestly rather than being
    // clickable buttons that do nothing (§10, "never a dead control").
    (stylesTrigger as HTMLButtonElement).disabled = !hasSel;
    stylesTrigger.title = hasSel ? "Paragraph style" : "Place the caret in a paragraph to apply a style";

    const align = hasSel && doc ? doc.alignmentAt(selection!.focus.node, selection!.focus.offset) : "start";
    for (const [key, btn] of Object.entries(homeUi.alignBtns)) {
      btn.setAttribute("aria-pressed", String(key === align));
    }
    // The compact bar carries ONE align control, Docs-style, so it reports the
    // caret's alignment through its icon rather than through four pressed states.
    compactToolbarUi?.reflectAlign(align);

    // Reflect the current run styling (size / font / color / super-sub) — over a
    // selection, or what a collapsed caret inherits (so it's "picked up" on click,
    // not only when text is selected).
    let size = "";
    let font = "";
    let sup = false;
    let sub = false;
    let sizeMixed = false;
    let fontMixed = false;
    let colorMixed = false;
    let highlight = "none";
    let highlightMixed = false;
    let underlineStyle = "single";
    let underlineColor = "";
    let underlineStyleMixed = false;
    let underlineColorMixed = false;
    let verticalAlignMixed = false;
    if (doc && hasSel) {
      const rs = range
        ? doc.selectionRunStyle(
            selection!.anchor.node,
            selection!.anchor.offset,
            selection!.focus.node,
            selection!.focus.offset,
          )
        : doc.caretRunStyle(selection!.focus.node, selection!.focus.offset);
      if (rs.sizePoints) size = String(rs.sizePoints);
      sizeMixed = rs.sizeMixed;
      font = rs.font;
      fontMixed = rs.fontMixed;
      if (rs.color) homeUi.textColorInput.value = rs.color;
      colorMixed = rs.colorMixed;
      highlight = rs.highlight || "none";
      highlightMixed = rs.highlightMixed;
      underlineStyle = rs.underlineStyle || "single";
      underlineStyleMixed = rs.underlineStyleMixed;
      underlineColor = rs.underlineColor || "";
      underlineColorMixed = rs.underlineColorMixed;
      sup = rs.superscript;
      sub = rs.subscript;
      verticalAlignMixed = rs.verticalAlignMixed;
      rs.free();
    }
    // An armed (pending) run format overrides the inherited value in the display.
    if (pendingFormat) {
      if (pendingFormat.sizeHalfPoints != null) size = String(pendingFormat.sizeHalfPoints / 2);
      if (pendingFormat.font != null) font = pendingFormat.font;
      if (pendingFormat.color) homeUi.textColorInput.value = pendingFormat.color;
      if (pendingFormat.highlight != null) highlight = pendingFormat.highlight;
      if (pendingFormat.underlineStyle != null) underlineStyle = pendingFormat.underlineStyle;
      if (pendingFormat.underlineColor != null) underlineColor = pendingFormat.underlineColor;
      if (pendingFormat.vertAlign != null) {
        sup = pendingFormat.vertAlign === "super";
        sub = pendingFormat.vertAlign === "sub";
      }
      sizeMixed = false;
      fontMixed = false;
      colorMixed = false;
      highlightMixed = false;
      underlineStyleMixed = false;
      underlineColorMixed = false;
      verticalAlignMixed = false;
    }
    homeUi.fontSizeSel.value = size;
    homeUi.fontSizeSel.placeholder = sizeMixed ? "Mixed" : "Size";
    homeUi.fontSizeSel.closest(".ctl")?.classList.toggle("is-mixed", sizeMixed);
    reflectFontFamily(fontMixed ? "" : font);
    homeUi.fontFamilyBtn.closest(".ctl")?.classList.toggle("is-mixed", fontMixed);
    homeUi.textColorCaret.closest(".ctl")?.classList.toggle("is-mixed", colorMixed);
    reflectTextColorSwatch(colorMixed ? null : (homeUi.textColorInput.value || null));
    homeUi.highlightCaret.closest(".ctl")?.classList.toggle("is-mixed", highlightMixed);
    reflectHighlightSwatch(highlightMixed ? null : highlight);
    const underlineToggleMixed = homeUi.fmtButtons.underline.getAttribute("aria-pressed") === "mixed";
    const underlineOn = homeUi.fmtButtons.underline.getAttribute("aria-pressed") === "true";
    reflectUnderlineControl(
      underlineStyleMixed ? "" : (underlineOn ? underlineStyle : "none"),
      underlineColorMixed ? "" : underlineColor,
      underlineToggleMixed || underlineStyleMixed || underlineColorMixed,
    );
    homeUi.superBtn.setAttribute("aria-pressed", verticalAlignMixed ? "mixed" : String(sup));
    homeUi.subBtn.setAttribute("aria-pressed", verticalAlignMixed ? "mixed" : String(sub));

    // Reflect the current paragraph style + spacing + list kind. The style at the
    // caret is a style the document is USING, so reflecting it also keeps it offered
    // by the gallery after the caret moves on (docs/115 §5.3).
    reflectParagraphStyle(hasSel && doc ? doc.paragraphStyleAt(selection!.focus.node) : "");
    if (hasSel && doc) reflectOpenPopovers();
    const listKind = hasSel && doc ? doc.listStyleAt(selection!.focus.node) : "";
    homeUi.bulletListBtn.setAttribute("aria-pressed", String(listKind === "bullet"));
    homeUi.numberedListBtn.setAttribute("aria-pressed", String(listKind === "numbered"));
    homeUi.checkListBtn.setAttribute("aria-pressed", String(listKind === "checklist"));
    // Restart/Continue numbering, each saying WHY when unavailable — the palette's own sentences.
    const numbering = listNumberingStates({ hasCaret: hasSel && !!doc, listKind, canContinue: () => doc!.canContinueList(selection!.focus.node) });
    reflectEnablement(homeUi.restartListBtn, numbering.restart, EDITOR_KEYBOARD_PLATFORM);
    reflectEnablement(homeUi.continueListBtn, numbering.continue, EDITOR_KEYBOARD_PLATFORM);
    // The contextual Table ribbon is enabled only inside a table; regular-grid
    // column commands stay unavailable on merged/spanned tables rather than
    // failing after the user clicks them. WITH A STATED REASON, from the same
    // catalogue entry the Table menu reads (`docs/141` TBL-03): the five
    // hand-written loops that used to live here set `disabled` and never touched
    // `title`, so a disabled Sort button still advertised "Sort rows ascending"
    // and the reader had no way to tell an unmet precondition from a broken build.
    // `title` is the only channel a disabled button has — it takes no focus and
    // fires no events — which is the argument `LAYOUT_SURFACE` above already makes.
    const inTable = Boolean(hasSel && doc && doc.inTable(selection!.focus.node));
    const tableInfo = inTable ? doc!.tableInfo(selection!.focus.node) : null;
    for (const { control, enabled, reasonKey } of tableBandStates(tablePanelUi.tableRibbon, {
      inTable,
      regular: tableInfo?.regular,
      rowHeightRule: tableInfo?.rowHeightRule,
      hasCellSelection: tableRange.mergeable(),
    })) {
      control.disabled = !enabled;
      control.title = enabled ? authoredTitle(control, EDITOR_KEYBOARD_PLATFORM) : t(reasonKey);
    }
    // The one band control with a DYNAMIC enabled title, so it is written after the
    // sweep above rather than fighting it.
    const activeTableStyle = inTable && tableInfo?.found ? (doc!.tableStyleAt?.(selection!.focus.node) || "") : "";
    if (activeTableStyle) tablePanelUi.tableStyleBtn.title = t("table.styleNamed", { name: activeTableStyle });
    tablePanelUi.tableContext.textContent = tableInfo?.found ? tableContextLabel(tableInfo) : "";
    followPropertiesTab(ed, !!tableInfo?.found, hasSel); // the tab follows the caret (D5)
    if (!tablePropsUi.tablePropertiesPanel.hidden) {
      if (!tableInfo?.found) toggleTableProperties(false);
      else reflectTableProperties(selection!.focus.node);
    }
    if (!paraPropsUi.paragraphPropertiesPanel.hidden) {
      if (!hasSel) toggleParagraphProperties(false);
      else reflectParagraphProperties();
    }
    tableInfo?.free();

    // The Insert ribbon takes its enablement from the shared INSERT_SURFACE
    // descriptors — the same rule the Insert menu and the palette use. Nothing
    // about Insert is decided here any more; a per-button rule written at this
    // spot is exactly how the ribbon drifted out of sync with the menu.
    // Home, View and Table name the commands their controls stand for (`109` UX-005).
  // The four tables below do the same for the tabs that were already declarative;
  // the argument, and why an unmatched selector is reported rather than swallowed,
  // is in `ribbon_faces.mjs`.
  const unstampedFaces = stampRibbonFaces(options.root.html);
  if (unstampedFaces.length) console.warn("ribbon faces with no control:", unstampedFaces.join(", "));

  for (const entry of INSERT_SURFACE) {
      const enabled = insertCommandEnabled(entry.command, { hasRange: Boolean(range) });
      for (const button of entry.buttons) reflectEnablement(button, { enabled, reasonKey: (INSERT_REASON_KEYS as Record<string, string>)[entry.requires] }, EDITOR_KEYBOARD_PLATFORM);
    }
    // Layout and References take their enablement from the same tables their
    // palette rows read, for the same reason: one rule, one place.
    for (const entry of [...LAYOUT_SURFACE, ...REFERENCE_SURFACE]) {
      const enabled = ribbonSurfaceEnabled(entry);
      const reason = ribbonSurfaceReason(entry);
      const entryButtons = "buttons" in entry && typeof entry.buttons === "function" ? entry.buttons() : [];
      for (const button of entryButtons) {
        if (!button) continue;
        (button as HTMLButtonElement).disabled = !enabled;
        // A disabled control has to SAY why. `title` is the only channel a
        // disabled button has (it takes no focus and fires no events), and the
        // authored title is the "missing" reason already, so only the transient
        // preconditions rewrite it.
        if (entry.requires !== "missing") {
          button.title = enabled ? authoredTitle(button, EDITOR_KEYBOARD_PLATFORM) : reason;
        }
        // A switch has to say which way it is set, whichever table declares it.
        if ("pressed" in entry && typeof entry.pressed === "function") button.setAttribute("aria-pressed", String(entry.pressed()));
      }
    }
    // Review: the whole band's sweep — its preconditions, its reasons, its pressed
    // states and the ROOM's grant — in `ribbon_surface.mjs` beside the Layout and
    // References one, with the rationale that used to sit here.
    reflectReviewSurface(REVIEW_SURFACE, { hasDoc: !!doc, hasRange: !!range, hasComment: !!activeReviewCommentId, refusalFor: (c) => SESSION.refusalFor(c), authoredTitle: (b) => authoredTitle(b, EDITOR_KEYBOARD_PLATFORM) });
    // AFTER the review sweep, because it decides whether Manage access is on screen
    // at all and that outranks whether the sweep enabled it. O(1) — every input is a
    // field read, so it costs nothing on the per-interaction path (`107` §4 B1).
    accessChrome.reflect();
    // The ¶ control owns both of its halves and its popover's five checkmarks, so
    // it reflects itself rather than being swept here: its state is the ENGINE's
    // `any`, not a local flag, and nothing else on the band knows how to read it.
    formattingMarks.reflect(); wordCount.reflect(); formRoles.reflect(); languageSelection?.reflect(); // HF-051: "x of y words"; RM-42: the text language
    // Ribbon: undo/redo/view controls need a document; the Table tab is contextual.
    homeUi.undoBtn.disabled = !doc || !doc.canUndo;
    homeUi.redoBtn.disabled = !doc || !doc.canRedo;
    const undoLabel = doc?.undoLabel || "";
    const redoLabel = doc?.redoLabel || "";
    // Through the seam: the boot sweep never sees these, so they stayed English.
    const undoName = undoLabel ? t("toolbar.undoNamed", { name: undoLabel }) : t("toolbar.undo");
    const redoName = redoLabel ? t("toolbar.redoNamed", { name: redoLabel }) : t("toolbar.redo");
    for (const [button, name] of [[homeUi.undoBtn, undoName], [homeUi.redoBtn, redoName]] as const) button.setAttribute("aria-label", name);
    // Reassigned on every sync, so they outlive the boot sweep (HF-025).
    homeUi.undoBtn.title = localizeShortcutText(`${undoName} (⌘Z)`, EDITOR_KEYBOARD_PLATFORM);
    homeUi.redoBtn.title = localizeShortcutText(`${redoName} (⌘⇧Z)`, EDITOR_KEYBOARD_PLATFORM);
    findBtn.disabled = replaceBtn.disabled = !doc;
    // The chord comes from the keymap, per platform (Replace is ⌘⇧H on a Mac), never from markup.
    for (const [button, id] of [[findBtn, "edit.find"], [replaceBtn, "edit.replace"]] as const) button.title = chordTitle(button.getAttribute("aria-label") ?? "", id, EDITOR_KEYBOARD_PLATFORM);
    // Clipboard buttons mirror the clipboard actions' own preconditions: copy/cut
    // need a range; paste needs a caret. The actions still fail closed in Viewing
    // mode, but the buttons also disable there so the affordance matches.
    copyBtn.disabled = !range;
    cutBtn.disabled = !range || reviewMode === "viewing";
    pasteBtn.disabled = !hasSel || !doc || reviewMode === "viewing";
    syncStylesGalleryActive();
    chromeFileUi.propertiesBtn.disabled = !doc;
    pageSetup.setEnabled(Boolean(doc));
    viewUi.viewOutlineBtn.disabled = !doc;
    viewUi.viewOutlineBtn.setAttribute("aria-pressed", String(!outlineUi.outlinePanel.hidden));
    viewUi.reviewBtn.disabled = !doc;
    viewUi.reviewBtn.setAttribute("aria-pressed", String(!reviewSidebarUi.reviewSidebar.hidden));
    workareaUi.railReview.disabled = !doc;
    workareaUi.railReview.setAttribute("aria-pressed", String(!reviewSidebarUi.reviewSidebar.hidden));
    viewZoom.setEnabled(!!doc);
    reflectEnablement(ribbonTabsUi.tabTable, { enabled: !!inTable, reasonKey: "table.reason.caretOutsideTable" }, EDITOR_KEYBOARD_PLATFORM);
    // The compact bar's Table group is contextual for the same reason this tab is.
    compactToolbarUi?.setTableContext(inTable);
    if (ribbonTabsUi.tabTable.disabled && ribbonTabsUi.tabTable.getAttribute("aria-selected") === "true") {
      ribbonTabsUi.selectRibbonTab("home");
    }
    if (!outlineUi.outlinePanel.hidden) reflectOutlineSelection();
  }
  /** Republishes the open document's styles. Paragraph properties ▸ Style gets the
   *  COMPLETE list — it plays the part of Word's Styles pane, and with the palette's
   *  `Style: <name>` rows it is what keeps every style in the stylesheet reachable now
   *  that the band offers a short list (docs/115 §5.5). */
  function populateStyles() {
    const styles = doc ? doc.listStyles() : [];
    paraPanelStylesSlice.set(editorScope, { options: styles.map((s): [string, string] => [s, styleDisplayName(s)]) });
    // The band's gallery offers the short list drawn from the same registry.
    buildStylesGallery(styles);
    scheduleRibbonOverflow();
  }
  let tableStylePopover!: ReturnType<typeof registerPopover>;
  let TWIPS_PER_POINT!: FormatPainterApi["TWIPS_PER_POINT"];
  let adjustIndentCommand!: FormatPainterApi["adjustIndentCommand"];
  let applyFontSize!: FormatPainterApi["applyFontSize"];
  let armFormatPainter!: FormatPainterApi["armFormatPainter"];
  let armOrApplyRun!: FormatPainterApi["armOrApplyRun"];
  let disarmFormatPainter!: FormatPainterApi["disarmFormatPainter"];
  let insertLineBreakAtSelection!: FormatPainterApi["insertLineBreakAtSelection"];
  let paintFormatFromGesture!: FormatPainterApi["paintFormatFromGesture"];
  let stylesPopover!: FormatPainterApi["stylesPopover"];
  let toggleChecklistCommand!: FormatPainterApi["toggleChecklistCommand"];
  // Single click captures the caret/selection's formatting and arms a one-shot
  // paint; the next document click (expanded to the clicked word) or drag receives
  // it, then it disarms. Double-click the brush locks it (sticky) so successive
  // targets keep receiving the format until Esc or another brush click. Formatting
  // is applied through the very same engine ops the toolbar's own Bold/color/…
  // controls use, so painted formatting is indistinguishable from hand-applied.
  let formatPainter!: FormatPainterState | null; // { fmt, sticky } while armed, else null
  let applyUnderlineStyle!: FontColorApi["applyUnderlineStyle"];
  let highlightPopover!: FontColorApi["highlightPopover"];
  let recentHighlights!: FontColorApi["recentHighlights"];
  let recentTextColors!: FontColorApi["recentTextColors"];
  let recordRecent!: FontColorApi["recordRecent"];
  let reflectHighlightSwatch!: FontColorApi["reflectHighlightSwatch"];
  let reflectTextColorSwatch!: FontColorApi["reflectTextColorSwatch"];
  let textColorPopover!: FontColorApi["textColorPopover"];
  let lastTextColor!: string;
  let lastHighlight!: string;
  let SHAPE_MENU_COLORS!: ShapeChromeApi["SHAPE_MENU_COLORS"];
  let labelledObjectMenuButton!: ShapeChromeApi["labelledObjectMenuButton"];
  let objectArrangeBtn!: ShapeChromeApi["objectArrangeBtn"];
  let objectPositionBtn!: ShapeChromeApi["objectPositionBtn"];
  let objectRotateBtn!: ShapeChromeApi["objectRotateBtn"];
  let reflectShapeSwatches!: ShapeChromeApi["reflectShapeSwatches"];
  let selectedShapeFormat!: ShapeChromeApi["selectedShapeFormat"];
  let shapeFillBtn!: ShapeChromeApi["shapeFillBtn"];
  let shapeOutlineBtn!: ShapeChromeApi["shapeOutlineBtn"];
  /** Applies a fill to the selected shape (`null` clears it). One undoable action,
   *  through the same gate every object edit uses. */
  function applyShapeFill(hex: string | null | undefined) {
    if (!objectSelection?.canFill || objectSelection.kind !== "shape") return;
    const node = objectSelection.node;
    runEdit(() => doc!.setShapeFill(node, hex ?? undefined), { gate: true });
    reflectShapeSwatches();
  }
  /** Applies an outline color and/or weight. Setting a weight on an unoutlined
   *  shape gives it Word's default black outline, so the weight is never a no-op. */
  function applyShapeOutline({ color, widthEmu }: { color?: string | null; widthEmu?: number | null }) {
    if (!objectSelection?.canStroke) return; // a shape's outline or a picture's border
    const node = objectSelection.node;
    // Pass only what was chosen. The engine inherits the rest from the outline the
    // shape already has — including the dash pattern and line ends no control here
    // can express, which a locally-rebuilt stroke would quietly discard.
    runEdit(() => doc!.setShapeOutline(node, color ?? undefined, widthEmu ?? undefined), {
      gate: true,
    });
    reflectShapeSwatches();
  }
  let applyChangeCase!: FontMenuApi["applyChangeCase"];
  let fontInventory!: FontMenuApi["fontInventory"];
  let reflectListGallery!: FontMenuApi["reflectListGallery"];
  let stepFontSize!: FontMenuApi["stepFontSize"];
  let applyListFormatCommand!: ShapeGalleryApi["applyListFormatCommand"];
  let openShapeGallery!: ShapeGalleryApi["openShapeGallery"];
  let spacingMenuControl!: ShapeGalleryApi["spacingMenuControl"];
  let applyHighlight!: ParagraphInspectorApi["applyHighlight"];
  let applyTextColor!: ParagraphInspectorApi["applyTextColor"];
  let reflectParagraphProperties!: ParagraphInspectorApi["reflectParagraphProperties"];
  let toggleParagraphProperties!: ParagraphInspectorApi["toggleParagraphProperties"];
  let tablePopover!: TableFormatApi["tablePopover"];
  /** Runs a `(node) => EditResult` edit on the caret's node, preserving the selection
   *  and repainting only the dirty pages (rebuild on a page-count change). Every
   *  current caller is a table/list structural mutation with no tracked-revision
   *  representation (REVIEW-GAP-009), so this always fails closed in Suggesting
   *  mode instead of silently applying untracked (REVIEW-GAP-004). */
  function runNodeEdit(thunk: (node: string) => EditResult) {
    if (!selection || !doc) return false;
    if (blockMutationInViewing()) return false;
    if (blockUntrackedInSuggesting()) return false;
    let res: EditResult;
    try {
      res = thunk(selection.focus.node);
    } catch (err) {
      console.warn("edit ignored:", (err as { message?: unknown } | null)?.message ?? err);
      // Through the SAME policy function `runEdit` uses (`docs/141` TBL-04). This
      // used to put `err.message` straight on the status line, so the facade's own
      // vocabulary reached the reader — a failed cell-border change could announce
      // "column width requires a regular table" — and none of it was localised.
      setStatus(editRefusalMessage(err, { editingUnavailableReason: readOnlyReason, routeRefusal: SESSION.sentenceFor }), "error");
      return false;
    }
    const dirty = res.dirtyPages;
    const newCount = res.pageCount;
    const revision = readRevision(res);
    res.free();
    noteDocumentEdited(revision);
    if (newCount !== pages.length) renderAll();
    else {
      for (const i of dirty) repaintPage(i);
      drawSelection();
    }
    scheduleChromeRefresh({ outline: true });
    return true;
  }
  let accessChrome!: DocToolsApi["accessChrome"];
  let comparePanel!: DocToolsApi["comparePanel"];
  let documentProtection!: DocToolsApi["documentProtection"];
  let formattingMarks!: DocToolsApi["formattingMarks"];
  let measurement!: DocToolsApi["measurement"];
  let redlineOf!: DocToolsApi["redlineOf"];
  let showChange!: DocToolsApi["showChange"];
  let wordCount!: DocToolsApi["wordCount"];
  let reflectTableProperties!: TablePropsApi["reflectTableProperties"];
  let toggleSplitCellDialog!: TablePropsApi["toggleSplitCellDialog"];
  let toggleTableProperties!: TablePropsApi["toggleTableProperties"];
  function buildAccessibilityTree() {
    renderAccessibilityMirror(doc, selection?.focus?.node ?? "", tableRange.gridRect(), (control) => runEdit(() => doc!.toggleFormCheckbox(control)), ed.scope);
  }

  let buildOutline!: OutlineApi["buildOutline"];
  let closeFlankingPanel!: OutlineApi["closeFlankingPanel"];
  let reanchorPageOverlays!: OutlineApi["reanchorPageOverlays"];
  let reflectOutlineSelection!: OutlineApi["reflectOutlineSelection"];
  let toggleOutline!: OutlineApi["toggleOutline"];
  let pagesPanelView!: ReturnType<typeof createPagesPanel>;

  /**
   * Timestamp for a review action. Author/initials are no longer read here:
   * they come from the WASM engine's active host identity (`doc.setActiveAuthor`,
   * kept in sync with the Identity settings below), so callers pass `undefined`
   * for those arguments and let the engine fall back to it.
   */
  function currentReviewTimestamp() {
    return { date: new Date().toISOString() };
  }

  let reviewFilter!: string;

  function focusReviewComment(comment: ReviewCommentRef | null | undefined, expand = true) {
    const anchor = comment?.anchor;
    if (!anchor?.node) return;
    reviewSidebarPreference = true;
    activeReviewCommentId = comment!.id;
    if (expand) activeReviewItemId = `comment:${comment!.id}`;
    selection = {
      anchor: { node: anchor.node, offset: Number(anchor.start) || 0 },
      focus: { node: anchor.node, offset: Number(anchor.end) || Number(anchor.start) || 0 },
    };
    drawSelection();
    focusEditorSurface();
    scrollReviewSelectionIntoView();
    scheduleReviewMarginRender();
  }

  function closeReviewPopover() {
    reviewPopover?.remove();
    reviewPopover = null;
    reviewComposerState = reviewComposerState?.draft?.trim() ? { ...reviewComposerState, isDraft: true } : null; // a draft survives Escape (REVIEW-05)
    scheduleReviewMarginRender();
  }

  let closeReviewInlineCard!: ReviewDecisionsApi["closeReviewInlineCard"];
  let decideAllReviewChanges!: ReviewDecisionsApi["decideAllReviewChanges"];
  let decideReviewAndAdvance!: ReviewDecisionsApi["decideReviewAndAdvance"];
  let decideReviewAtCaret!: ReviewDecisionsApi["decideReviewAtCaret"];
  let focusReviewRevision!: ReviewDecisionsApi["focusReviewRevision"];
  let navigateReview!: ReviewDecisionsApi["navigateReview"];
  let openReviewComposer!: ReviewDecisionsApi["openReviewComposer"];
  let reviewMoveEndButton!: ReviewDecisionsApi["reviewMoveEndButton"];
  let scheduleReviewInlineCardHide!: ReviewDecisionsApi["scheduleReviewInlineCardHide"];
  let showReviewInlineCard!: ReviewDecisionsApi["showReviewInlineCard"];
  let toggleReview!: ReviewDecisionsApi["toggleReview"];
  let displaceReview!: ReviewDecisionsApi["displaceReview"];
  let restoreReview!: ReviewDecisionsApi["restoreReview"];
  // Hovering (or clicking) a tracked-change marker on the canvas surfaces a
  // compact card — author, one-line change summary, ✔ Accept / ✗ Reject — the
  // Google-Docs suggestion affordance. A pinned card (opened by click) stays until
  // an outside pointerdown or Escape; a hover card follows the pointer and hides
  // shortly after it leaves both the marker and the card. Accept/Reject reuse the
  // same grouped/move-aware decision path as the sidebar and context menu.
  let reviewInlineCard!: HTMLElement | null;
  let cmdInput!: PaletteApi["cmdInput"];
  let cmdList!: PaletteApi["cmdList"];
  let cmdPalette!: PaletteApi["cmdPalette"];
  let editorCommands!: PaletteApi["editorCommands"];
  let searchTrigger!: PaletteApi["searchTrigger"];
  let buildCommands!: FilePageApi["buildCommands"];
  let closeAppMenu!: FilePageApi["closeAppMenu"];
  let renderFilePage!: FilePageApi["renderFilePage"];
  let bookmarkManager!: DialogsApi["bookmarkManager"];
  let buildShortcutsReference!: DialogsApi["buildShortcutsReference"];
  let dropCapDialog!: DialogsApi["dropCapDialog"];
  let insertFieldAtCaret!: DialogsApi["insertFieldAtCaret"];
  let insertImageFromBlob!: DialogsApi["insertImageFromBlob"];
  let insertImageFromFile!: DialogsApi["insertImageFromFile"];
  let insertShapeObject!: DialogsApi["insertShapeObject"];
  let insertTextBoxObject!: DialogsApi["insertTextBoxObject"];
  let openBookmarkManager!: DialogsApi["openBookmarkManager"];
  let openEmojiPicker!: DialogsApi["openEmojiPicker"];
  let openFieldDialog!: DialogsApi["openFieldDialog"];
  let openSymbolPicker!: DialogsApi["openSymbolPicker"];
  let pictureReplace!: DialogsApi["pictureReplace"];
  let referenceCommands!: DialogsApi["referenceCommands"];
  let tocCommands!: DialogsApi["tocCommands"];
  let toggleAbout!: DialogsApi["toggleAbout"];
  let toggleShortcutsReference!: DialogsApi["toggleShortcutsReference"];
  let openLinkDialog!: LinkDialogApi["openLinkDialog"];
  let openCmd!: PaletteUiApi["openCmd"];
  let renderCommands!: PaletteUiApi["renderCommands"];


  // Indentation: left/right absolute, and a first-line/hanging "special" indent
  // (setFirstLineIndent encodes hanging as a negative value, 0 clears both).
  let positionSelToolbar!: SelectionToolbarApi["positionSelToolbar"];
  function applyFontFamily(family: string) {
    if (!family) return;
    armOrApplyRun({ font: family }, () =>
      runToolbarEdit((a, b, c, d) => doc!.setFont(a, b, c, d, family)),
    );
  }
  /** Serializes the edited document through the selected registered exporter and
   *  downloads it. Saving back to the source format preserves unchanged bytes where
   *  safe; a different target uses the semantic writer. */
  /** Exports the current document through the given registered exporter and
   *  downloads it. Saving back to the source format preserves unchanged bytes where
   *  safe; a different target uses the semantic writer. Shared by the Save button,
   *  the ⌘S shortcut, and the File ▸ Export-as menu entries. */
  let exportDocumentAs!: SaveApi["exportDocumentAs"];
  let saveDocument!: SaveApi["saveDocument"];
  let navByViewport!: SelectionCommandsApi["navByViewport"];
  let navToPosition!: SelectionCommandsApi["navToPosition"];
  let selectAll!: SelectionCommandsApi["selectAll"];
  let commitComposedText!: ClipboardApi["commitComposedText"];
  let cut!: ClipboardApi["cut"];
  let editorTextInputEvent!: ClipboardApi["editorTextInputEvent"];
  let hidePasteOptions!: ClipboardApi["hidePasteOptions"];
  let paste!: ClipboardApi["paste"];
  let pasteAsText!: ClipboardApi["pasteAsText"];
  let pasteOptionsShowing!: ClipboardApi["pasteOptionsShowing"];
  let pasteRichRunsJson!: ClipboardApi["pasteRichRunsJson"];
  let pasteText!: ClipboardApi["pasteText"];
  let objectInsert!: ReturnType<typeof createObjectInsert>;
  let addWordToDictionary!: TextInputApi["addWordToDictionary"];
  let autoCorrect!: TextInputApi["autoCorrect"];
  let autoCorrectDialog!: TextInputApi["autoCorrectDialog"];
  let languageSelection!: TextInputApi["languageSelection"];
  let handleFile!: FilePickApi["handleFile"];
  let clampZoom!: ZoomApi["clampZoom"];
  let computeFitZoom!: ZoomApi["computeFitZoom"];
  let updateZoomDisplay!: ZoomApi["updateZoomDisplay"];
  let zoomMenu!: ZoomApi["zoomMenu"];
  /** Sets a fixed zoom factor (exits any fit mode) and re-renders. A deliberate
   * zoom command restores the editor; a native input `change` caused by focusing
   * some other control does not steal focus back from that control. */
  function setZoom(factor: number, restoreFocus = true) {
    zoomMode = "custom";
    zoomFactor = clampZoom(factor);
    renderAll();
    if (restoreFocus) focusEditorSurface();
  }
  /** Enters a fit mode; the factor is computed at render time. */
  function setZoomMode(mode: string, restoreFocus = true) {
    zoomMode = mode;
    renderAll();
    if (restoreFocus) focusEditorSurface();
  }
  function stepZoom(dir: Parameters<typeof nextZoomStep>[1]) {
    setZoom(nextZoomStep(zoomFactor, dir, clampZoom));
  }
  // ---- Settings: theme + accent + reviewer identity, persisted (OSS-customizable) ----
  let AUTOSAVE_ALLOWED_HERE!: DraftsApi["AUTOSAVE_ALLOWED_HERE"];
  let adoptDraftDocument!: DraftsApi["adoptDraftDocument"];
  let autosaveToggle!: DraftsApi["autosaveToggle"];
  let clearAllDrafts!: DraftsApi["clearAllDrafts"];
  let discardOwnDraft!: DraftsApi["discardOwnDraft"];
  let draftsClearBtn!: DraftsApi["draftsClearBtn"];
  let grammarCheckToggle!: DraftsApi["grammarCheckToggle"];
  let handOverDraftBeforeOpen!: DraftsApi["handOverDraftBeforeOpen"];
  let noteDraftDirty!: DraftsApi["noteDraftDirty"];
  let queueDraftWork!: DraftsApi["queueDraftWork"];
  let refreshDraftOffers!: DraftsApi["refreshDraftOffers"];
  let setDraftStatus!: DraftsApi["setDraftStatus"];
  let showDraftRecovery!: DraftsApi["showDraftRecovery"];
  let spellCheckToggle!: DraftsApi["spellCheckToggle"];
  let startDrafts!: DraftsApi["startDrafts"];
  let takeDraftSnapshot!: DraftsApi["takeDraftSnapshot"];
  let draftDocKey!: string;
  let draftOffers!: ReturnType<typeof offerableDrafts>;

  let settings!: ReturnType<typeof loadSettings>;

  function loadSettings() {
    return loadPrefObject("misty-docs.settings", DEFAULT_SETTINGS);
  }

  function saveSettings() {
    savePrefObject("misty-docs.settings", settings);
  }

  let showVersionPreview!: VersionsApi["showVersionPreview"];
  let versionHistory!: VersionsApi["versionHistory"];
  /** The live document and the chrome state a preview borrowed, or null. */
  let versionPreviewHome!: VersionsPreviewHome | null;
  /** Set while a restore is activating, so the open path does not ALSO record an
   *  import baseline on top of the restore version that just committed — one user
   *  action, one point in the timeline. */
  let activatingRestore!: boolean;
  let applyActiveAuthorToDocument!: SettingsApi["applyActiveAuthorToDocument"];
  let toggleSettings!: SettingsApi["toggleSettings"];
  let headerFooterSettings!: DocumentSettingsApi["headerFooterSettings"];
  let pageSetup!: DocumentSettingsApi["pageSetup"];
  let propertiesUi!: DocumentSettingsApi["propertiesUi"];

  // Chrome behaviour that needs no editor state, booted from its own module.
  //
  // Each of these binds to markup and to attributes the editor already maintains
  // and reads nothing of `main.js`'s — no document, no selection, no review-mode
  // variable — so none of them has a reason to live in the 16,000-line module, and
  // `main.js` is on a line ratchet. `editor.html` loads this beside `main.js` as a
  // second `<script type="module">`; module scripts run after the document is
  // parsed, so every element below exists, and the modules they import
  // (`popover_manager.mjs`, `keyboard.mjs`) are the SAME instances `main.js` uses,
  // so the popover manager's "one popover open at a time" holds across both.
  //
  //   * `header_mode.mjs`  — the editing-mode selector at the top right (UX-025),
  //                          the one mode switch on screen (UX-054).
  //   * `status_line.mjs`  — the status line's full text on hover when it is cut.
  //   * `key_tips.mjs`     — Alt key tips over the ribbon.

  /** Wires all three into `doc`. Each is inert when its markup is absent, so a
   *  shell that composed a surface away gets nothing rather than a throw. */
  function wireChrome(root: HTMLElement) {
    const find = (id: string) => root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    return {
      headerMode: installHeaderModeMenuWiring(find),
      statusLine: installFooterStatusLine(find),
      keyTips: installKeyTips(),
    };
  }

  editorScope.ed = ed;

  // Before the first paint (docs/109 UX-064, PROPOSAL D-16). Three decisions
  // the chrome used to take seconds later, in a module, which is why the menu
  // bar and the ribbon tab strip painted on top of each other through every
  // cold load and for ever when the engine failed (audit FILE-01, SYSTEM-01):
  //   1. `data-chrome`: ribbon | compact | phone, from the same preference
  //      key and the same em breakpoint `chrome_boot.mjs` resolves later
  //      (`chrome_boot.test.mjs` holds the two in step);
  //   2. `doc-expected`: a document is about to open unless this is the bare
  //      upload screen, so the chrome takes its final layout at once (CLS);
  //   3. `engine-pending`: the engine is not instantiated yet, so the chrome
  //      is drawn dimmed and inert until `engine_boot.mjs` clears it.
  // Parse-blocking on purpose and a few hundred bytes: it must run before
  // the first frame, and it reads nothing but storage, the URL and a media
  // query. A throw here (storage blocked) leaves the default, ribbon.
  (function () {
    let mode = "ribbon";
    try { if ((localStorage.getItem("misty-docs.chromeMode") ?? localStorage.getItem("opendoc.chromeMode")) === "compact") mode = "compact"; } catch {}
    if (typeof window.matchMedia === "function" && matchMedia("(max-width: 38.75em)").matches) mode = "phone";
    setRootAttribute("html", "data-chrome", mode, editorScope);
    setRootClass("html", "engine-pending", true, editorScope);
    if (!/[?&]blank=1(&|$)/.test(location.search)) setRootClass("html", "doc-expected", true, editorScope);
  })();
  // The body's chrome classes, from the decision above, before a single body
  // element is parsed: every rule in style.css keyed on `body.ribbon-mode`,
  // `body.compact-mode` or `body.phone-mode` (well over a hundred) then holds
  // from the first frame instead of from module evaluation. `setChromeMode`
  // and `phone_chrome.mjs` own these classes from then on.
  (function (mode: string | null) {
    setRootClass("body", mode === "ribbon" ? "ribbon-mode" : "compact-mode", true, editorScope);
    if (mode === "phone") setRootClass("body", "phone-mode", true, editorScope);
  })(rootSlice.get(editorScope).html.attributes["data-chrome"] ?? null);

  installSettingsDefaults();
  installStylePreview();
  installPopoverManager();

  fontCache = new Map();

  footerUi = installFooterWiring(ed);
  viewportUi = installViewportWiring();
  chromeFileUi = installDocumentChromeOpenWiring();
  // Zoom (Q4): an editable % plus Fit width / Fit page. `zoomFactor` is the live
  // scale the renderer/ruler read; `zoomMode` is "custom" for a fixed % or a fit
  // mode that recomputes from the viewport on every render/resize.
  zoomFactor = 1;
  zoomMode = "custom";
  homeUi = installPanelHomeWiring();
  selToolbarUi = installSelToolbarWiring();
  paraPropsUi = installParagraphPropertiesWiring();
  tablePanelUi = installPanelTableWiring();
  tablePropsUi = installTablePropertiesWiring();
  splitCellUi = installSplitCellDialogWiring();
  insertUi = installPanelInsertWiring();
  layoutUi = installPanelLayoutWiring();
  referencesUi = installPanelReferencesWiring();
  reviewUi = installPanelReviewWiring();
  filePageUi = installPanelFileWiring(ed);
  viewUi = installPanelViewWiring();
  ({ clearFindParagraphCache, findBtn, findSession, openFind } = createFind(ed));

  ribbonTabsUi = installRibbonTabsWiring(ed);
  filePageUi.installEscape();

  ribbonViewCollapsed = false;
  ({
    buildStylesGallery, confirmDiscardIfEdited, confirmModal, copyBtn, createStyleFromSelection,
    currentParagraphStyleName, cutBtn, pasteBtn, reflectParagraphStyle, renderStylesGallery,
    replaceBtn, ribbonBodyEl, ribbonOverflowBtn, ribbonOverflowMenu, scheduleRibbonOverflow,
    setRibbonCollapsed, stylesMenu, stylesMenuInput, stylesTrigger, syncStylesGalleryActive,
    updateRibbonOverflow, updateStyleFromSelection,
  } = createRibbon(ed));

  ribbonTabsUi.installBandNav();

  homeUi.wireHistory(ed);
  viewUi.wireOutlineToggle(ed);
  viewZoom = createViewZoom({ stepZoom, setZoom, setZoomMode, zoomState: () => ({ mode: zoomMode, factor: zoomFactor }) });
  workareaUi = installWorkareaWiring();
  outlineUi = installOutlinePanelWiring();
  pagesPanelUi = installPagesPanelWiring();
  reviewSidebarUi = installReviewSidebarWiring();
  headerModeUi = installHeaderModeWiring();
  bannersUi = installReviewBannersWiring();
  HOST_CAPS = hostCapabilities();
  containerCanEdit = HOST_CAPS.has("edit") || HOST_CAPS.has("comment");
  HOST_MODE = editingModeFor(HOST_CAPS);
  SESSION = sessionAccess(hostConfig(), (key) => t(key));
  HOST_CHROME = hostChrome();
  hostSession = null;
  reviewMode = HOST_MODE;
  reviewTracking = createReviewTracking(); // the document's Track Changes setting and the mode (HF-283)
  readOnlyReason = "";
  reflectChrome(); // before first paint, and `readOnlyReason` had to exist first
  activeReviewCommentId = null;
  showingChanges = false;
  activeReviewItemId = null;
  reviewPopover = null;
  reviewSidebarPreference = null;
  reviewComposerState = null;
  reviewDeleteConfirmId = null;
  reviewMarginFrame = 0;
  reviewLayout = [];
  reviewAnchorIndex = [];
  reviewCardCache = new Map();
  commentQuotes = createCommentQuotes(), commentEdit = createCommentEditState();
  reviewWindowFrame = 0;
  phoneChrome = createPhoneChrome({
    view: window,
    body: { classList: { toggle: (name: string, on: boolean) => setRootClass("body", name, on, editorScope) } },
    root: { style: { setProperty: (name: string, value: string) => setRootStyle("html", name, value, editorScope) } },
    // The header's real height, which `--h-header: 63px` is not at this rung: the
    // phone's menu bar wraps, so the header is two rows at 390px and three at
    // 320px, and a German menu bar wraps where an English one does not.
    header: chromeFileUi.headerBar,
  });
  phoneChrome.onReviewSheetChange(() => scheduleReviewMarginRender());
  reviewColumnStartMemo = new Map();
  ({
    paragraphRevisionRects, reviewRangeClientRect, revisionRange, scheduleReviewMarginRender,
    setReviewMode, updateReviewControls,
  } = createReviewMargin(ed));
  reviewDisplay = createReviewDisplay(ed); // Review ▸ Display for review (RM-31)
  noteCommands = createNoteCommands(ed); // Go to, settings and convert notes (RM-24)
  viewText = createViewTextExtras(ed); // Dark document, Multiple pages, Print selection, dictionary, Alt+X, Text from file (docs/153)
  linkChipUi = installLinkChipWiring();
  chromeUi = installDocumentChromeWiring({ fallbackFocus: () => viewportUi.pagesEl });

  doc = null;
  regionCycle = createRegionCycle({ root: options.root.html, focusEditor: () => focusEditorSurface(), documentOpen: () => !!doc, modalOpen: modalIsOpen });
  collab = null;
  ({ presence: remotePresence, strip, recovery,
    start: startCollaboration, commands: collabFeatureCommands, beforeReplace: leaveSharedDocument, restoreRefusal: sharedRestoreRefusal, sharedHistory } = createCollaborationShell({
    root: document, getDocument: () => doc!, getTransport: () => collab, setTransport: (pipe) => { collab = pipe; },
    getSelection: () => selection, getSettings: () => settings, getName: () => currentName, hostConfig: () => ({ ...hostConfig(), room: hostConfig().room ?? "" }),
    paintOverlay: () => paintOverlayLayer(), receiveAccess: (outcome) => accessChrome.received(outcome),
    arrival: (outcome) => { arrivalPaint = arrivalPaint.then(() => paintArrival(outcome as unknown as Parameters<typeof paintArrival>[0])); },
    repaintRecovered: renderAll, edited: () => noteDocumentEdited((doc as { revision?: number } | null)?.revision ?? currentRevision),
    setSelection: (next) => { selection = next; }, status: setStatus, t,
  }));

  arrivalPaint = Promise.resolve();
  backgroundMeasure = null;
  renderToken = 0;
  pages = [];
  selection = null;
  implicitCaretAt = null;
  objectSelection = null;
  objectCropSession = null;
  objectMoveDrag = null;
  tableRange = createTableRange({
    doc: () => doc,
    pages: () => pages,
    scaleOf: (page) => scaleOf(page as PageRecord),
    runEdit: (fn, options) => runEdit(fn as () => EditResult, options),
    status: (text, kind) => setStatus(text, kind),
    t,
  });
  dragging = false;
  pointerGesture = null;
  selectionAutoScrollFrame = 0;
  chromeRefreshFrame = 0;
  chromeRefreshStats = false;
  chromeRefreshOutline = false;
  chromeRefreshA11y = false;
  activeLink = null;
  pdfCommands = null;
  headerFooterBand = null;
  pendingFormat = null;
  currentName = "document.docx";
  currentSourceFormat = "org.openxmlformats.wordprocessingml.document";
  composingText = false;
  typingSession = 0;
  typingSessionActive = false;
  lastTypingAt = 0;
  EDITOR_KEYBOARD_PLATFORM = keyboardPlatform(navigator);
  // HF-025: every shortcut label authored in `editor.html` is declared in Apple
  // notation. One sweep of the chrome renders them all for the keyboard actually
  // in front of the user; document content is excluded, because a ⌘ in a comment
  // or a paragraph is the user's text, not our label.
  localizeShortcutGlyphs(options.root.body, EDITOR_KEYBOARD_PLATFORM);

  statusClearTimer = 0;

  ({ boot, newBlankDocument, openBytes } = createFileOpen(ed));

  fontState = { provisionedFallbackKeys: new Set(), inFlightFallbackKeys: new Set(), retired: false };
  ({ ensureGlyphCoverage, provisionFonts } = createFonts(ed));
  ({
    materializedPages, pageIndexOfWrap, paintPageCanvas, paintPagesInView, releasePageCanvas,
    updatePageWindow, virtualPageRect,
  } = createPaint(ed));
  pageBandModel = null;
  bandEl = null;
  bandOffset = 0;
  bandTopInScroller = 0;
  pageWindow = { first: 0, last: -1 };
  ({
    anchorAt, clearOverlays, currentStoryKey, paintReviewMarkers, pointInsideObject, pointToTwip,
    syncActiveReviewCommentToCaret, toggleFormCheckboxAt,
  } = createSelection(ed));
  ({
    drawSelection, paintOverlayLayer, proofing, replaceMisspelling, setGrammarCheckEnabled,
    setSpellCheckEnabled, spellChecker,
  } = createProofing(ed));
  ({
    OBJECT_CAPABILITY_KEYS, arrangeState, cancelCrop, chartSurface, climbOutOfGroup, commitCrop,
    cropKeyIo, descendIntoSelectedGroup, descendSelectedGroup, documentHasObjects, enterCropMode,
    insertChartWithData, keyboardObjectMove, objectArrange, objectCapabilities, objectInspector,
    objectPresence, objectReference, objectResize, objectRotate, objectTextDrag, objectTextIo,
    paintObjectCrop, reflectShapeFormatState, refusedObjectDrag, selectObject, selectedObjectContext,
    shapeDrawMode, toggleObjectInspector, traverseObjects, updateObjectContextBar,
    updateObjectSelectionState,
  } = createObjects(ed));
  ({
    blockedFromPageSetup, deleteSelectedObject, drawRunningBands, editRunningContent, exitRunningEdit,
    hideRunningMarker, insertNote, pageInView, runningBandAt, runningEditPageOrView, setObjectWrap,
    setRunningContext, updateRunningMarker,
  } = createHeaderFooter(ed));
  runningEditBand = null; // "header" | "footer" | null
  runningEditPage = null;
  ({
    cancelObjectMove, clearSnapGuides, enterObjectEditMode, finishObjectMove, insideGroupSelection,
    nudgeSelectedObject, objectEditBlocked, openAltTextDialog, paintSnapGuides, snapContextFor,
    startObjectMove, updateObjectMove,
  } = createObjectMoves(ed));
  ({
    hideImePreedit, navigateToAnchor, paintChecklistMarkers, paintSelection, showImePreedit,
    updateImePreedit,
  } = createOverlayPaint(ed));
  ({
    copySelection, cycleReviewMode, followTocEntry, hideLinkChip, linkAt, pageFromEvent, pointerHover,
    syncSelectionToCellRange, tableChrome, tableGutter, tocEntryTargetAt, touchSelection,
  } = createPointer(ed));
  ({
    buildContextCommands, caretTableColumn, contextAt, decideContextRevision, editorContextMenu,
    objectContextAtEvent, objectContextMenuHost, plainTableInfo, reviewContextAt, selectTableContext,
    selectionContainsClientPoint, tableToolCommands,
  } = createContextMenu(ed));
  ({ foldView, reflowView, showContextMenu } = createMenuRender(ed));
  rulerView = createRuler({
    getDoc: () => doc!,
    getSelection: () => selection,
    getPages: () => pages,
    getBandModel: () => pageBandModel,
    withheldReason: () => reflowView.rulerWithheldReason(),
    runToolbarEdit,
    twipsPerInch: TWIPS_PER_INCH,
    labels: {
      tabCorner: "Tab stop type — click to change",
      firstLine: "First-line indent",
      left: "Left indent",
      right: "Right indent",
      tabGlyph: "Tab stop — click to change type, drag to move, drag off to remove",
    },
  });

  tabStopsDialog = createTabStopsDialog({
    getDoc: () => doc!,
    getSelection: () => selection,
    runToolbarEdit,
    registerModal,
    setStatus,
    fallbackFocus: () => viewportUi.pagesEl,
    twipsPerInch: TWIPS_PER_INCH,
    formatInches: twipsToDialogInches,
  });

  styleAdvanced = createStyleAdvanced({ getDoc: () => doc, hasCaret: () => !!selection, currentStyle: currentParagraphStyleName, runToolbarEdit, onButton, openPanel: (focus) => toggleParagraphProperties(true, focus), refresh: populateStyles });
  listAdvanced = createListAdvanced({ getDoc: () => doc, getNode: () => selection?.focus.node ?? null, runNodeEdit, onButton, openPanel: (focus) => toggleParagraphProperties(true, focus), ensureGlyphCoverage });
  paragraphAdvanced = createParagraphAdvanced({ getDoc: () => doc, getSelection: () => selection, getEndpoints: selEndpoints, runToolbarEdit, onButton });
  fontAdvanced = createFontAdvanced({ getDoc: () => doc, getSelection: () => selection, getEndpoints: selEndpoints, getPendingFormat: () => pendingFormat, setPendingFormat: (value) => { pendingFormat = value; }, getReviewMode: () => reviewMode, hasRange, blockMutationInViewing, runToolbarEdit, updateToolbar, fallbackFocus: () => viewportUi.pagesEl });

  ({
    BREAK_IO, INSERT_SURFACE, LAYOUT_SURFACE, REFERENCE_SURFACE, REVIEW_SURFACE, insertCommandEnabled,
    referenceObjectMenuRows, reviewCommentActions, ribbonSurfaceEnabled, ribbonSurfaceReason,
  } = createCommandSurfaces(ed));
  ({ contentControls, formRoles } = createForms(ed)); // RM-34: content controls, Protect form, form roles
  ({
    repaintPage, scrollCaretIntoView, scrollFindMatchIntoView, scrollModelRectIntoView,
    scrollOverlayIntoView, scrollReviewSelectionIntoView, selectionModelRect,
  } = createScroll(ed));
  ({
    documentIsDirty, markDocumentSaved, noteDocumentEdited, resetDirtyTracking,
  } = createDirtyTracking(ed));
  currentRevision = 0;
  revisionUnreadable = false;
  restoredFromDraft = false;
  documentEpoch = 0;
  ({
    applyEditResult, blockUntrackedInSuggesting, breakTypingSession, paintArrival,
    typingSessionForKey, imageText, prepareImageTextEdit,
  } = createEditPipeline(ed));
  ({ navCaret, verticalGoal } = createCaretNav(ed));
  ({
    NO_TABLE_STYLE, UNDERLINE_STYLE_LABELS, caretFormatState, editSelectionLink, formatToggleButtons,
    formatToggleCache, hexToRgb, populateTableStyles, reflectFontFamily, reflectUnderlineControl,
    selectionFormat, suggestAcrossParagraphs, toggleFormat,
  } = createFormatting(ed));
  currentFontFamily = "";
  currentUnderlineStyle = "single";
  currentUnderlineColor = "";
  currentUnderlineMixed = false;
  compactToolbarUi = null;
  ({
    TWIPS_PER_POINT, adjustIndentCommand, applyFontSize, armFormatPainter, armOrApplyRun,
    disarmFormatPainter, insertLineBreakAtSelection, paintFormatFromGesture, stylesPopover,
    toggleChecklistCommand,
  } = createFormatPainter(ed));
  formatPainter = null; // { fmt, sticky } while armed, else null
  ({
    applyUnderlineStyle, highlightPopover, recentHighlights, recentTextColors, recordRecent,
    reflectHighlightSwatch, reflectTextColorSwatch, textColorPopover,
  } = createFontColor(ed));
  lastTextColor = "#000000";
  lastHighlight = "yellow";
  ({
    SHAPE_MENU_COLORS, labelledObjectMenuButton, objectArrangeBtn, objectPositionBtn, objectRotateBtn,
    reflectShapeSwatches, selectedShapeFormat, shapeFillBtn, shapeOutlineBtn,
  } = createShapeChrome(ed));
  ({ applyChangeCase, fontInventory, reflectListGallery, stepFontSize } = createFontMenu(ed));
  ({ applyListFormatCommand, openShapeGallery, spacingMenuControl } = createShapeGallery(ed));
  ({
    applyHighlight, applyTextColor, reflectParagraphProperties, toggleParagraphProperties,
  } = createParagraphInspector(ed));
  ({ tablePopover } = createTableFormat(ed));
  ({
    accessChrome, comparePanel, documentProtection, formattingMarks, measurement, redlineOf,
    showChange, wordCount,
  } = createDocTools(ed));
  ({
    reflectTableProperties, toggleSplitCellDialog, toggleTableProperties,
  } = createTableProps(ed));

  ({
    buildOutline, closeFlankingPanel, reanchorPageOverlays, reflectOutlineSelection, toggleOutline,
  } = createOutline(ed));
  pagesPanelView = createPagesPanel({
    panel: pagesPanelUi.pagesPanel,
    railButton: workareaUi.railPages,
    closeButton: pagesPanelUi.pagesClose,
    viewport: viewportUi.viewportEl,
    // Withheld in reflow, WITH the reason: a navigator that says "page 7" about a
    // rasterisation unit is a lie the reader cannot see through (`151` §6.4).
    withheldReason: () => reflowView.withheldReason(),
    onWithheld: (reason) => setStatus(reason),
    getDoc: () => doc!,
    getSelection: () => selection,
    getPages: () => pages,
    getBandModel: () => pageBandModel,
    pageInView,
    bandTop: () => bandTopInScroller,
    // One panel per side is the dock manager's rule (`dock_manager.mjs`).
    onExclusive: () => reanchorPageOverlays(),
    onJumped: () => {
      updatePageWindow();
      paintPagesInView();
    },
  });

  reviewFilter = "open";

  ({
    closeReviewInlineCard, decideAllReviewChanges, decideReviewAndAdvance, decideReviewAtCaret,
    focusReviewRevision, navigateReview, openReviewComposer, reviewMoveEndButton,
    scheduleReviewInlineCardHide, showReviewInlineCard, toggleReview, displaceReview, restoreReview,
  } = createReviewDecisions(ed));
  reviewInlineCard = null;
  ({ cmdInput, cmdList, cmdPalette, editorCommands, searchTrigger } = createPalette(ed));
  ({ buildCommands, closeAppMenu, renderFilePage } = createFilePage(ed));
  ({
    bookmarkManager, buildShortcutsReference, dropCapDialog, insertFieldAtCaret, insertImageFromBlob,
    insertImageFromFile, insertShapeObject, insertTextBoxObject, openBookmarkManager, openEmojiPicker,
    openFieldDialog, openSymbolPicker, pictureReplace, referenceCommands, tocCommands, toggleAbout,
    toggleShortcutsReference,
  } = createDialogs(ed));
  ({ openLinkDialog } = createLinkDialog(ed));
  ({ openCmd, renderCommands } = createPaletteUi(ed));

  ({ positionSelToolbar } = createSelectionToolbar(ed));
  ({ exportDocumentAs, saveDocument } = createSave(ed));
  options.host?.bindSave?.(() => saveDocument());
  options.host?.bindRemoteBytes?.(async (bytes: Uint8Array) => {
    const scroller = viewportUi?.viewportEl ?? null;
    const prevTop = scroller ? scroller.scrollTop : 0;
    const name = options.host?.document?.name || "Document.docx";
    await openBytes(bytes, name);
    if (scroller) scroller.scrollTop = prevTop;
  });
  ({ navByViewport, navToPosition, selectAll } = createSelectionCommands(ed));
  ({
    commitComposedText, cut, editorTextInputEvent, hidePasteOptions, paste, pasteAsText,
    pasteOptionsShowing, pasteRichRunsJson, pasteText,
  } = createClipboard(ed));
  objectInsert = createObjectInsert(ed);
  ({ addWordToDictionary, autoCorrect, autoCorrectDialog, languageSelection } = createTextInput(ed));
  createKeyboard(ed);
  ({ handleFile } = createFilePick(ed));
  ({ clampZoom, computeFitZoom, updateZoomDisplay, zoomMenu } = createZoom(ed));
  ({
    AUTOSAVE_ALLOWED_HERE, adoptDraftDocument, autosaveToggle, clearAllDrafts, discardOwnDraft,
    draftsClearBtn, grammarCheckToggle, handOverDraftBeforeOpen, noteDraftDirty, queueDraftWork,
    refreshDraftOffers, setDraftStatus, showDraftRecovery, spellCheckToggle, startDrafts,
    takeDraftSnapshot,
  } = createDrafts(ed));
  draftDocKey = "";
  draftOffers = [];

  settings = loadSettings();

  ({ showVersionPreview, versionHistory } = createVersions(ed));
  versionPreviewHome = null;
  activatingRestore = false;
  ({ applyActiveAuthorToDocument, toggleSettings } = createSettings(ed));
  ({ headerFooterSettings, pageSetup, propertiesUi } = createDocumentSettings(ed));
  chromeFileUi.disableOpen();
  // No document is open yet, so every document-scoped control starts disabled.
  // (Not "no selection yet": once a document opens it always has an insertion
  // point — see `openBytes` — so `selection` tracks the document, not the click.)
  updateToolbar();
  boot();

  createChromeModes(ed);
  startDockManager(ed);
  // ---- The host contract: one session, two transports (`docs/126` phase 2) ----
  // `window.misty-docs` is the in-process transport, and `attachHostBridge` puts THAT SAME OBJECT
  // behind `postMessage`, so the two can never answer differently. Commands, events, refusals
  // and gating come from `host_contract.mjs`; the registry is the PALETTE's, so the API reaches
  // what a person can, and the gate runs before dispatch.
  hostSession = createHostSession({
    capabilities: HOST_CAPS,
    registry: () => editorCommands({ surface: "palette" }),
    withheldMessage: () => t("capability.notGranted"),
    revision: () => (revisionUnreadable ? null : currentRevision),
    dirty: () => documentIsDirty(),
    selection: () => (selection ? { anchor: { ...selection.anchor }, focus: { ...selection.focus }, hasRange: hasRange() } : null),
    document: () => ({ name: currentName, format: currentSourceFormat }),
  });
  const hostBridge = attachHostBridge({ session: hostSession, view: window });

  // The page's entry: `editor.html` loads this module for exactly this call.
  wireChrome(options.root.html);
  bootSlice.set(editorScope, { booted: true });

  return { ed, dispose: () => {
    clearTimeout(statusClearTimer);
    statusClearTimer = 0;
    if (chromeRefreshFrame) cancelAnimationFrame(chromeRefreshFrame);
    chromeRefreshFrame = 0;
    if (selectionAutoScrollFrame) cancelAnimationFrame(selectionAutoScrollFrame);
    selectionAutoScrollFrame = 0;
    if (reviewMarginFrame) cancelAnimationFrame(reviewMarginFrame);
    reviewMarginFrame = 0;
    if (reviewWindowFrame) cancelAnimationFrame(reviewWindowFrame);
    reviewWindowFrame = 0;
    backgroundMeasure?.stop();
    backgroundMeasure = null;
    hostBridge.detach();
    bootSlice.set(editorScope, { booted: false });
    editorScope.ed = null;
  } };
}

export type EditorContext = ReturnType<typeof createEditor>["ed"];

export function bootEditor(options: BootOptions): () => void {
  setDocsRoot(options.root);
  setDocsHost(options.host ?? null, options.scope);
  const editor = createEditor(options);
  return () => {
    editor.dispose();
    clearDocsHost(options.host ?? null, options.scope);
    clearDocsRoot(options.root);
  };
}
