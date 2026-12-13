// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The read-only half of Document properties: `docProps/app.xml` and the parts of
// `docProps/core.xml` nobody edits, projected onto the dialog's definition list.
//
// Extracted from `main.js` to pay for the version history panel under the line
// ratchet (`module_seams.test.mjs`) — the file was at its ceiling with zero
// slack — and it is a clean thing to take out because it is a PROJECTION and
// nothing else: one engine getter's JSON in, seventeen `<dd>` elements out, no
// state, no commands, no transactions. The EDITABLE half (the six fields, Apply,
// and the transaction it runs) stays in `main.js` with the edit path it belongs
// to.
//
// The English here is the English that was in `main.js`; this is a move, not a
// rewrite. Routing "Not set" and the four saved-count words through the
// catalogue is a separate change, and mixing it in would have made a pure move
// unreviewable.
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { defineModal, type ModalController, type ModalOptions } from "./modal";
import { reflectControl } from "./control_state";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

type MetadataRecord = Record<string, unknown>;

interface CustomMetadataProperty {
  name?: string;
  value?: unknown;
}

interface DocumentMetadataJson {
  core?: MetadataRecord;
  app?: MetadataRecord;
  custom?: unknown;
}

/** One `<dd>` as it shows: the value or "Not set", whether it is empty, and its tooltip. */
export interface MetadataValueView {
  text: string;
  empty: boolean;
  title: string | null;
}

/** The read-out's fields, by the key the dialog's `<dd>` shows. */
export type MetadataField =
  | "created" | "modified" | "lastModifiedBy" | "lastPrinted" | "revision" | "language" | "contentStatus" | "version"
  | "application" | "appVersion" | "template" | "company" | "manager" | "totalTime" | "savedStats";

/** The Document properties dialog: the six editable fields as typed, and the read-out (null until the first
 *  document fills it, when each cell says "Not set" in the markup's words). */
export const propertiesSlice = defineSlice("documentProperties", () => ({
  fields: { title: "", creator: "", subject: "", category: "", keywords: "", description: "" } as Readonly<Record<string, string>>,
  readout: null as Readonly<Record<MetadataField, MetadataValueView>> | null,
  custom: [] as readonly { name: string; value: string }[],
}));

/** The dialog's buttons, for its component. */
export const propertiesHooks = defineLocal("documentProperties", () => ({
  close: (): void => {},
  apply: (): void => {},
}));

/** One `<dd>`: the value, or "Not set" marked as empty. An absent value is
 *  stated rather than left blank — a blank cell is indistinguishable from a
 *  cell that failed to fill. */
function displayMetadataValue(
  value: unknown,
  formatter: (value: unknown) => string = String,
): MetadataValueView {
  const hasValue = value !== null && value !== undefined && value !== "";
  return { text: hasValue ? formatter(value) : "Not set", empty: !hasValue, title: hasValue ? String(value) : null };
}

/** A metadata date in the reader's locale, or the raw string when the producer
 *  wrote something `Date` cannot parse — which happens, and showing it is more
 *  use than showing "Invalid Date". */
