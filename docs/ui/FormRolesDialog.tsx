// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { formRoleNameRef, formRolesHooks, formRolesSlice, type FormRoleRowView } from "../src/form_roles";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

function FormRoleRowItem({ row }: { row: FormRoleRowView }) {
  const { t } = useT();
  const scope = useScope();
  const hooks = formRolesHooks(scope);
  const nameRef = useElementRef<HTMLInputElement>(formRoleNameRef(row.key));
  return (
    <li className="form-role-row" data-original={row.original ?? ""}>
      <input type="color" className="form-role-color" aria-label={t("formRoles.colour")} value={row.color} onChange={(event) => hooks.edit(row.key, { color: event.currentTarget.value })} />
      <input ref={nameRef} type="text" maxLength={64} className="form-role-name" aria-label={t("formRoles.name")} value={row.name} onChange={(event) => hooks.edit(row.key, { name: event.currentTarget.value })} />
      <button type="button" className="dialog-button" onClick={() => hooks.remove(row.key)}>
        {t("formRoles.remove")}
      </button>
    </li>
  );
}

/** `editor.html` line 1816: Forms ▸ Manage roles, from `formRolesSlice` (`form_roles.ts`). */
export function FormRolesDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("formRoles");
  const hooks = formRolesHooks(scope);
  const state = useSlice(formRolesSlice, (s) => s);
  const addRef = useElementRef<HTMLButtonElement>("formRolesAdd");
  return (
    <div id="formRolesDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="formRolesTitle" aria-describedby="formRolesDescription" {...overlay}>
      <section className="dialog-card form-roles-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="formRolesTitle">{t("formRoles.title")}</h2>
              <p id="formRolesDescription">{t("formRoles.descriptionShort")}</p>
            </div>
          </div>
          <button id="formRolesClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("formRoles.close")} onClick={() => hooks.cancel()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body form-roles-body">
          <ul id="formRolesList" className="form-role-list">
            {state.rows.map((row) => (
              <FormRoleRowItem key={row.key} row={row} />
            ))}
          </ul>
          <button ref={addRef} id="formRolesAdd" type="button" className="dialog-button" onClick={() => hooks.add()}>
            {t("formRoles.add")}
          </button>
          <label className="dialog-field">
            {t("formRoles.fillAs")}
            <select id="formRolesFillAs" className="dialog-select" value={state.fillAs} onChange={(event) => hooks.fillAs(event.currentTarget.value)}>
              {state.fillAsOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="dialog-field">
            {t("formRoles.showFields")}
            <select id="formRolesFilter" className="dialog-select" value={state.filter} onChange={(event) => hooks.filter(event.currentTarget.value)}>
              {state.filterOptions.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <ul id="formRolesFields" className="form-role-fields">
            {state.fields.length === 0 ? (
              <li className="form-role-empty">{t("formRoles.noFields")}</li>
            ) : (
              state.fields.map((field, at) => (
                <li key={at} className="form-role-field">
                  <span>{field.label}</span>
                  {field.goToLabel !== null ? (
                    <button type="button" className="dialog-button" aria-label={field.goToLabel} onClick={() => hooks.goTo(field)}>
                      {t("a11yCheck.goTo")}
                    </button>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="formRolesCancel" type="button" className="dialog-button" onClick={() => hooks.cancel()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button id="formRolesSave" type="button" className="dialog-button dialog-button-primary" onClick={() => hooks.save()}>
              {t("formRoles.save")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
