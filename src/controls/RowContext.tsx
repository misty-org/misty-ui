import { createContext, useContext, type ReactNode } from "react";

/**
 * Desktop rows keep the standard icon and halve the inset for their actions.
 * A 30px row leaves 3px on each side of its 24px action.
 */
const OnRow = createContext(false);

/** Makes the controls inside a row's own: their IconButtons take the compact frame. Rows give it to their
 * control slots (ListRow's `trailing`, TreeRow's `end`, RowTools); features never do. */
export function RowControls({ children }: { children: ReactNode }) {
  return <OnRow.Provider value>{children}</OnRow.Provider>;
}

/** Ends a row's reach: what a control opens (a menu, a dialog) portals out of the row, but React
 * context follows it there, so each overlay's content starts off the row again. */
export function OutOfRow({ children }: { children: ReactNode }) {
  return (
    <OnRow.Provider value={false}>
      <Compact.Provider value={false}>
        <InFooter.Provider value={false}>{children}</InFooter.Provider>
      </Compact.Provider>
    </OnRow.Provider>
  );
}

/** Whether the control is on a row, so IconButton takes the row's size. */
export function useOnRow(): boolean {
  return useContext(OnRow);
}

const Compact = createContext(false);

/**
 * Gives every control in a compact bar the same six-step frame.
 */
export function CompactControls({ on = true, children }: { on?: boolean; children: ReactNode }) {
  return <Compact.Provider value={on}>{children}</Compact.Provider>;
}

/** Whether the control sits in a compact bar, so it takes the small size. */
export function useCompactControls(): boolean {
  return useContext(Compact);
}

const InFooter = createContext<false | "start" | "end">(false);

/**
 * DialogFooter and AlertDialogFooter give every button in them one size and one look: md on desktop, lg on
 * touch, with the same padding, each as wide as its own label.
 */
export function FooterControls({ side = "end", children }: { side?: "start" | "end"; children: ReactNode }) {
  return <InFooter.Provider value={side}>{children}</InFooter.Provider>;
}

/** Which end of a dialog's footer the control sits at, if any, so it takes the footer's size and look. */
export function useFooterControls(): false | "start" | "end" {
  return useContext(InFooter);
}