function formatMetadataDate(value: unknown): string {
  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** A custom property's value. `bool` is the one typed kind the engine reports
 *  that has no useful string form of its own. */
function customMetadataValue(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const typed = value as { type?: unknown; value?: unknown };
  if (typed.type === "bool") return typed.value ? "True" : "False";
  return (typed.value ?? "") as string;
}

export interface MetadataReadout {
  reflect(doc: WasmDocument): void;
}

/**
 * Builds the read-out and returns the one function that fills it.
 *
 * Complexity: O(custom properties) — the fixed fields are a constant number of
 * assignments, and `documentMetadata()` is one engine call that does not walk the
 * document body.
 *
 * @returns {{reflect: (doc: object) => void}}
 */
export function createMetadataReadout(scope: DocsScope = currentScope()): MetadataReadout {
  return {
    reflect(doc) {
      const metadata = JSON.parse(doc.documentMetadata()) as DocumentMetadataJson;
      const core = metadata.core ?? {};
      const app = metadata.app ?? {};

      const savedCounts = ([
        ["pages", app.pages],
        ["words", app.words],
        ["characters", app.characters],
        ["paragraphs", app.paragraphs],
      ] as [string, unknown][])
        .filter(([, value]) => value !== null && value !== undefined)
        .map(([label, value]) => `${Number(value).toLocaleString()} ${label}`)
        .join(" · ");
      const readout: Record<MetadataField, MetadataValueView> = {
        created: displayMetadataValue(core.created, formatMetadataDate),
        modified: displayMetadataValue(core.modified, formatMetadataDate),
        lastModifiedBy: displayMetadataValue(core.lastModifiedBy),
        lastPrinted: displayMetadataValue(core.lastPrinted, formatMetadataDate),
        revision: displayMetadataValue(core.revision),
        language: displayMetadataValue(core.language),
        contentStatus: displayMetadataValue(core.contentStatus),
        version: displayMetadataValue(core.version),

        application: displayMetadataValue(app.application),
        appVersion: displayMetadataValue(app.appVersion),
        template: displayMetadataValue(app.template),
        company: displayMetadataValue(app.company),
        manager: displayMetadataValue(app.manager),
        totalTime: displayMetadataValue(
          app.totalTime,
          (minutes) => `${Number(minutes).toLocaleString()} min`,
        ),
        savedStats: displayMetadataValue(savedCounts),
      };

      const custom: CustomMetadataProperty[] = Array.isArray(metadata.custom) ? metadata.custom : [];
      propertiesSlice.set(scope, {
        readout,
        custom: custom.map((property) => ({
          name: property.name ?? "",
          value: customMetadataValue(property.value) || "Not set",
        })),
      });
    },
  };
}

/** `docProps/core.xml` field → the input that edits it. Word's own Properties
 *  dialog offers exactly these six; the rest of `core.xml` is producer-written
 *  and read-only above. */
export const EDITABLE_FIELDS: readonly (readonly [string, string])[] = Object.freeze([
  ["title", "propTitle"],
  ["creator", "propCreator"],
  ["subject", "propSubject"],
  ["category", "propCategory"],
  ["keywords", "propKeywords"],
  ["description", "propDescription"],
] as const);

export interface PropertiesDialogDeps {
  registerModal?(element: HTMLElement, options: ModalOptions): ModalController;
  getDoc(): WasmDocument | null | undefined;
  runEdit(run: () => EditResult, options?: { gate?: boolean }): Promise<unknown>;
}

export interface PropertiesDialog {
  toggle(open?: boolean): void;
  fill(): void;
}

/**
 * The Document properties dialog: the six editable fields, the read-out beside
 * them, and the one transaction Apply runs.
 *
 * Moved out of `main.js` with the read-out, because splitting one dialog across
 * two files is worse than moving it whole — and because the pane the File page
 * shows and the dialog are the SAME element (`file_pane.mjs`), so "fill this from
 * the document" has to be one function with one caller shape, or the pane shows
 * the previous document's values.
 *
 * Complexity: O(fields) to fill, plus the read-out's O(custom properties). Apply
 * is one engine operation.
 *
 * @param {object} deps
 * @param {(element: Element, options: object) => object} deps.registerModal
 * @param {() => object|null} deps.getDoc
 * @param {(run: () => object, options?: object) => Promise<unknown>} deps.runEdit
 *        the editor's one gated edit path, so Apply is an ordinary undoable
 *        transaction rather than a second write route.
 */
export function createPropertiesDialog({ getDoc, runEdit }: PropertiesDialogDeps): PropertiesDialog {
  const scope = currentScope();
  const readout = createMetadataReadout(scope);
  const button = () => elementOf<HTMLButtonElement>(scope, "propertiesBtn");
  const modal: ModalController = defineModal("properties", {
    initialFocus: () => elementOf(scope, `field:${EDITABLE_FIELDS[0]?.[1]}`),
    fallbackFocus: () => button(),
  }, scope);

  /** Loads the dialog from the open document. Also the File page's pane hook:
   *  the pane fills itself when it is shown, because the element is shared. */
  function fill() {
    const doc = getDoc();
    if (!doc) return;
    const current = JSON.parse(doc.documentProperties()) as Record<string, string | null | undefined>;
    propertiesSlice.set(scope, { fields: Object.fromEntries(EDITABLE_FIELDS.map(([key]) => [key, current[key] ?? ""])) });
    readout.reflect(doc);
  }

  function toggle(open?: boolean) {
    const show = open ?? !modal.isOpen;
    if (show === modal.isOpen) return;
    if (show) fill();
    reflectControl(button(), { expanded: show }, scope);
    if (show) modal.open();
    else modal.close();
  }

  button()?.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  }, { signal: scope.signal });
  const hooks = propertiesHooks(scope);
  hooks.close = () => toggle(false);
  hooks.apply = async () => {
    const doc = getDoc();
    if (!doc) return;
    const current = JSON.parse(doc.documentProperties()) as Record<string, string | null>;
    const typed = propertiesSlice.get(scope).fields;
    for (const [key] of EDITABLE_FIELDS) {
      const value = (typed[key] ?? "").trim();
      current[key] = value ? value : null;
    }
    await runEdit(() => doc.setDocumentProperties(JSON.stringify(current)), { gate: true });
    toggle(false);
  };

  return { toggle, fill };
}
