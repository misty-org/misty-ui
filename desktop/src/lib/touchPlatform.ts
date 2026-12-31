import { createContext, useContext } from "react";

export type TouchPlatform = "ios" | "android";

declare global {
  interface Window {
    __mistyPlatform?: TouchPlatform;
  }
}

export const TouchPlatformContext = createContext<TouchPlatform | null>(null);

export function detectTouchPlatform(): TouchPlatform {
  if (typeof window === "undefined") return "ios";
  const reported = window.__mistyPlatform;
  if (reported === "ios" || reported === "android") return reported;
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Android/.test(agent)) return "android";
  return "ios";
}

export function useTouchPlatform(): TouchPlatform | null {
  return useContext(TouchPlatformContext);
}
