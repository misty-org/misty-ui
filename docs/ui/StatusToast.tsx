// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useLayoutEffect, useRef, useState } from "react";
import { statusChannelSlice } from "../src/status_channel";
import { useSlice } from "../src/scope";

/** One showing of the toast: it is laid out without `is-shown` first, then given it, so the entrance runs. */
function ToastCard({ text, kind, shown }: { text: string; kind: string; shown: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useLayoutEffect(() => {
    if (!shown) return;
    void ref.current?.offsetWidth;
    setEntered(true);
  }, [shown]);
  return (
    <div ref={ref} id="statusToast" className={shown && entered ? "toast is-shown" : "toast"} aria-hidden="true" hidden={!shown} data-kind={kind || undefined}>
      {text}
    </div>
  );
}

/** `editor.html` line 5137: the toast `status_channel.ts` shows, a new card for every showing. */
export function StatusToast() {
  const toast = useSlice(statusChannelSlice, (state) => state.toast);
  return <ToastCard key={toast.serial} text={toast.text} kind={toast.kind} shown={toast.shown} />;
}
