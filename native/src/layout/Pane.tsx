import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useWindowDimensions } from "react-native";

/** The widest a column of reading gets: a conversation, a task or an issue. The same as on a computer. */
export const readingWidth = 768;
/** The widest a page of settings or a form gets. */
export const formWidth = 672;

const Width = createContext<number | undefined>(undefined);
const First = createContext<{ leave: () => void; closes: boolean } | undefined>(undefined);

/** A part of the window with pages of its own, such as what is open beside a list on an iPad. */
export const Pane = ({ width, children }: { width: number; children: ReactNode }) => <Width.Provider value={width}>{children}</Width.Provider>;

/** How wide the page is. That is the window, or its pane when it shares the window. */
export function usePaneWidth() {
  const { width } = useWindowDimensions();
  return useContext(Width) ?? width;
}

/** Whether the page shares the window with another. */
export const useInPane = () => useContext(Width) !== undefined;

/**
 * The first page beside a list. The list is still there, so its `PageHeader` has no Back.
 * With `closes` it has Close instead, for a list that takes the window back.
 */
export function FirstInPane({ first, leave, closes, children }: { first: boolean; /** What its Back would call. */ leave: () => void; closes: boolean; children: ReactNode }) {
  const value = useMemo(() => (first ? { leave, closes } : undefined), [closes, first, leave]);
  return <First.Provider value={value}>{children}</First.Provider>;
}

export const useFirstInPane = () => useContext(First);
