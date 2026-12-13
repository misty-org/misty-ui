import * as React from "react";

export const TabBarHideContext = React.createContext<(() => () => void) | null>(null);

/** Puts the phone's `TabBar` away while the caller is mounted, for a page that takes the whole
 *  screen (an editor, whose own bars sit at the bottom). Outside a TabBar, or with `active` off,
 *  it does nothing. The page keeps its own way back. */
export function useHideTabBar(active = true): void {
  const hide = React.useContext(TabBarHideContext);
  React.useLayoutEffect(() => (active ? hide?.() : undefined), [active, hide]);
}
