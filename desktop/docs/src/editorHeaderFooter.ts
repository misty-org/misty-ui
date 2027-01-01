// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { runWrapPlan, wrapAvailability, wrapPlan } from "./objectArrange";
import { list, t } from "./i18n";
import { closePopover, definePopover } from "./popoverManager";
import {
  BAND_COMMANDS, PAGE_NUMBER_POSITIONS, bandCommandLabel, bandCommandReason, bandLabel, parseLinkState,
} from "./headerFooterCommands";
import { PAGE_OF_TOTAL, splitPageOfTotal } from "./headerFooterCommands";
import { setRootClass } from "./rootState";
import { reflectControl } from "./controlState";
import { defineLocal, defineSlice, surfaceOf } from "./scope";
import type { DocsScope } from "./scope";

export interface HeaderFooterPage {
  pageNumber: number;
  wrap?: HTMLElement | null;
  wTwip: number;
  hTwip: number;
}

export type HeaderFooterContextPage = { pageNumber?: number | null } | null | undefined;

export interface HeaderFooterSelectionPoint {
  node: string;
  offset: number;
}

export interface HeaderFooterVariants {
  firstPage?: boolean;
  evenOdd?: boolean;
}

export interface RunningBandPaint {
  host: HTMLElement;
  footer: boolean;
  height: number;
  label: string;
  veilTop: number;
  veilBottom: number;
}

export interface RunningMarkerView {
  host: HTMLElement;
  band: string;
  text: string;
  name: string;
}

export interface RunningBandBarView {
  host: HTMLElement | null;
  shown: boolean;
  footer: boolean;
  top: string;
  bottom: string;
  link: { checked: boolean; disabled: boolean; title: string } | null;
  firstPage: boolean;
  oddEven: boolean;
  removeBand: string;
  removeReason: string;
}

export interface HeaderFooterTabView {
  band: string;
  linked: boolean;
  linkReason: string;
  removeReason: string;
  firstPage: boolean;
  evenOdd: boolean;
}

export const runningBandSlice = defineSlice("runningBand", () => ({
  marker: null as RunningMarkerView | null,
  markerShown: false,
  bands: [] as readonly RunningBandPaint[],
  bar: {
    host: null,
    shown: false,
    footer: false,
    top: "auto",
    bottom: "auto",
    link: null,
    firstPage: false,
    oddEven: false,
    removeBand: "header",
    removeReason: "",
  } as RunningBandBarView,
  tab: null as HeaderFooterTabView | null,
}));

export const headerFooterHooks = defineLocal("headerFooterHooks", () => ({
  marker: () => {},
  link: (_checked: boolean) => {},
  firstPage: () => {},
  close: () => {},
  choose: (_item: string, _align?: string) => {},
  tab: (_control: string) => {},
  pageNumber: (_index: number) => {},
}));

export const HF_PAGE_NUMBER_ROWS: readonly { command: string; labelKey: string }[] = Object.freeze([
  ...PAGE_NUMBER_POSITIONS.map((row) => ({ command: row.command, labelKey: row.labelKey })),
  { command: PAGE_OF_TOTAL.command, labelKey: PAGE_OF_TOTAL.labelKey },
  { command: "insert.field.page", labelKey: "pageNumber.atCursor" },
]);

