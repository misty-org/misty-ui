// Adapted from Orca AppRailFrame and AppRailEdgeLip.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, type ReactNode } from "react";
import { useAppRailAutoHide } from "./use_app_rail_auto_hide";
import "./rail.css";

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
  return (
    <div
      data-app-rail-frame={side}
      data-app-rail-auto-hide={autoHide ? (peeking ? "peeking" : "hidden") : undefined}
    >
      {autoHide && <div aria-hidden data-app-rail-edge-lip="" {...lipHandlers} />}
      <nav ref={rail} aria-label="App navigation" data-app-rail-surface="" {...navHandlers}>
        {children}
      </nav>
    </div>
  );
}
