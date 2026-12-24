import { useEffect, useRef } from "react";

const waiting = new Set<() => void>();

/** Says the app reaches its server again. */
export const tellConnectionBack = () => [...waiting].forEach((again) => again());

/** Reads something again once the connection is back. Given nothing while there is nothing to read again. */
export function useWhenConnectionBack(again: (() => void) | undefined) {
  const latest = useRef(again);
  useEffect(() => {
    latest.current = again;
  });
  const waits = Boolean(again);
  useEffect(() => {
    if (!waits) return;
    const act = () => latest.current?.();
    waiting.add(act);
    return () => void waiting.delete(act);
  }, [waits]);
}
