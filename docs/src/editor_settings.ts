// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Settings: theme, accent, reviewer identity, autosave and proofing switches,
// persisted, and the dialog that edits them; then localisation's start. Moved
// out of `main.js` unchanged (docs/177); it reaches the rest of the editor
// only through the context `ed`.
import { refreshStylePreviews } from "./style_preview";
import { defineModal } from "./modal";
import { t } from "./i18n";
import { startLocalisation } from "./locale_boot";
import { localizeShortcutGlyphs } from "./shortcut_labels";
import { registerPopover } from "./popover_manager";
import { DEFAULT_SETTINGS } from "./settings_defaults";
import { setPaneRenderer, showSettingsPane } from "./file_pane";
import { brandAccent } from "./appearance";
import { activeAuthor, hostIdentity } from "./host_identity";
import { engineVersion } from "../pkg/misty_docs_wasm";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { announceSettings } from "./settings_refresh";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import { setRootAttribute, setRootStyle } from "./root_state";
import { reflectControl } from "./control_state";

export interface SettingsEdSettings {
  language?: string;
  theme?: string;
  accent?: string;
  autosave?: boolean;
  spellCheck?: boolean;
  grammarCheck?: boolean;
  authorName?: string;
  authorInitials?: string;
  [key: string]: unknown;
}

/** The Settings pages, in the order the tabs show them. */
export const SETTINGS_PAGES = Object.freeze(["general", "proofing", "autocorrect", "saving", "about"] as const);

/** What the Settings dialog renders: the page on screen, the About page's engine version, the theme and accent as
 *  the visitor or the deployment set them, who is writing, and the switches `editor_settings` owns. */
export const settingsSlice = defineSlice("settings", () => ({
  page: "general" as string,
  aboutVersion: "—",
  theme: null as string | null,
  accent: "",
  accentPinned: false,
  customAccent: "#3355c4",
  pinReason: "",
  identityFixed: false,
  authorName: "",
  authorInitials: "",
  autosave: true,
  autosaveAllowed: true,
  spellCheck: true,
  grammarCheck: true,
}));

/** What the dialog's controls call, installed by `createSettings`. */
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

/** The proofing switches' state, from whichever surface turned spelling or grammar on or off. */
export function reflectProofingSwitch(which: "spell" | "grammar", on: boolean, scope: DocsScope = currentScope()): void {
  settingsSlice.set(scope, which === "spell" ? { spellCheck: on } : { grammarCheck: on });
}

