// SPDX-License-Identifier: Apache-2.0

export function isTruncated(line: HTMLElement): boolean {
  return (line.textContent ?? "").trim() !== "" && line.scrollWidth > line.clientWidth + 1;
}

export function installStatusLineTitle(line: HTMLElement | null): (() => void) | null {
  if (!line) return null;
  const update = () => {
    const text = (line.textContent ?? "").trim();
    if (isTruncated(line)) {
      if (line.getAttribute("title") !== text) line.setAttribute("title", text);
    } else if (line.hasAttribute("title")) {
      line.removeAttribute("title");
    }
  };
  new MutationObserver(update).observe(line, { childList: true, characterData: true, subtree: true });
  if (typeof ResizeObserver === "function") {
    const resize = new ResizeObserver(update);
    resize.observe(line);
    if (line.parentElement) resize.observe(line.parentElement);
  }
  update();
  return update;
}
