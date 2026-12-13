// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { statusChannelSlice } from "../src/status_channel";
import { useSlice } from "../src/scope";

/** `editor.html` line 5136: the assertive region `status_channel.ts` speaks through. */
export function StatusAlertRegion() {
  const text = useSlice(statusChannelSlice, (state) => state.alert);
  return (
    <span id="statusAlertRegion" className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
      {text}
    </span>
  );
}