export interface EditorSettingsEd {
  doc: WasmDocument | null;
  settings: SettingsEdSettings;
  filePageBody: HTMLElement | null;
  settingsBtn: HTMLButtonElement;
  AUTOSAVE_ALLOWED_HERE: boolean;
  EDITOR_KEYBOARD_PLATFORM: string | undefined;
  versionHistory: { reflect(): void };
  reflowView: { setEnabled(): void };
  pdfCommands?: { chip?: { reflect(): void } | null } | null;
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

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createSettings(ed: EditorSettingsEd) {
  const scope = currentScope();
  let booting = true;
  const write = (patch: Partial<ReturnType<typeof settingsSlice.get>>) => {
    if (booting) settingsSlice.set(scope, patch);
    else commit(() => settingsSlice.set(scope, patch));
  };

  // Who owns the accent: the deployment's `brand.json`, or the visitor. Read once,
  // before the first `applySettings()`, because a brand resolved after the first
  // paint was never resolved before it.
  const ACCENT_PIN = brandAccent(scope.html);

  /** Who is writing, onto the engine: the host identity when there is one (it is
   *  then the ONLY identity, `docs/175` §3.1), else the Settings name, else "You". */
  function applyActiveAuthorToDocument() {
    if (!ed.doc) return;
    const who = activeAuthor(ed.settings);
    ed.doc.setActiveAuthor(who.name, who.initials, who.id);
    // `people.xml` presenceInfo is OPT-IN (§6.2): only a host's `persist` puts an
    // id into a saved file, and without it nothing is called at all.
    if (who.persist && typeof ed.doc.setAuthorPersistence === "function") {
      ed.doc.setAuthorPersistence(who.persist.providerId, who.persist.userId);
    }
  }
  /** The two author fields: the visitor's, or the host's and disabled with why. */
  function reflectAuthorFields() {
    const identity = hostIdentity.identity;
    settingsSlice.set(scope, {
      identityFixed: Boolean(identity),
      authorName: identity ? identity.name : String(ed.settings.authorName ?? ""),
      authorInitials: identity ? (identity.initials ?? "") : String(ed.settings.authorInitials ?? ""),
    });
  }
  // A host identity arrives by message after boot (`docs/175` §3.2).
  hostIdentity.onChange(() => applySettings());

  /** Applies the current settings to the document root + reflects them in the panel. */
  function applySettings() {
    const theme = ed.settings.theme;
    const accent = ed.settings.accent;
    setRootAttribute("html", "data-theme", theme === "system" ? null : String(theme), scope);
    if (!ACCENT_PIN.pinned) setRootStyle("html", "--accent", String(accent), scope);
    // The gallery is built per document, but its legibility decisions were made
    // against whatever palette was live at the time.
    refreshStylePreviews();

    // `<input type="color">` only accepts `#rrggbb`. A host palette is validated to
    // hex by the generator, but a deployment could still carry something else, and a
    // rejected value leaves the swatch showing the LAST accepted colour — which
    // would be the visitor's. So an unusable value falls back to the stored one and
    // the control still says it is not the visitor's to change.
    const shown = ACCENT_PIN.pinned && /^#[0-9a-f]{6}$/i.test(ACCENT_PIN.accent) ? ACCENT_PIN.accent : String(accent);
    settingsSlice.set(scope, {
      theme: theme ?? null,
      accent: String(accent ?? ""),
      accentPinned: ACCENT_PIN.pinned,
      customAccent: shown,
      pinReason: t("branding.themeSetByHost"),
    });
    reflectAuthorFields();
    // A control that cannot do anything says why, rather than sitting there
    // looking operable (SKILL.md §10). In a host iframe autosave is off by
    // policy, not by preference.
    settingsSlice.set(scope, {
      autosave: ed.settings.autosave !== false,
      autosaveAllowed: ed.AUTOSAVE_ALLOWED_HERE,
    });
    // Version history rides on the autosave switch (ADR-038 / `docs/139` §18
    // question 2: one switch must not promise what the other has stopped doing),
    // so both switches and the retention numbers change what this entry says.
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
      // Off means off: the bytes go too, or "off" would only mean "stop adding".
      void ed.clearAllDrafts({ confirm: false });
      ed.setDraftStatus("Autosave off", "off", "Autosave is off. Turn it back on in Settings ▸ Autosave.");
    }
    // Version history rides this switch (ADR-038). Stored VERSIONS are left alone:
    // `clear()` above empties the draft slots only, and deleting a timeline as a
    // side effect of a switch is a destruction nobody asked for.
    ed.versionHistory.reflect();
  }

  function selectTheme(theme: string, focus = false) {
    settingsSlice.set(scope, { theme });
    if (focus) elementOf(scope, `settingsTheme:${theme}`)?.focus();
    ed.settings.theme = theme;
    ed.saveSettings();
    applySettings();
  }

  // Settings is a MODAL now, registered like every other dialog here. It was an
  // anchored popover with its own Escape handler and its own pointerdown light
  // dismiss — the hand-rolled dismissal `modal.mjs` exists to end — and it was
  // taller than the window, so scrolling it scrolled the document behind it. The
  // owner's report: "that panel doesn't make any sense now .. see dialog
  // instead". Registering it means Escape, the backdrop, the close button and
  // focus restoration are one path, Tab cannot walk out into the chrome behind
  // the scrim, and application shortcuts stop firing behind it.
  const settingsModal = defineModal("settings", {
    initialFocus: () => {
      const theme = settingsSlice.get(scope).theme;
      return theme === null ? null : elementOf(scope, `settingsTheme:${theme}`);
    },
    fallbackFocus: () => ed.settingsBtn,
    // Every route that opens the dialog (the gear, the palette, a status-bar
    // reveal, an AI entry point) refreshes its script-built parts.
    onOpen: () => announceSettings("open", undefined, scope),
  }, scope);

