// SPDX-License-Identifier: Apache-2.0

import { Plugin, PluginKey } from "@tiptap/pm/state";

export function clampCaretLabels(root: HTMLElement) {
  const labels = root.querySelectorAll<HTMLElement>(".collaboration-carets__label");
  if (!labels.length) return;
  const edge = root.getBoundingClientRect().right;
  labels.forEach((l) => {
    l.style.transform = "";
    const over = l.getBoundingClientRect().right - edge;
    if (over > 0) l.style.transform = `translateX(-${Math.ceil(over)}px)`;
  });
}

export function caretClampPlugin() {
  return new Plugin({
    key: new PluginKey("mistyCanvasCaretClamp"),
    view(view) {
      let raf = 0;
      const run = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => clampCaretLabels(view.dom as HTMLElement));
      };
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(run) : null;
      ro?.observe(view.dom);
      run();
      return {
        update: run,
        destroy: () => (cancelAnimationFrame(raf), ro?.disconnect()),
      };
    },
  });
}
