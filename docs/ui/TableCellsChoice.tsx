// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { useElementRef, useScope } from "../src/scope";
import { applyTableDialog, cancelTableDialog } from "../src/table_tools";

/** One radio of a table tools dialog, handed to the module as `name:value` so its dialog can focus the checked one. */
export function TableToolsRadio({ name, value, checked, label, onPick }: { name: string; value: string; checked: boolean; label: string; onPick: (value: string) => void }) {
  const ref = useElementRef<HTMLInputElement>(`${name}:${value}`);
  return (
    <label className="dialog-check">
      <input ref={ref} type="radio" name={name} value={value} checked={checked} onChange={() => onPick(value)} />
      <span>{label}</span>
    </label>
  );
}

/** A table tools dialog's buttons, as `onButton` wired them: the press keeps focus where it is, the click cancels
 *  or applies through the dialog `key` its module registered. */
export function useTableDialogButtons(key: string) {
  const scope = useScope();
  return {
    keep: (e: MouseEvent) => e.preventDefault(),
    cancel: (e: MouseEvent) => {
      e.preventDefault();
      cancelTableDialog(scope, key);
    },
    apply: (e: MouseEvent) => {
      e.preventDefault();
      applyTableDialog(scope, key);
    },
  };
}
