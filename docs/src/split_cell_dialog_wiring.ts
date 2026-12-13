// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { defineModal, type ModalController, type ModalOptions } from "./modal";
import { onButton } from "./popover_manager";
import { currentScope, defineLocal, elementOf, type DocsScope } from "./scope";

/** The split cell dialog's own buttons, by the name each is rendered under: the handler `bindSplitCellDialog`
 *  gives it, which `SplitCellDialog` runs on its press. */
export const splitCellButtons = defineLocal("splitCellButtons", () => new Map<string, (event: MouseEvent) => void>());

const OWN_BUTTONS = ["splitCellClose", "splitCellCancel", "splitCellConfirm"] as const;

/** `bindSplitCellDialog`'s `registerModal`, for the dialog `SplitCellDialog` renders under the key `splitCell`. */
export function splitCellRegisterModal(scope: DocsScope): (element: HTMLElement, options?: ModalOptions) => ModalController {
  return (_element, options) => defineModal("splitCell", options, scope);
}

/** `bindSplitCellDialog`'s `onButton`: the dialog's own buttons hand their handler to the component, any other
 *  control (the Table band's Split cell) is wired as before. */
export function splitCellOnButton(scope: DocsScope): (el: Element, handler: (event: MouseEvent) => void) => void {
  return (el, handler) => {
    const own = OWN_BUTTONS.find((name) => elementOf(scope, name) === el);
    if (own) splitCellButtons(scope).set(own, handler);
    else onButton(el, handler);
  };
}

export function installSplitCellDialogWiring() {
  const scope = currentScope();
  const el = <T extends HTMLElement>(name: string): T => elementOf<T>(scope, name)!;
  return {
    get splitCellDialog() { return el<HTMLElement>("modal:splitCell"); },
    get splitCellClose() { return el<HTMLButtonElement>("splitCellClose"); },
    get splitCellCancel() { return el<HTMLButtonElement>("splitCellCancel"); },
    get splitCellConfirm() { return el<HTMLButtonElement>("splitCellConfirm"); },
    get splitCellRows() { return el<HTMLInputElement>("splitCellRows"); },
    get splitCellColumns() { return el<HTMLInputElement>("splitCellColumns"); },
  };
}
