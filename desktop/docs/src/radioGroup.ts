// SPDX-License-Identifier: Apache-2.0

function rovingIndex(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

export function radioIndex(key: string, index: number, count: number): number | null {
  const folded = ({ ArrowUp: "ArrowLeft", ArrowDown: "ArrowRight" } as Record<string, string | undefined>)[key] ?? key;
  return rovingIndex(folded, index, count);
}

type RadioOption = HTMLElement & { disabled?: boolean };

export interface RadioGroupOptions {
  attr?: string;
  onSelect?: (value: string, item: HTMLElement) => unknown;
}

export interface RadioGroupHandle {
  reflect(value: string | null): void;
  select(value: string | null, options?: { focus?: boolean }): void;
  value(): string | null;
  selected(): HTMLElement | null;
  options(): HTMLElement[];
  focusSelected(): void;
}

export function bindRadioGroup(
  container: HTMLElement | null | undefined,
  { attr, onSelect }: RadioGroupOptions = {},
): RadioGroupHandle | null {
  if (!container || !attr) return null;
  const attrName = attr;
  const optionSelector = `[${attrName}]`;
  const options = (): RadioOption[] => [...container.querySelectorAll<RadioOption>(optionSelector)];
  const optionAt = (event: Event): RadioOption | null => {
    const target = event.target as Partial<Element> | null;
    const option = target?.closest?.<RadioOption>(optionSelector) ?? null;
    return option && container.contains(option) && !option.disabled ? option : null;
  };

  function reflect(value: string | null): void {
    const items = options();
    let checked: RadioOption | null = null;
    for (const item of items) {
      const on = item.getAttribute(attrName) === value;
      item.setAttribute("role", "radio");
      item.setAttribute("aria-checked", String(on));
      item.removeAttribute("aria-pressed");
      item.tabIndex = on ? 0 : -1;
      if (on) checked = item;
    }
    if (!checked && items.length) (items.find((i) => !i.disabled) ?? items[0]).tabIndex = 0;
  }

  function selected(): RadioOption | null {
    return options().find((i) => i.getAttribute("aria-checked") === "true") ?? null;
  }

  function value(): string | null {
    return selected()?.getAttribute(attrName) ?? null;
  }

  function select(value: string | null, { focus = false }: { focus?: boolean } = {}): void {
    const item = options().find((i) => i.getAttribute(attrName) === value);
    if (!item || item.disabled) return;
    reflect(value);
    if (focus) item.focus();
    onSelect?.(value!, item);
  }

  container.addEventListener("click", (event) => {
    const option = optionAt(event);
    if (!option) return;
    event.preventDefault();
    select(option.getAttribute(attr));
  });
  container.addEventListener("mousedown", (event) => {
    if (optionAt(event)) event.preventDefault();
  });

  container.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const items = options().filter((i) => !i.disabled);
    const current = optionAt(event);
    const next = radioIndex(event.key, current ? items.indexOf(current) : -1, items.length);
    if (next === null) return;
    event.preventDefault();
    select(items[next].getAttribute(attr), { focus: true });
  });

  reflect(
    options()
      .find(
        (i) =>
          i.getAttribute("aria-checked") === "true" || i.getAttribute("aria-pressed") === "true",
      )
      ?.getAttribute(attr) ?? null,
  );

  return {
    reflect,
    select,
    value,
    selected,
    options,
    focusSelected() {
      const items = options();
      (items.find((i) => i.tabIndex === 0) ?? items[0])?.focus({ preventScroll: true });
    },
  };
}
