// Adapted from Orca AppRailFrame, AppRailHideHandle and AppRailEdgeLip.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { Pressable } from "../../controls/Pressable";
import { Tooltip } from "../../overlays/Tooltip";
import { useAppRailAutoHide } from "./use_app_rail_auto_hide";
import "./rail.css";

export function AppRailFrame({
  side,
  autoHide = false,
  onAutoHideChange,
  children,
}: {
  side: "left" | "right";
  autoHide?: boolean;
  onAutoHideChange?: (hide: boolean) => void;
  children: ReactNode;
}) {
  const rail = useRef<HTMLElement>(null);
  const { peeking, lipHandlers, navHandlers } = useAppRailAutoHide(autoHide, rail);
  const label = autoHide ? "Keep rail open" : "Hide rail";
  const Icon = autoHide ? Pin : side === "left" ? ChevronLeft : ChevronRight;
  return (
    <div
      data-app-rail-frame={side}
      data-app-rail-auto-hide={autoHide ? (peeking ? "peeking" : "hidden") : undefined}
    >
      {autoHide && <div aria-hidden data-app-rail-edge-lip="" {...lipHandlers} />}
      <nav ref={rail} aria-label="App navigation" data-app-rail-surface="" {...navHandlers}>
        {children}
        {onAutoHideChange && (
          <Tooltip content={label} side={side === "left" ? "right" : "left"}>
            <Pressable
              data-app-rail-hide-handle=""
              aria-label={label}
              tabIndex={-1}
              onClick={() => onAutoHideChange(!autoHide)}
            >
              <span aria-hidden>
                <Icon size={12} strokeWidth={2} />
              </span>
            </Pressable>
          </Tooltip>
        )}
      </nav>
    </div>
  );
}
