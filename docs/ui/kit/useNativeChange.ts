// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, useRef } from "react";

/** A field's native `change` (a commit: Enter, leaving the field, a spinner step), which React's `onChange` (every
 *  keystroke) is not. Returns a ref callback that listens for it on the rendered field while it is mounted;
 *  `handler` is read when the event fires, so it may change between renders. `also` is another ref to hand the
 *  field to (`useElementRef`). */
export function useNativeChange<T extends HTMLElement>(handler: (event: Event) => void, also?: (element: T | null) => void) {
  const latest = useRef(handler);
  latest.current = handler;
  const controller = useRef<AbortController | null>(null);
  return useCallback(
    (element: T | null) => {
      controller.current?.abort();
      controller.current = null;
      also?.(element);
      if (!element) return;
      const listening = new AbortController();
      controller.current = listening;
      element.addEventListener("change", (event) => latest.current(event), { signal: listening.signal });
    },
    [also],
  );
}
