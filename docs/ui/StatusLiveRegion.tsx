// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { statusChannelSlice } from "../src/status_channel";
import { useSlice } from "../src/scope";

/** `editor.html` line 5135: the polite region `status_channel.ts` speaks through. */
export function StatusLiveRegion() {
  const text = useSlice(statusChannelSlice, (state) => state.live);
  return (
    <span id="statusLiveRegion" className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {text}
    </span>
  );
}
