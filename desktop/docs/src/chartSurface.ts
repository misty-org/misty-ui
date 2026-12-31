// SPDX-License-Identifier: Apache-2.0

// Compact-mode chart surface coordinator: bridges chart selection/editing
// between the document canvas and React `DocsSidePanels` / `DocsModalHost`.

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { openDocsPanel, setDocsUi } from "./docsUiStore";
import { currentScope, defineLocal, defineSlice } from "./scope";

export interface ChartPaletteView {
  palette: string;
  checked: boolean;
  tabIndex: number;
  labelKey: string;
  disabled: boolean;
  swatches: readonly string[];
}

export const chartGallerySlice = defineSlice("chartGallery", () => ({
  role: "group" as "group" | "radiogroup",
  palettes: [] as readonly ChartPaletteView[],
}));

export const chartBandHooks = defineLocal("chartBand", () => ({
  editData: (): void => {},
  settings: (): void => {},
  menu: (_button: HTMLElement, _commandId: string): void => {},
  style: (_palette: string): void => {},
}));

export interface ChartSurfaceSelection {
  node: string;
  kind: string;
  mode: string;
}

export interface ChartSurfaceIo {
  doc: () => WasmDocument | null | undefined;
  selection: () => ChartSurfaceSelection | null;
  apply: (result: unknown) => Promise<unknown>;
  blocked: () => boolean;
  blockedReason: () => string;
  setStatus: (text: string, kind?: string) => void;
  t: (key: string, params?: Record<string, unknown>) => string;
  registerModal?: unknown;
  returnFocus: () => void;
  showMenu: (button: HTMLElement, commands: readonly object[]) => void;
  reflectTab: (tab: HTMLElement, state: { enabled: boolean; reasonKey: string }) => void;
  selectTab: (name: string) => void;
}

export function createChartSurface(io: ChartSurfaceIo) {
  const scope = currentScope();

  function openData(node?: string): boolean {
    const target = node ?? io.selection()?.node;
    if (!target) return false;
    setDocsUi({ modal: { kind: "chartData" } }, scope);
    return true;
  }

  function openPanel(): void {
    openDocsPanel("chart", scope);
  }

  function sync(): void {
    // React toolbar & side panel reflect chart selection reactively via docsUiSlice.
  }

  async function insertAndOpen(
    insert: () => Promise<boolean>,
    _onSelect?: (chart: { node: string; kind: string; anchored?: boolean }) => void,
  ): Promise<boolean> {
    const ok = await insert();
    if (ok) openPanel();
    return ok;
  }

  return {
    openData,
    openPanel,
    sync,
    insertAndOpen,
    commands: () => [],
    contextCommands: () => [],
    insertCommands: () => [],
    isOpen: () => false,
  };
}
