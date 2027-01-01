import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useAppRailAutoHide } from "./useAppRailAutoHide";

const railHolders = '[data-slot="app-workspace-shell"], .misty-sidebar-drawer';

export function AppRailFrame({
  side,
  autoHide = false,
  children,
}: {
  side: "left" | "right";
  autoHide?: boolean;
  children: ReactNode;
}) {
  const rail = useRef<HTMLElement>(null);
  const { peeking, lipHandlers, navHandlers } = useAppRailAutoHide(autoHide, rail);
  const frame = useRef<HTMLDivElement>(null);
  const hiding = autoHide ? (peeking ? "peeking" : "hidden") : undefined;
  // What moves with the rail is beside it, so its state is written on what holds them both.
  useLayoutEffect(() => {
    const holders: HTMLElement[] = [];
    let holder = frame.current?.closest<HTMLElement>(railHolders);
    while (holder) {
      holders.push(holder);
      holder = holder.parentElement?.closest<HTMLElement>(railHolders);
    }
    for (const { dataset } of holders) {
      dataset.shellRail = "";
      if (hiding) dataset.shellRailAutoHide = hiding;
    }
    return () => {
      for (const { dataset } of holders) {
        delete dataset.shellRail;
        delete dataset.shellRailAutoHide;
      }
    };
  }, [hiding]);
  return (
    <div
      ref={frame}
      data-app-rail-frame={side}
      data-app-rail-auto-hide={hiding}
    >
      {autoHide && <div aria-hidden data-app-rail-edge-lip="" {...lipHandlers} />}
      <div data-app-rail-clip="">
        <nav ref={rail} aria-label="App navigation" data-app-rail-surface="" {...navHandlers}>
          {children}
        </nav>
      </div>
    </div>
  );
}
