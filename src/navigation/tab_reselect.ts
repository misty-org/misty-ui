import { createContext, useContext, useEffect, useRef } from "react";

type Reselect = { register: (handler: () => void) => () => void };

/** A tab's pane, which tells what it holds when its tab is pressed again. */
export const TabReselectContext = createContext<Reselect | null>(null);

/** Runs `handler` when the tab this sits in is pressed while it is already open. */
export function useTabReselect(handler: () => void): void {
  const pane = useContext(TabReselectContext);
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => pane?.register(() => latest.current()), [pane]);
}
