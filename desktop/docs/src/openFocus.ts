// SPDX-License-Identifier: Apache-2.0

export interface FocusOnOpenState {
  activeElement: Element | null;
  body: Element | null | undefined;
  editable: boolean;
  coarsePointer: boolean;
}

export function shouldFocusOnOpen({ activeElement, body, editable, coarsePointer }: FocusOnOpenState): boolean {
  if (!editable || coarsePointer) return false;
  return !activeElement || activeElement === body || activeElement === body?.parentElement;
}
