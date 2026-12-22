// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Forms: Protect form, and the roles that decide who fills which field
// (`docs/153` review.protect-form, shell.form-roles; `docs/109` RM-34).
//
// PROTECT FORM is ONLYOFFICE's `btnProtectForm` and Word's Restrict Editing ▸
// "Filling in forms" in one press: the document becomes forms-protected, so only
// its content controls and legacy form fields take input. It is the SAME
// restriction the Restrict Editing dialog installs (`document_protection.mjs`,
// ADR-059), written through the same engine call, so the two can never disagree
// about whether a form is protected. A restriction that carries a password is
// not toggled from here — lifting it needs the password, which is the dialog's
// to ask for — so the press opens that dialog instead.
//
// ROLES are ONLYOFFICE's roles manager (`btnManager` / "Manage roles" on their
// Forms tab): named, coloured roles, each control assigned to one, and "View
// form as" a role so a filler sees and fills only theirs. OOXML has nowhere to
// keep a role (`crates/misty-docs-wasm/src/form_roles.rs` says so in full), so
// they live in the engine's sidecar keyed by each control's `w:id`, and this
// module keeps that sidecar in this browser under the file's name and hands it
// to the engine when the file opens. They do NOT travel inside the .docx, and
// the dialog says so.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { readPref, writePref } from "./prefs";
import { defineModal } from "./modal";
import type { ModalOptions } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export interface FormRole {
  name: string;
  color: string;
}

export interface FormRolesSidecar {
  roles?: FormRole[];
  assignments?: Record<string, string>;
  fillingAs?: string;
}

export interface FormRoleRow {
  original?: string;
  name: string;
  color: string;
}

export interface FormRolesControl {
  role?: string | null;
  kind: string;
  title?: string;
  text?: string;
  paragraph?: string;
  start: number;
}

export interface FormRolesIo {
  getDoc(): WasmDocument | null;
  fileName(): string;
  runEdit(thunk: () => unknown, options?: object): Promise<boolean>;
  openRestrictEditing(): void;
  select(node: string, offset: number): void;
  setStatus(text: string, kind?: string): void;
  participantRefusal(): string;
  changed(): void;
  fallbackFocus: ModalOptions["fallbackFocus"];
  kindLabel(kind: string): string;
}

export interface FormRoles {
  isProtected(): boolean;
  open(): void;
  protectForm(): Promise<void>;
  reflect(): void;
  roles(): FormRole[];
}

/** The storage key for a file's roles. */
export function rolesStorageKey(name: string | null | undefined): string {
  return `misty-docs.formRoles.v1:${String(name || "untitled")}`;
}

/**
 * The sidecar to hand the engine after the roles dialog's edits.
 *
 * Pure: `rows` are the dialog's rows (`{original, name, color}`), `previous`
 * the sidecar the dialog opened on. A renamed role keeps its controls (the
 * assignments follow the rename); a removed one releases them to anyone; the
 * reader stops filling as a role that no longer exists.
 *
 * @param {{roles?: Array<{name: string, color: string}>, assignments?: Record<string, string>, fillingAs?: string}} previous
 * @param {ReadonlyArray<{original?: string, name: string, color: string}>} rows
 * @param {string} fillingAs
 */
