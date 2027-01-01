// SPDX-License-Identifier: Apache-2.0

export interface HeaderModeRow {
  dataset?: DOMStringMap;
  getAttribute(name: string): string | null;
}

export interface HeaderModeRowState {
  mode: string | null | undefined;
  checked: boolean;
  disabled: boolean;
  reason: string;
}

export interface HeaderModePopover {
  close(): void;
}

export interface HeaderModeMenuParts {
  button: HTMLElement | null;
  text: HTMLElement | null;
  icon: HTMLElement | null;
  menu: HTMLElement | null;
  registerPopover: (
    button: HTMLElement,
    menu: HTMLElement,
    reflect: () => void,
    options: { needsDocument?: boolean },
  ) => HeaderModePopover;
}

export const MODE_ICONS: Readonly<Record<string, string>> = Object.freeze({
  editing: "edit",
  suggesting: "rate_review",
  viewing: "visibility",
});

export function readModeRows(rows: Iterable<HeaderModeRow>): { current: string; rows: HeaderModeRowState[] } {
  const read = [...rows].map((row): HeaderModeRowState => ({
    mode: row.dataset?.reviewMode ?? row.getAttribute?.("data-review-mode"),
    checked: row.getAttribute("aria-checked") === "true",
    disabled: row.getAttribute("aria-disabled") === "true",
    reason: row.getAttribute("aria-disabled") === "true" ? row.getAttribute("title") || "" : "",
  }));
  const current = read.find((row) => row.checked)?.mode ?? "editing";
  return { current, rows: read };
}

export function nextRowIndex(key: string, at: number, count: number): number {
  if (count === 0) return -1;
  switch (key) {
    case "ArrowDown":
      return at < 0 ? 0 : (at + 1) % count;
    case "ArrowUp":
      return at < 0 ? count - 1 : (at - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return -1;
  }
}

export function installHeaderModeMenu({
  button: maybeButton,
  text: maybeText,
  icon,
  menu: maybeMenu,
  registerPopover,
}: HeaderModeMenuParts): { sync: () => void; popover: HeaderModePopover } | null {
  if (!maybeButton || !maybeText || !maybeMenu || !registerPopover) return null;
  const button = maybeButton;
  const text = maybeText;
  const menu = maybeMenu;
  const items = [...menu.querySelectorAll<HTMLElement>("[data-review-mode]")];

  function sync() {
    const { current } = readModeRows(items);
    const checked = items.find((item) => item.dataset.reviewMode === current);
    const label = checked?.querySelector(".header-mode-item-label")?.textContent?.trim() ?? "";
    if (text.textContent !== label) text.textContent = label;
    if (icon) icon.textContent = MODE_ICONS[current] ?? MODE_ICONS.editing;
    button.dataset.mode = current;
  }

  const popover = registerPopover(button, menu, sync, { needsDocument: false });

  menu.addEventListener(
    "click",
    (event) => {
      const item = (event.target as Element).closest?.<HTMLElement>("[data-review-mode]");
      if (!item || !items.includes(item)) return;
      event.preventDefault();
      if (item.getAttribute("aria-disabled") === "true") {
        event.stopPropagation();
        return;
      }
      popover.close();
    },
    true,
  );
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      popover.close();
      return;
    }
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = nextRowIndex(event.key, at, items.length);
    if (next < 0) return;
    event.preventDefault();
    items[next].focus();
  });

  button.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (menu.hidden) button.click();
  });

  const observer = new MutationObserver(sync);
  observer.observe(menu, { subtree: true, attributes: true, attributeFilter: ["aria-checked"], characterData: true, childList: true });
  sync();
  return { sync, popover };
}