export interface EditorHeaderFooterEd {
  readonly scope: DocsScope;
  readonly ribbonTabs: readonly HTMLButtonElement[];
  doc: WasmDocument | null;
  runningEditBand: string | null;
  runningEditPage: number | null;
  pages: HeaderFooterPage[];
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  reviewMode: string;
  selection: { anchor: HeaderFooterSelectionPoint; focus: HeaderFooterSelectionPoint } | null;
  objectSelection: { mode: string; canDelete?: boolean; ref: { root: string }; node: string } | null;
  tableRange: { clear(): void };
  headerFooterSettings?: {
    variantState?(page: HeaderFooterPage | null): HeaderFooterVariants;
    toggleVariant?(variant: string): unknown;
    open?(fromBand?: boolean): unknown;
  } | null;
  headerFooterBand: unknown;
  pointToTwip(page: HeaderFooterPage, event: MouseEvent): { x: number; y: number };
  blockMutationInViewing(): boolean;
  setStatus(message: string, kind?: string): void;
  applyEditResult(result: EditResult): Promise<unknown> | unknown;
  drawSelection(): void;
  updateToolbar(): void;
  focusEditorSurface(): void;
  materializedPages(): Iterable<HeaderFooterPage>;
  scaleOf(page: HeaderFooterPage): { sx: number; sy: number };
  breakTypingSession(): void;
  arrangeState(): {
    read: Parameters<typeof wrapAvailability>[0];
    wrap: Parameters<typeof wrapPlan>[2];
    root: Parameters<typeof runWrapPlan>[1];
  } | null;
  runEdit(edit: () => unknown, opts?: { gate?: boolean; keepView?: boolean }): Promise<boolean>;
  insideGroupSelection(): boolean;
  clearObjectStatus(): void;
  selectRibbonTab?(tab: string): void;
  insertFieldAtCaret(kind: string): unknown;
  openFieldDialog(): void;
  insertImageFromFile(): void;
}

