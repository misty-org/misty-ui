// SPDX-License-Identifier: Apache-2.0

import { defineModal } from "./modal";
import { localizeShortcutGlyphs } from "./shortcutLabels";
import { engineVersion } from "../pkg/misty_docs_wasm";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { announceSettings } from "./settingsRefresh";
import { commit, currentScope, defineLocal, defineSlice, type DocsScope } from "./scope";
import { setRootAttribute } from "./rootState";
import { reflectControl } from "./controlState";

const PRODUCT_DEFAULTS: Record<string, unknown> = {
  theme: "system",
  accent: "",
  autosave: true,
  spellCheck: true,
  grammarCheck: true,
  authorName: "",
  authorInitials: "",
};

function refreshStylePreviews(): void {}
function setPaneRenderer(_fn: () => void): void {}
function showSettingsPane(): boolean {
  return false;
}

export interface SettingsEdSettings {
  theme?: string;
  accent?: string;
  autosave?: boolean;
  spellCheck?: boolean;
  grammarCheck?: boolean;
  authorName?: string;
  authorInitials?: string;
  [key: string]: unknown;
}

export const SETTINGS_PAGES = Object.freeze(["general", "proofing", "autocorrect", "saving", "about"] as const);

export const settingsSlice = defineSlice("settings", () => ({
  page: "general" as string,
  aboutVersion: "—",
  theme: null as string | null,
  accent: "",
  customAccent: "#3355c4",
  authorName: "",
  authorInitials: "",
  autosave: true,
  spellCheck: true,
  grammarCheck: true,
}));

export interface SettingsHooks {
  selectTheme(theme: string, focus?: boolean): void;
  pickAccent(accent: string): void;
  setAuthorName(name: string): void;
  setAuthorInitials(initials: string): void;
  setAutosave(on: boolean): void;
  clearDrafts(): void;
  setSpellCheck(on: boolean): void;
  setGrammarCheck(on: boolean): void;
  reset(): void;
  close(): void;
  showPage(page: string | undefined, focus?: boolean): void;
}

export const settingsHooks = defineLocal("settingsHooks", () => ({ hooks: null as SettingsHooks | null }));

export function reflectProofingSwitch(which: "spell" | "grammar", on: boolean, scope: DocsScope = currentScope()): void {
  settingsSlice.set(scope, which === "spell" ? { spellCheck: on } : { grammarCheck: on });
}

export interface EditorSettingsEd {
  doc: WasmDocument | null;
  settings: SettingsEdSettings;
  filePageBody: HTMLElement | null;
  settingsBtn: HTMLButtonElement;
  EDITOR_KEYBOARD_PLATFORM: string | undefined;
  versionHistory: { reflect(): void };
  reflowView: { setEnabled(): void };
  saveSettings(): void;
  setDraftStatus(text: string, kind?: string, title?: string): void;
  noteDraftDirty(): void;
  queueDraftWork(work: () => unknown): Promise<unknown> | unknown;
  refreshDraftOffers(): unknown;
  clearAllDrafts(options?: { confirm?: boolean }): Promise<unknown> | unknown;
  setSpellCheckEnabled(on: boolean): void;
  setGrammarCheckEnabled(on: boolean): void;
  renderFilePage(): void;
  updateStats(): void;
}