export function nextRoles(
  previous: FormRolesSidecar | null | undefined,
  rows: ReadonlyArray<{ original?: string; name: string; color: string }>,
  fillingAs: string,
): FormRolesSidecar & { roles: FormRole[]; assignments: Record<string, string> } {
  const renamed = new Map<string, string>();
  const roles: FormRole[] = [];
  for (const row of rows) {
    const name = String(row.name ?? "").trim();
    if (!name) continue;
    if (row.original) renamed.set(row.original, name);
    roles.push({ name, color: String(row.color ?? "").replace(/^#/, "").toUpperCase() || "3355C4" });
  }
  const names = new Set(roles.map((role) => role.name));
  const assignments: Record<string, string> = {};
  for (const [control, role] of Object.entries(previous?.assignments ?? {})) {
    const next = renamed.get(role) ?? null;
    if (next && names.has(next)) assignments[control] = next;
  }
  const out: FormRolesSidecar & { roles: FormRole[]; assignments: Record<string, string> } = { roles, assignments };
  const fill = renamed.get(fillingAs) ?? fillingAs;
  if (fill && names.has(fill)) out.fillingAs = fill;
  return out;
}

/** Which controls the roles dialog lists for `filter`: `"*"` every control,
 *  `""` those assigned to no role (anyone's), else that role's. Pure. */
export function controlsForRole<T extends { role?: string | null }>(controls: T[], filter: string): T[] {
  if (filter === "*") return controls.slice();
  return controls.filter((control) => (control.role ?? "") === filter);
}

/** One role row of the dialog as it shows it: `key` keeps a row's identity while its name is edited. */
export interface FormRoleRowView extends FormRoleRow {
  key: number;
}

/** One listed field of the dialog: its words, and the Go to's name when it has a place to go. */
export interface FormRoleFieldView {
  label: string;
  goToLabel: string | null;
  paragraph: string | null;
  start: number;
}

/** What the Form roles dialog shows: the role rows as edited, the two selects' choices and values, and the
 *  fields the filter names (null while none, when the empty line shows). */
export const formRolesSlice = defineSlice("formRoles", () => ({
  rows: [] as readonly FormRoleRowView[],
  fillAs: "",
  fillAsOptions: [] as ReadonlyArray<readonly [string, string]>,
  filter: "*",
  filterOptions: [] as ReadonlyArray<readonly [string, string]>,
  fields: [] as readonly FormRoleFieldView[],
}));

/** The dialog's handlers, which `createFormRoles` installs for its component. */
export const formRolesHooks = defineLocal("formRolesHooks", () => ({
  add: (): void => {},
  remove: (_key: number): void => {},
  edit: (_key: number, _patch: Partial<FormRoleRow>): void => {},
  filter: (_value: string): void => {},
  fillAs: (_value: string): void => {},
  goTo: (_field: FormRoleFieldView): void => {},
  save: (): void => {},
  cancel: (): void => {},
}));

/** The element name a role row's name field is handed over under. */
export const formRoleNameRef = (key: number): string => `formRoleName:${key}`;

/**
 * Wires Protect form and the roles dialog.
 *
 * @param {object} io
 * @param {() => object|null} io.getDoc
 * @param {() => string} io.fileName the open file's name, which keys the roles
 * @param {(thunk: () => unknown, options?: object) => Promise<boolean>} io.runEdit
 * @param {() => void} io.openRestrictEditing
 * @param {(node: string, offset: number) => void} io.select
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @param {() => string} io.participantRefusal
 * @param {() => void} io.changed after the roles change (the controls' state moved)
 * @param {() => Element|null} io.fallbackFocus
 * @param {(kind: string) => string} io.kindLabel
 */
export function createFormRoles(io: FormRolesIo, scope: DocsScope = currentScope()): FormRoles {
  let opened: FormRolesSidecar | null = null;
  let loadedFor: WasmDocument | null = null;
  let nextKey = 0;
  const state = () => formRolesSlice.get(scope);

  function read(): FormRolesSidecar {
    const doc = io.getDoc();
    if (!doc || typeof doc.formRoles !== "function") return { roles: [], assignments: {} };
    try {
      return JSON.parse(doc.formRoles()) as FormRolesSidecar;
    } catch {
      return { roles: [], assignments: {} };
    }
  }

  /** The roles, for the properties dialog's select. */
  const roles = (): FormRole[] => read().roles ?? [];

  /** Hands a newly opened document the roles this browser kept for its file. */
  function reflect() {
    const doc = io.getDoc();
    if (!doc || doc === loadedFor) return;
    loadedFor = doc;
    const stored = readPref(rolesStorageKey(io.fileName()), "");
    if (!stored || typeof doc.setFormRoles !== "function") return;
    try {
      const parsed = JSON.parse(stored) as FormRolesSidecar;
      delete parsed.fillingAs;
      doc.setFormRoles(JSON.stringify(parsed));
    } catch {
      // A stored sidecar this build cannot read is dropped rather than applied.
    }
  }

  function persist(sidecar: FormRolesSidecar) {
    const { fillingAs: _ignored, ...kept } = sidecar;
    writePref(rolesStorageKey(io.fileName()), JSON.stringify(kept));
  }

  // ---- Protect form ---------------------------------------------------------------
  /** Whether the document is forms-protected and the restriction is enforced. */
  function isProtected() {
    const doc = io.getDoc();
    if (!doc) return false;
    try {
      const protection = JSON.parse(doc.documentProtection() ?? "null") as { edit?: unknown; enforcement?: unknown } | null;
      return protection?.edit === "forms" && protection?.enforcement === true;
    } catch {
      return false;
    }
  }

  async function protectForm() {
    const doc = io.getDoc();
    if (!doc) {
      io.setStatus(t("command.needsDocument"), "error");
      return;
    }
    const refusal = io.participantRefusal();
    if (refusal) {
      io.setStatus(refusal, "error");
      return;
    }
    let password: boolean = false;
    try {
      password = (JSON.parse(doc.protectionPassword?.() ?? "null") as { present?: unknown } | null)?.present === true;
    } catch {
      password = false;
    }
    if (password) {
      // Changing a passworded restriction needs the password: the dialog asks.
      io.openRestrictEditing();
      return;
    }
    const on = isProtected();
    const landed = await io.runEdit(() => (on ? doc.setDocumentProtection(undefined, false, false) : doc.setDocumentProtection("forms", true, false)));
    if (landed) io.setStatus(on ? t("forms.unprotected") : t("forms.protected"));
  }

  // ---- The roles dialog -----------------------------------------------------------
  const modal = defineModal("formRoles", {
    initialFocus: () => {
      const first = state().rows[0];
      return (first ? elementOf(scope, formRoleNameRef(first.key)) : null) ?? elementOf(scope, "formRolesAdd");
    },
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void apply(),
  }, scope);

  function roleRow(role: FormRole = { name: "", color: "3355C4" }, original = ""): FormRoleRowView {
    return { key: nextKey++, original, name: role.name, color: `#${String(role.color || "3355C4").toLowerCase()}` };
  }

  function rows(): FormRoleRow[] {
    return state().rows.map((row) => ({ original: row.original || "", name: row.name, color: row.color }));
  }

  function choose(options: ReadonlyArray<readonly [string, string]>, value: string): string {
    return options.some(([v]) => v === value) ? value : options[0]?.[0] ?? "";
  }

  /** The controls the filter names, each with a Go to. */
  function reflectFields() {
    const doc = io.getDoc();
    let controls: FormRolesControl[] = [];
    try {
      controls = JSON.parse(doc?.contentControls?.() ?? "[]") as FormRolesControl[];
    } catch {
      controls = [];
    }
    const shown = controlsForRole(controls, state().filter);
    const fields = shown.map((control): FormRoleFieldView => {
      const kind = io.kindLabel(control.kind);
      const label = control.title ? `${control.title} (${kind})` : `${kind}: ${control.text}`;
      return {
        label,
        goToLabel: control.paragraph ? t("a11yCheck.goToNamed", { name: label }) : null,
        paragraph: control.paragraph ?? null,
        start: control.start,
      };
    });
    formRolesSlice.set(scope, { fields });
  }

  function reflectFilter() {
    const names = rows()
      .map((row) => row.name.trim())
      .filter(Boolean);
    const current = state().filter || "*";
    const filterOptions: Array<[string, string]> = [["*", t("formRoles.allFields")], ["", t("formRoles.anyone")], ...names.map((name): [string, string] => [name, name])];
    const fillAsOptions: Array<[string, string]> = [["", t("formRoles.anyone")], ...names.map((name): [string, string] => [name, name])];
    formRolesSlice.set(scope, {
      filterOptions,
      filter: choose(filterOptions, current),
      fillAsOptions,
      fillAs: choose(fillAsOptions, state().fillAs),
    });
    reflectFields();
  }

  function open() {
    const doc = io.getDoc();
    if (!doc) {
      io.setStatus(t("command.needsDocument"), "error");
      return;
    }
    const refusal = io.participantRefusal();
    if (refusal) {
      io.setStatus(refusal, "error");
      return;
    }
    opened = read();
    formRolesSlice.set(scope, { rows: (opened.roles ?? []).map((role) => roleRow(role, role.name)), fillAs: opened.fillingAs ?? "", filter: "*" });
    reflectFilter();
    modal.open();
  }

  async function apply() {
    const doc = io.getDoc();
    if (!doc || !opened) return;
    const sidecar = nextRoles(opened, rows(), state().fillAs);
    try {
      doc.setFormRoles(JSON.stringify(sidecar));
    } catch (error) {
      io.setStatus(String((error as { message?: unknown } | null | undefined)?.message ?? error), "error");
      return;
    }
    persist(sidecar);
    io.changed();
    modal.close("apply");
    io.setStatus(sidecar.fillingAs ? t("formRoles.fillingAs", { role: sidecar.fillingAs }) : t("formRoles.saved"));
  }

  const hooks = formRolesHooks(scope);
  hooks.add = () => {
    const row = roleRow({ name: t("formRoles.newRole", { n: String(rows().length + 1) }), color: "3355C4" });
    commit(() => {
      formRolesSlice.set(scope, { rows: [...state().rows, row] });
      reflectFilter();
    });
    const name = elementOf<HTMLInputElement>(scope, formRoleNameRef(row.key));
    name?.select();
    name?.focus();
  };
  hooks.remove = (key) => {
    const list = state().rows;
    const at = list.findIndex((row) => row.key === key);
    const after = at >= 0 ? list[at + 1] : undefined;
    commit(() => {
      formRolesSlice.set(scope, { rows: list.filter((row) => row.key !== key) });
      reflectFilter();
    });
    const next = (after ? elementOf(scope, formRoleNameRef(after.key)) : null) ?? elementOf(scope, "formRolesAdd");
    next?.focus();
  };
  hooks.edit = (key, patch) => {
    formRolesSlice.set(scope, { rows: state().rows.map((row) => (row.key === key ? { ...row, ...patch } : row)) });
    if (patch.name !== undefined) reflectFilter();
  };
  hooks.filter = (value) => {
    formRolesSlice.set(scope, { filter: value });
    reflectFields();
  };
  hooks.fillAs = (value) => formRolesSlice.set(scope, { fillAs: value });
  hooks.goTo = (field) => {
    if (!field.paragraph) return;
    modal.close("goTo");
    io.select(field.paragraph, field.start);
  };
  hooks.save = () => void apply();
  hooks.cancel = () => modal.close("cancel");

  return { isProtected, open, protectForm, reflect, roles };
}