  function toggleSettings(open?: boolean) {
    const show = open ?? !settingsModal.isOpen;
    if (show === settingsModal.isOpen) return;
    reflectControl(ed.settingsBtn, { expanded: show }, scope);
    if (show) settingsModal.open();
    else settingsModal.close();
  }

  ed.settingsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    // The Settings DIALOG and the Settings PANE are the same element, and while
    // the File page is open it is parented INSIDE the page — opening the dialog
    // would raise a half-dialog out of a pane. One Settings, so the gear goes to
    // wherever it currently lives.
    if (showSettingsPane()) {
      ed.filePageBody?.querySelector<HTMLElement>('[data-file-pane="settings"]')?.focus();
      return;
    }
    toggleSettings();
  });

  // Settings pages (`docs/184` D3, Word Options' left navigation): one page on
  // screen at a time, in a frame whose height does not change between pages
  // (audit DIALOGS-09): General, Proofing, AutoCorrect, Saving, AI and add-ins,
  // About. Tabs with arrow-key movement; the chosen page is remembered for the
  // session. Works in the dialog and in the File page's Settings pane, which
  // are the same element.
  function showSettingsPage(page: string | undefined, focus = false) {
    const known = SETTINGS_PAGES.some((tab) => tab === page);
    const current = known ? page! : SETTINGS_PAGES[0];
    // Pages are `hidden`, not merely styled away: a hidden page's controls
    // leave the tab order and the accessibility tree with it.
    write({ page: current });
    if (focus) elementOf(scope, `settingsTab:${current}`)?.focus();
    if (current === "about") reflectAboutPage();
    elementOf(scope, "settingsBody")?.scrollTo?.(0, 0);
  }
  /** The engine's own version, compiled from its crate manifest, so About cannot
   *  name a build other than the one running. */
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
      ed.settings = { ...DEFAULT_SETTINGS };
      ed.saveSettings();
      applySettings();
    },
    close: () => toggleSettings(false),
    showPage: showSettingsPage,
  };

  showSettingsPage("general");
  applySettings();
  booting = false;
  // After `applySettings`, so the picker is built against the settings that were
  // actually loaded, and awaited nowhere: the editor draws in English and the
  // chosen language relabels it when its catalogue lands.
  // Locale (docs/124). After `applySettings`, so the picker sees the settings
  // that loaded; awaited nowhere, so the editor draws in English and relabels
  // when the catalogue lands. The counts are the one surface markup cannot
  // carry, so re-rendering them is what this hands over.
  setPaneRenderer(() => ed.renderFilePage());
  void startLocalisation({
    select: elementOf<HTMLSelectElement>(scope, "languageSelect"),
    // The footer control is a POPOVER, on the same manager the zoom presets use,
    // so the two footer controls dismiss, restore focus and stay mutually
    // exclusive by one implementation rather than two. The module owns the rest
    // of that control's DOM already, so it looks the elements up itself.
    registerPopover,
    settings: ed.settings,
    saveSettings: ed.saveSettings,
    onLocalised: () => {
      // Every relabel re-introduces ⌘ from the catalogue (`105` UX-009, #599).
      localizeShortcutGlyphs(scope.body, ed.EDITOR_KEYBOARD_PLATFORM);
      ed.reflowView.setEnabled(); // the width button's label is the STEP's, not markup's
      ed.pdfCommands?.chip?.reflect(); // the PDF layout chip names its layout in a sentence
      if (ed.doc) ed.updateStats();
      // The timeline's rows, day headings and disclosure are all script-built from
      // locale-shaped values, and the View entry's disabled reason is a sentence —
      // so this panel is one of the surfaces a relabel has to reach.
      ed.versionHistory.reflect();
      // The disabled fields' title is the reason's sentence, which just relabelled.
      reflectAuthorFields();
      // The page title is the chosen tab's name; the relabel reset it to General's.
      showSettingsPage(settingsSlice.get(scope).page);
      // And the parts of Settings built in script (the add-in rows, the AI
      // summary) were built in the previous language.
      announceSettings("relabel", undefined, scope);
    },
  });

  return { applyActiveAuthorToDocument, showSettingsPage, toggleSettings };
}
