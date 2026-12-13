import { useCallback, useState } from "react";

/**
 * A value its owner may hold (`value` given) or leave to the component (`value` undefined, starting
 * at `initial`), as Radix's roots take `open` and `defaultOpen`: `set` always tells `onChange`.
 */
export function useControllable<T>(
  value: T | undefined,
  initial: T,
  onChange?: (next: T) => void,
): [T, (next: T) => void] {
  const [own, setOwn] = useState(initial);
  const held = value !== undefined;
  const current = held ? value : own;
  const set = useCallback(
    (next: T) => {
      if (Object.is(next, current)) return;
      if (!held) setOwn(next);
      onChange?.(next);
    },
    [held, current, onChange],
  );
  return [current, set];
}