export function createSettings(ed: EditorSettingsEd) {
  const scope = currentScope();
  let booting = true;
  const write = (patch: Partial<ReturnType<typeof settingsSlice.get>>) => {
    if (booting) settingsSlice.set(scope, patch);
    else commit(() => settingsSlice.set(scope, patch));
  };

  function applyActiveAuthorToDocument() {
    if (!ed.doc) return;
    const name = String(ed.settings.authorName ?? "").trim();
    const initials = String(ed.settings.authorInitials ?? "").trim();
    ed.doc.setActiveAuthor(name || "You", initials || undefined, undefined);
  }
  function reflectAuthorFields() {
    settingsSlice.set(scope, {
      authorName: String(ed.settings.authorName ?? ""),
      authorInitials: String(ed.settings.authorInitials ?? ""),
    });
  }

  function applySettings() {
    const theme = ed.settings.theme;
    const accent = ed.settings.accent;
    setRootAttribute("html", "data-theme", theme === "system" ? null : String(theme), scope);
    // Chrome accent stays unified on Misty's --misty-theme-* graytone tokens.
    refreshStylePreviews();

    settingsSlice.set(scope, {
      theme: theme ?? null,
      accent: String(accent ?? ""),
      customAccent: String(accent),
    });
    reflectAuthorFields();
    settingsSlice.set(scope, {
      autosave: ed.settings.autosave !== false,
    });
    ed.versionHistory.reflect();
    settingsSlice.set(scope, {
      spellCheck: ed.settings.spellCheck !== false,
      grammarCheck: ed.settings.grammarCheck !== false,
    });
    applyActiveAuthorToDocument();
  }

  function setAutosave(on: boolean) {
    ed.settings.autosave = on;
    settingsSlice.set(scope, { autosave: on });
    ed.saveSettings();
    if (ed.settings.autosave) {
      ed.setDraftStatus("");
      ed.noteDraftDirty();
      void ed.queueDraftWork(() => ed.refreshDraftOffers());
    } else {
      void ed.clearAllDrafts({ confirm: false });
      ed.setDraftStatus("Autosave off", "off", "Autosave is off. Turn it back on in Settings ▸ Autosave.");
    }
    ed.versionHistory.reflect();
  }

  function selectTheme(theme: string, _focus = false) {
    settingsSlice.set(scope, { theme });
    ed.settings.theme = theme;
    ed.saveSettings();
    applySettings();
  }

  const settingsModal = defineModal("settings", {
    fallbackFocus: () => ed.settingsBtn,
    onOpen: () => announceSettings("open", undefined, scope),
  }, scope);

  function toggleSettings(open?: boolean) {
    const show = open ?? !settingsModal.isOpen;
    if (show === settingsModal.isOpen) return;
    reflectControl(ed.settingsBtn, { expanded: show }, scope);
    if (show) settingsModal.open();
    else settingsModal.close();
  }

  ed.settingsBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (showSettingsPane()) {
      ed.filePageBody?.querySelector<HTMLElement>('[data-file-pane="settings"]')?.focus();
      return;
    }
    toggleSettings();
  });

  function showSettingsPage(page: string | undefined, focus = false) {
    const known = SETTINGS_PAGES.some((tab) => tab === page);
    const current = known ? page! : SETTINGS_PAGES[0];
    write({ page: current });
    if (current === "about") reflectAboutPage();
  }
  function reflectAboutPage() {
    let version: string;
    try {
      version = engineVersion();
    } catch {
      version = "—";
    }
    write({ aboutVersion: version });
  }

  settingsHooks(scope).hooks = {
    selectTheme,
    pickAccent(accent) {
      ed.settings.accent = accent;
      ed.saveSettings();
      applySettings();
    },
    setAuthorName(name) {
      ed.settings.authorName = name;
      settingsSlice.set(scope, { authorName: name });
      ed.saveSettings();
      applyActiveAuthorToDocument();
    },
    setAuthorInitials(initials) {
      ed.settings.authorInitials = initials;
      settingsSlice.set(scope, { authorInitials: initials });
      ed.saveSettings();
      applyActiveAuthorToDocument();
    },
    setAutosave,
    clearDrafts: () => void ed.clearAllDrafts(),
    setSpellCheck: (on) => ed.setSpellCheckEnabled(on),
    setGrammarCheck: (on) => ed.setGrammarCheckEnabled(on),
    reset() {
      ed.settings = { ...PRODUCT_DEFAULTS };
      ed.saveSettings();
      applySettings();
    },
    close: () => toggleSettings(false),
    showPage: showSettingsPage,
  };

  showSettingsPage("general");
  applySettings();
  booting = false;
  setPaneRenderer(() => ed.renderFilePage());
  // The surfaces script fills in, once the rest of the editor's boot has run.
  queueMicrotask(() => {
    localizeShortcutGlyphs(scope.body, ed.EDITOR_KEYBOARD_PLATFORM);
    ed.reflowView?.setEnabled?.();
    if (ed.doc) ed.updateStats();
    ed.versionHistory?.reflect?.();
    reflectAuthorFields();
    showSettingsPage(settingsSlice.get(scope).page);
    announceSettings("relabel", undefined, scope);
  });

  return { applyActiveAuthorToDocument, showSettingsPage, toggleSettings };
}