export function createHeaderFooter(ed: EditorHeaderFooterEd) {
  let runningContextScrollFrame = 0;

  const scope = ed.scope;
  let runningMarkerBand: string | null = null;
  const marker = () => runningBandSlice.get(scope);

  function runningBandsOf(page: HeaderFooterPage | null | undefined) {
    if (!ed.doc || !page) return null;
    let bands: {
      headerTwips: number;
      footerTwips: number;
      section: number;
      sectionCount: number;
      headerLinked?: boolean;
      footerLinked?: boolean;
    } | null;
    try {
      bands = JSON.parse(ed.doc.runningBands(page.pageNumber));
    } catch {
      return null;
    }
    if (!bands) return null;
    return {
      top: bands.headerTwips,
      bottom: bands.footerTwips,
      section: bands.section,
      sectionCount: bands.sectionCount,
      headerLinked: bands.headerLinked === true,
      footerLinked: bands.footerLinked === true,
    };
  }

  function hideRunningMarker() {
    if (!marker().marker) return;
    runningBandSlice.set(scope, { markerShown: false });
    runningMarkerBand = null;
  }

  function showRunningMarker(page: HeaderFooterPage, band: string) {
    if (runningMarkerBand === band && marker().marker && marker().markerShown) return;
    const host = page.wrap ?? marker().marker?.host ?? null;
    runningMarkerBand = band;
    const text = band === "header" ? t("runningBand.addHeader") : t("runningBand.addFooter");
    const name = band === "header" ? t("runningBand.editHeader") : t("runningBand.editFooter");
    if (!host) return;
    runningBandSlice.set(scope, { marker: { host, band, text, name }, markerShown: true });
  }

  function pressRunningMarker() {
    const target = runningMarkerBand;
    hideRunningMarker();
    if (target) editRunningContent(target);
  }

  function runningBandAt(page: HeaderFooterPage | null | undefined, yTwip: number) {
    if (!ed.doc || !page) return null;
    return ed.doc.bandAt(page.pageNumber, 0, yTwip) || null;
  }

  function updateRunningMarker(page: HeaderFooterPage | null | undefined, event: MouseEvent) {
    const runningMarkerEl = surfaceOf(scope).runningMarker;
    if (runningMarkerEl && event?.target && runningMarkerEl.contains(event.target as Node)) return;
    if (!ed.doc || ed.runningEditBand || !page) {
      hideRunningMarker();
      return;
    }
    const { y } = ed.pointToTwip(page, event);
    const band = runningBandAt(page, y);
    if (band) showRunningMarker(page, band);
    else hideRunningMarker();
  }

  function runningEditPageOrView() {
    if (ed.runningEditPage) {
      return ed.pages.find((page) => page.pageNumber === ed.runningEditPage) ?? pageInView();
    }
    return pageInView();
  }

  function blockedFromPageSetup() {
    if (ed.blockMutationInViewing()) return true;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Page-setup changes cannot be tracked yet; switch to Editing", "error");
      return true;
    }
    return false;
  }

  async function insertNote(kind: string) {
    if (!ed.doc || !ed.selection) return;
    if (ed.blockMutationInViewing()) return;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(`Inserting a ${kind} cannot be tracked yet; switch to Editing`, "error");
      return;
    }
    let result: EditResult;
    try {
      result =
        kind === "footnote"
          ? ed.doc.insertFootnote(ed.selection.focus.node, ed.selection.focus.offset)
          : ed.doc.insertEndnote(ed.selection.focus.node, ed.selection.focus.offset);
    } catch (err) {
      ed.setStatus(`Could not insert the ${kind}: ${(err as Error).message ?? err}`, "error");
      return;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    ed.selection = { anchor: { node, offset }, focus: { node, offset } };
    ed.drawSelection();
    ed.updateToolbar();
    ed.setStatus(`${kind === "footnote" ? "Footnote" : "Endnote"} added — type the note text`);
    ed.focusEditorSurface();
  }

  async function createRunningContent(band: string, page: HeaderFooterPage | null = pageInView()) {
    if (!ed.doc || !page) return;
    if (ed.blockMutationInViewing()) return;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(`Adding a ${band} cannot be tracked yet; switch to Editing`, "error");
      return;
    }
    const previous = { band: ed.runningEditBand, page: ed.runningEditPage };
    setRunningContext(band, page);
    let result: EditResult;
    try {
      result = ed.doc.createRunningContent(band, page.pageNumber);
    } catch (err) {
      if (previous.band) setRunningContext(previous.band, { pageNumber: previous.page });
      else exitRunningEdit();
      ed.setStatus(`Could not add a ${band}: ${(err as Error).message ?? err}`, "error");
      return;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    enterRunningEdit(band, node, offset, page);
  }

  function probeRunningBand(page: HeaderFooterPage, band: string) {
    if (!ed.doc) return null;
    const x = Math.round(page.wTwip / 2);
    const span = Math.round(page.hTwip * 0.2);
    const STEP = 40;
    for (let d = 0; d <= span; d += STEP) {
      const y = band === "header" ? d : page.hTwip - d;
      const hit = ed.doc.runningHitTest(page.pageNumber, x, y);
      if (!hit) continue;
      const found = { band: hit.band, node: hit.node, offset: hit.offset };
      hit.free?.();
      if (found.band === band) return found;
    }
    return null;
  }

  function enterRunningEdit(band: string, node: string, offset: number, page: HeaderFooterContextPage) {
    setRunningContext(band, page);
    ed.objectSelection = null;
    ed.tableRange.clear();
    ed.selection = { anchor: { node, offset }, focus: { node, offset } };
    ed.pagesEl.dataset.runningEdit = band;
    setRootClass("body", "running-edit", true);
    hideRunningMarker();
    showBandTab();
    drawRunningBands(band);
    ed.setStatus(band === "header" ? t("runningBand.editingHeader") : t("runningBand.editingFooter"));
    ed.focusEditorSurface();
    ed.drawSelection();
    ed.updateToolbar();
  }

  function setRunningContext(band: string, page: HeaderFooterContextPage) {
    ed.runningEditBand = band;
    ed.runningEditPage = page?.pageNumber ?? ed.runningEditPage ?? 1;
    ed.pagesEl.dataset.runningEdit = band;
    ed.doc?.setEditContext(band, ed.runningEditPage);
  }

  function drawRunningBands(band: string) {
    const paints: RunningBandPaint[] = [];
    for (const page of ed.materializedPages()) {
      const bands = runningBandsOf(page);
      if (!bands) continue;
      const { sy } = ed.scaleOf(page);
      if (page.pageNumber === ed.runningEditPage) placeBandBar(page, band, bands, sy);
      paints.push({
        host: page.wrap!,
        footer: band === "footer",
        height: Math.round((band === "header" ? bands.top : bands.bottom) * sy),
        label: bandLabel(band, bands),
        veilTop: Math.round(bands.top * sy),
        veilBottom: Math.round(bands.bottom * sy),
      });
    }
    runningBandSlice.set(scope, { bands: paints });
  }

  function clearRunningBands() {
    runningBandSlice.set(scope, { bands: [] });
  }

  function exitRunningEdit() {
    if (!ed.runningEditBand) return false;
    ed.runningEditBand = null;
    ed.runningEditPage = null;
    ed.doc?.setEditContext(undefined, undefined);
    delete ed.pagesEl.dataset.runningEdit;
    setRootClass("body", "running-edit", false);
    clearRunningBands();
    hideBandBar();
    hideBandTab();
    ed.setStatus("");
    ed.drawSelection();
    ed.updateToolbar();
    return true;
  }

  function pageInView(): HeaderFooterPage | null {
    if (!ed.pages.length) return null;
    const viewport = ed.viewportEl;
    if (!viewport) return ed.pages[0];
    const middle = viewport.getBoundingClientRect().top + viewport.clientHeight / 2;
    let nearest = ed.pages[0];
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const page of ed.materializedPages()) {
      const rect = page.wrap!.getBoundingClientRect();
      if (rect.top <= middle && rect.bottom >= middle) return page;
      const distance = rect.bottom < middle ? middle - rect.bottom : rect.top - middle;
      if (distance < nearestDistance) {
        nearest = page;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  function syncRunningContextToViewport() {
    runningContextScrollFrame = 0;
    if (!ed.runningEditBand || !ed.selection) return;
    const visiblePage = pageInView();
    if (!visiblePage || visiblePage.pageNumber === ed.runningEditPage) return;
    let projected: ArrayLike<number> = [];
    try {
      ed.doc!.setEditContext(ed.runningEditBand, visiblePage.pageNumber);
      projected = ed.doc!.caretRect(ed.selection.focus.node, ed.selection.focus.offset);
    } catch {
      return;
    } finally {
      ed.doc!.setEditContext(ed.runningEditBand, ed.runningEditPage);
    }
    if (projected.length < 5 || projected[0] !== visiblePage.pageNumber) return;
    ed.breakTypingSession();
    setRunningContext(ed.runningEditBand, visiblePage);
    ed.drawSelection();
  }

  ed.viewportEl.addEventListener(
    "scroll",
    () => {
      if (!ed.runningEditBand || runningContextScrollFrame) return;
      runningContextScrollFrame = requestAnimationFrame(syncRunningContextToViewport);
    },
    { passive: true },
  );

  function editRunningContent(band: string, page: HeaderFooterPage | null = pageInView()) {
    if (!ed.doc || !page) return;
    const hit = probeRunningBand(page, band);
    if (hit) {
      enterRunningEdit(hit.band, hit.node, hit.offset, page);
      return;
    }
    const existing = ed.doc.runningContentCaret?.(band, page.pageNumber);
    if (existing) {
      const position = { node: existing.node, offset: existing.offset };
      existing.free?.();
      enterRunningEdit(band, position.node, position.offset, page);
      return;
    }
    void createRunningContent(band, page);
  }

  function setObjectWrap(mode: Parameters<typeof wrapPlan>[0]) {
    const state = ed.arrangeState();
    if (!state || !wrapAvailability(state.read).available) return;
    const plan = wrapPlan(mode, state.read, state.wrap);
    if (plan.length === 0) return;
    ed.runEdit(() => runWrapPlan(ed.doc!, state.root, plan), { gate: true });
  }

  function deleteSelectedObject() {
    if (!ed.objectSelection || ed.objectSelection.mode !== "selected" || !ed.objectSelection.canDelete) return;
    const root = ed.objectSelection.ref.root;
    const member = ed.insideGroupSelection() ? ed.objectSelection.node : null;
    ed.runEdit(
      () => {
        const res = member ? ed.doc!.deleteGroupMember(member) : ed.doc!.deleteObject(root);
        ed.objectSelection = null;
        ed.clearObjectStatus();
        return res;
      },
      { gate: true },
    );
  }

  const bar = () => runningBandSlice.get(scope).bar;
  const setBar = (patch: Partial<RunningBandBarView>) => runningBandSlice.set(scope, (state) => ({ bar: { ...state.bar, ...patch } }));
  let barBand: string | null = null;

  const linkRow = (band: string) => BAND_COMMANDS.find((row) => row.band === band && row.action === "link");
  const removeRow = (band: string) => BAND_COMMANDS.find((row) => row.band === band && row.action === "remove");

  function linkState(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page || typeof ed.doc.runningLinkState !== "function") return null;
    try {
      return parseLinkState(ed.doc.runningLinkState(band, page.pageNumber));
    } catch {
      return null;
    }
  }

  const LOSS_KEYS: Record<string, string> = {
    bookmark: "paste.loss.bookmark",
    comment: "paste.loss.comment",
    note: "paste.loss.note",
    fieldRange: "paste.loss.fieldRange",
    trackedMove: "paste.loss.trackedMove",
  };
  function copyLossMessage(kinds: readonly string[] | null | undefined) {
    const known = (Array.isArray(kinds) ? kinds : []).filter((key: string) => LOSS_KEYS[key]);
    if (!known.length) return null;
    return t("headerFooter.copyLoss", { items: list(known.map((key: string) => t(LOSS_KEYS[key]))) });
  }

  async function setLinked(band: string, linked: boolean, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page) return false;
    const state = linkState(band, page);
    const reason = bandCommandReason(linkRow(band)!, state);
    if (reason) {
      ed.setStatus(reason, "error");
      return false;
    }
    if (state!.linked === linked) return true;
    const focus = ed.selection?.focus;
    let loss: string | null = null;
    const applied = await ed.runEdit(
      () => {
        const result = ed.doc!.setRunningLinked(band, page.pageNumber, linked, focus?.node ?? "", focus?.offset ?? 0);
        loss = copyLossMessage(result.pasteLoss);
        return result;
      },
      { gate: true, keepView: true },
    );
    if (!applied) return false;
    if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    const done =
      band === "header"
        ? linked ? t("headerFooter.headerLinked") : t("headerFooter.headerUnlinked")
        : linked ? t("headerFooter.footerLinked") : t("headerFooter.footerUnlinked");
    ed.setStatus(loss ? `${done} ${loss}` : done);
    return true;
  }

  function toggleLinked(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    const state = linkState(band, page);
    return setLinked(band, state?.linked !== true, page);
  }

  async function removeBand(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page) return false;
    const reason = bandCommandReason(removeRow(band)!, linkState(band, page));
    if (reason) {
      ed.setStatus(reason, "error");
      return false;
    }
    if (ed.blockMutationInViewing()) return false;
    if (ed.runningEditBand) exitRunningEdit();
    const applied = await ed.runEdit(() => ed.doc!.removeRunningContent(band, page.pageNumber, "", 0), {
      gate: true,
      keepView: true,
    });
    if (applied) ed.setStatus(band === "header" ? t("headerFooter.headerRemoved") : t("headerFooter.footerRemoved"));
    return applied;
  }

  async function insertPageNumber(
    band: string,
    align: string,
    page: HeaderFooterPage | null = runningEditPageOrView(),
    ofTotal = false,
  ) {
    if (!ed.doc || !page) return false;
    if (ed.blockMutationInViewing()) return false;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(t("headerFooter.notTrackable"), "error");
      return false;
    }
    const previous = { band: ed.runningEditBand, page: ed.runningEditPage };
    setRunningContext(band, page);
    let result: EditResult;
    try {
      const words = ofTotal ? splitPageOfTotal(t("pageNumber.ofTotalPattern", { page: "{page}", pages: "{pages}" })) : null;
      result = words
        ? ed.doc.insertRunningPageNumber(band, page.pageNumber, align, words.before, words.between, words.after)
        : ed.doc.insertRunningPageNumber(band, page.pageNumber, align);
    } catch (err) {
      if (previous.band) setRunningContext(previous.band, { pageNumber: previous.page });
      else exitRunningEdit();
      const message = String((err as Error | null | undefined)?.message ?? err);
      ed.setStatus(
        /table/.test(message) ? t("headerFooter.pageNumberEdgeTable") : t("headerFooter.bandChangeFailed", { message }),
        "error",
      );
      return false;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    enterRunningEdit(band, node, offset, page);
    ed.setStatus(band === "header" ? t("headerFooter.pageNumberInHeader") : t("headerFooter.pageNumberInFooter"));
    return true;
  }

  function reflectBandBar(band: string, page: HeaderFooterPage | null) {
    const state = linkState(band, page);
    const reason = bandCommandReason(linkRow(band)!, state);
    const variants: HeaderFooterVariants = ed.headerFooterSettings?.variantState?.(page) ?? {};
    const removeReason = bandCommandReason(removeRow(band)!, state);
    setBar({
      link: {
        checked: state?.linked === true,
        disabled: !!reason,
        title: reason || (band === "header" ? t("runningBand.linkHeaderTitle") : t("runningBand.linkFooterTitle")),
      },
      firstPage: variants.firstPage === true,
      oddEven: variants.evenOdd === true,
      removeBand: band,
      removeReason,
    });
    reflectBandTab(band, state, reason, removeReason, variants);
  }

  function placeBandBar(
    page: HeaderFooterPage,
    band: string,
    bands: { top: number; bottom: number },
    sy: number,
  ) {
    if (!page?.wrap) return;
    barBand = band;
    const edge = Math.round((band === "header" ? bands.top : bands.bottom) * sy);
    setBar({
      host: page.wrap,
      footer: band === "footer",
      top: band === "header" ? `${edge + 4}px` : "auto",
      bottom: band === "footer" ? `${edge + 4}px` : "auto",
    });
    reflectBandBar(band, page);
    setBar({ shown: true });
  }

  function hideBandBar() {
    setBar({ shown: false });
    barBand = null;
  }

  async function fromBar(action: () => unknown) {
    await action();
    if (ed.runningEditBand) ed.focusEditorSurface();
  }

  const hooks = headerFooterHooks(scope);
  hooks.marker = pressRunningMarker;
  hooks.link = (checked) => {
    const band = barBand ?? ed.runningEditBand;
    if (band) void fromBar(() => setLinked(band, checked));
  };
  hooks.firstPage = () => {
    void fromBar(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("firstPage");
      if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    });
  };
  hooks.close = () => void exitRunningEdit();
  const popover = definePopover("runningBand", () => {
    if (barBand) reflectBandBar(barBand, runningEditPageOrView());
  }, {}, scope);
  const chooseActions: Record<string, (align?: string) => unknown> = {
    oddEven: async () => {
      await ed.headerFooterSettings?.toggleVariant?.("evenOdd");
      if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    },
    align: (align) => insertPageNumber(barBand ?? ed.runningEditBand ?? "footer", align as string),
    pageOfTotal: () => insertPageNumber(barBand ?? ed.runningEditBand ?? "footer", "center", undefined, true),
    pageNumberHere: () => ed.insertFieldAtCaret("page"),
    settings: () => ed.headerFooterSettings?.open?.(true),
    removeHeader: () => removeBand("header"),
    removeFooter: () => removeBand("footer"),
  };
  hooks.choose = (item, align) => {
    const action = chooseActions[item];
    if (!action) return;
    if ((item === "removeHeader" || item === "removeFooter") && bar().removeReason) {
      ed.setStatus(bar().removeReason, "error");
      return;
    }
    closePopover(popover);
    void fromBar(() => action(align));
  };

  const hfTab = () => ed.ribbonTabs.find((tab) => tab.dataset.tab === "headerFooter") ?? null;
  let tabBeforeBand: string | null = null;

  function selectedRibbonTab() {
    return ed.ribbonTabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.tab ?? "home";
  }

  function showBandTab() {
    const tab = hfTab();
    if (!tab) return;
    if (tab.disabled) {
      tabBeforeBand = selectedRibbonTab();
      reflectControl(tab, { disabled: false, title: null }, scope);
    }
    if (selectedRibbonTab() !== "headerFooter") ed.selectRibbonTab?.("headerFooter");
  }

  function hideBandTab() {
    const tab = hfTab();
    if (!tab || tab.disabled) return;
    reflectControl(tab, { disabled: true, title: t("documentChrome.headerFooter.title") }, scope);
    if (tab.getAttribute("aria-selected") === "true") ed.selectRibbonTab?.(tabBeforeBand ?? "home");
    tabBeforeBand = null;
  }

  function reflectBandTab(
    band: string,
    state: ReturnType<typeof linkState>,
    linkReason: string,
    removeReason: string,
    variants: HeaderFooterVariants,
  ) {
    runningBandSlice.set(scope, {
      tab: {
        band,
        linked: state?.linked === true,
        linkReason,
        removeReason,
        firstPage: variants.firstPage === true,
        evenOdd: variants.evenOdd === true,
      },
    });
  }

  const fromTab = (action: () => unknown) => () => void fromBar(action);
  const redraw = () => {
    if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
  };
  const tabActions: Record<string, () => void> = {
    header: fromTab(() => editRunningContent("header", runningEditPageOrView())),
    footer: fromTab(() => editRunningContent("footer", runningEditPageOrView())),
    remove: fromTab(() => removeBand(ed.runningEditBand ?? "header")),
    date: fromTab(() => ed.insertFieldAtCaret("date")),
    field: () => ed.openFieldDialog(),
    picture: () => ed.insertImageFromFile(),
    position: () => ed.headerFooterSettings?.open?.(true),
    oddEven: fromTab(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("evenOdd");
      redraw();
    }),
    firstPage: fromTab(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("firstPage");
      redraw();
    }),
    link: fromTab(() => toggleLinked(ed.runningEditBand ?? "header")),
    close: () => void exitRunningEdit(),
  };
  hooks.tab = (control) => tabActions[control]?.();
  const pageNumberRuns: (() => unknown)[] = [
    ...PAGE_NUMBER_POSITIONS.map((row) => () => insertPageNumber(row.band, row.align)),
    () => insertPageNumber(PAGE_OF_TOTAL.band, PAGE_OF_TOTAL.align, undefined, true),
    () => ed.insertFieldAtCaret("page"),
  ];
  const pageNumberMenu = definePopover("hfPageNumber", () => {}, {}, scope);
  hooks.pageNumber = (index) => {
    const run = pageNumberRuns[index];
    if (!run) return;
    pageNumberMenu.close();
    void fromBar(run);
  };

  function surfaceRows() {
    return [
      ...BAND_COMMANDS.map((row) => ({
        command: row.command,
        get label() {
          return bandCommandLabel(row, linkState(row.band));
        },
        kw:
          row.action === "link"
            ? `link to previous same as previous section ${row.band} unlink inherit`
            : `remove delete ${row.band} running section`,
        buttons: (): HTMLElement[] => [],
        requires: "doc",
        run: () => void (row.action === "link" ? toggleLinked(row.band) : removeBand(row.band)),
      })),
      ...PAGE_NUMBER_POSITIONS.map((row) => ({
        command: row.command,
        get label() {
          return t(row.labelKey);
        },
        kw: `page number numbering ${row.band} ${row.align} position insert field`,
        buttons: (): HTMLElement[] => [],
        requires: "doc",
        run: () => void insertPageNumber(row.band, row.align),
      })),
      {
        command: PAGE_OF_TOTAL.command,
        get label() {
          return t(PAGE_OF_TOTAL.labelKey);
        },
        kw: "page x of y number count total numpages footer insert field",
        buttons: (): HTMLElement[] => [],
        requires: "doc",
        run: () => void insertPageNumber(PAGE_OF_TOTAL.band, PAGE_OF_TOTAL.align, undefined, true),
      },
    ];
  }

  const headerFooterBand = { insertPageNumber, linkState, removeBand, setLinked, surfaceRows, toggleLinked };
  ed.headerFooterBand = headerFooterBand;

  return {
    headerFooterBand,
    blockedFromPageSetup, deleteSelectedObject, drawRunningBands, editRunningContent,
    exitRunningEdit, hideRunningMarker, insertNote, pageInView, runningBandAt,
    runningEditPageOrView, setObjectWrap, setRunningContext, updateRunningMarker,
  };
}
