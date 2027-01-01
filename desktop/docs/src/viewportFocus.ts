// SPDX-License-Identifier: Apache-2.0

export interface ViewportFocusGuardOptions {
  viewport: HTMLElement;
  pages: HTMLElement;
  lastSheet: () => Element | null | undefined;
  focus: () => void;
  caretToEnd: (extend: boolean) => void;
}

export function installViewportFocusGuard({ viewport, pages, lastSheet, focus, caretToEnd }: ViewportFocusGuardOptions): (event: MouseEvent) => boolean {
  const handle = (event: MouseEvent): boolean => {
    if (event.button !== 0) return false;
    if (event.target !== viewport && event.target !== pages) return false;
    event.preventDefault();
    const sheet = lastSheet();
    if (sheet && event.clientY > sheet.getBoundingClientRect().bottom) caretToEnd(event.shiftKey);
    focus();
    return true;
  };
  viewport.addEventListener("mousedown", handle);
  return handle;
}
