// SPDX-License-Identifier: Apache-2.0

import {
  announcementRegion,
  backgroundProgressMayPaint,
  needsToast,
  statusClassName,
  toastDuration,
} from "./statusPolicy";
import { defineSlice, type DocsScope } from "./scope";

export const statusChannelSlice = defineSlice("statusChannel", () => ({
  live: "",
  alert: "",
  toast: { text: "", kind: "", shown: false, serial: 0 },
}));

const PROGRESS_FLAG = "statusProgress";

export interface StatusChannelDeps {
  scope: DocsScope;
  statusLine?: HTMLElement | null;
}

export interface StatusChannel {
  publish(text: string, kind?: string): void;
  announce(text: string, kind?: string): void;
  progress(text: string): boolean;
}

export function createStatusChannel({ scope, statusLine }: StatusChannelDeps): StatusChannel {
  let hideTimer = 0;

  function statusLineVisible(): boolean {
    if (!statusLine) return false;
    if (typeof statusLine.checkVisibility === "function") {
      return statusLine.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true });
    }
    return statusLine.getClientRects().length > 0;
  }

  function hideToast(): void {
    clearTimeout(hideTimer);
    hideTimer = 0;
    statusChannelSlice.set(scope, (state) => ({ toast: { ...state.toast, text: "", kind: "", shown: false } }));
  }

  function showToast(text: string, kind: string): void {
    clearTimeout(hideTimer);
    statusChannelSlice.set(scope, (state) => ({ toast: { text, kind, shown: true, serial: state.toast.serial + 1 } }));
    hideTimer = window.setTimeout(hideToast, toastDuration(kind));
  }

  function announce(text: string, kind = ""): void {
    const region = announcementRegion(kind) === "assertive" ? "alert" : "live";
    statusChannelSlice.set(scope, { live: "", alert: "" });
    if (!text) return;
    requestAnimationFrame(() => {
      statusChannelSlice.set(scope, region === "alert" ? { alert: text } : { live: text });
    });
  }

  return {
    publish(text: string, kind = ""): void {
      if (statusLine) delete statusLine.dataset[PROGRESS_FLAG];
      announce(text, kind);
      if (text && needsToast(kind, statusLineVisible())) showToast(text, kind);
    },
    announce,
    progress(text: string): boolean {
      if (!statusLine) return false;
      const mine = statusLine.dataset[PROGRESS_FLAG] === "1";
      if (!backgroundProgressMayPaint(statusLine.textContent, mine)) return false;
      statusLine.textContent = text;
      statusLine.className = statusClassName("");
      if (text) statusLine.dataset[PROGRESS_FLAG] = "1";
      else delete statusLine.dataset[PROGRESS_FLAG];
      return true;
    },
  };
}
