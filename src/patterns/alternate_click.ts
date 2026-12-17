// T3 Code sideThreadOpenIntentOf, 3230a8a3. MIT © 2026 T3 Tools Inc.
import type { KeyboardEvent, MouseEvent } from "react";

export function withAlternateClick(
  primary: () => void,
  alternate?: () => void,
) {
  const modified = (event: MouseEvent | KeyboardEvent) =>
    navigator.platform.includes("Mac") ? event.metaKey : event.ctrlKey;
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (alternate && modified(event)) alternate();
    else primary();
  };
  // T3's useSideThreadTrigger: keyboard activation can synthesize a plain
  // click which no longer carries the modifier. Handle it exactly once.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (
      !alternate ||
      event.key !== "Enter" ||
      !modified(event) ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    if (!event.repeat) alternate();
  };
  const onMouseDown = (event: MouseEvent<HTMLButtonElement>) => {
    if (alternate && event.button === 1) event.preventDefault();
  };
  const onAuxClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (alternate && event.button === 1) {
      event.preventDefault();
      alternate();
    }
  };
  return { onClick, onAuxClick, onKeyDown, onMouseDown };
}
