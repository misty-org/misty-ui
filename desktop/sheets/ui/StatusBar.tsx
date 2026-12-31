// SPDX-License-Identifier: Apache-2.0

import { OfficeStatusBar } from "../../office-chrome";
import { chromeSlice } from "../src/scope";
import { sheetsUiSlice } from "../src/sheetsUiStore";
import { openStatusMenu } from "../src/editor.statusbar";
import { setZoom } from "../src/editor.core";

export function StatusBar() {
  const cellMode = chromeSlice.use((s) => s.cellMode);
  const zoomPct = chromeSlice.use((s) => s.zoomPct);
  const statusText = sheetsUiSlice.use((s) => s.statusText);
  const statusKind = sheetsUiSlice.use((s) => s.statusKind);
  const fileProgress = sheetsUiSlice.use((s) => s.fileProgress);
  const capsLock = sheetsUiSlice.use((s) => s.capsLock);
  const numLock = sheetsUiSlice.use((s) => s.numLock);
  const selStats = sheetsUiSlice.use((s) => s.selStats);
  const prefs = sheetsUiSlice.use((s) => s.statusPrefs);

  const visibleStats = selStats.filter((st) => {
    const key = st.label.toLowerCase();
    if (key === "average") return prefs.average !== false;
    if (key === "count") return prefs.count !== false;
    if (key === "numerical count") return Boolean(prefs.numericalCount);
    if (key === "min") return Boolean(prefs.minimum);
    if (key === "max") return Boolean(prefs.maximum);
    if (key === "sum") return prefs.sum !== false;
    return true;
  });

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        openStatusMenu(e.clientX, e.clientY);
      }}
    >
      <OfficeStatusBar
        left={
          <div className="flex items-center gap-2.5 text-[11px]">
            {prefs.cellMode !== false ? (
              <span className="font-medium text-[var(--misty-theme-text)]" aria-live="polite">
                {cellMode}
              </span>
            ) : null}
            {prefs.capsLock && capsLock ? (
              <span className="rounded bg-[var(--misty-theme-card)] px-1 text-[10px]">CAPS</span>
            ) : null}
            {prefs.numLock && numLock ? (
              <span className="rounded bg-[var(--misty-theme-card)] px-1 text-[10px]">NUM</span>
            ) : null}
            {fileProgress ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--misty-theme-text-muted)]">
                <span>{fileProgress.label}</span>
                {fileProgress.pct !== null ? (
                  <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-[var(--misty-theme-card)]">
                    <span
                      className="block h-full bg-[var(--misty-theme-text)]"
                      style={{ width: `${Math.max(0, Math.min(100, fileProgress.pct))}%` }}
                    />
                  </span>
                ) : null}
              </span>
            ) : statusText ? (
              <span
                className={
                  statusKind === "error"
                    ? "text-red-500"
                    : statusKind === "warn"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-[var(--misty-theme-text-muted)]"
                }
              >
                {statusText}
              </span>
            ) : null}
          </div>
        }
        right={
          <div className="flex items-center gap-3 text-[11px] text-[var(--misty-theme-text-muted)]">
            {visibleStats.map((st) => (
              <span key={st.label} className="whitespace-nowrap">
                {st.label}: <strong className="font-medium text-[var(--misty-theme-text)]">{st.value}</strong>
              </span>
            ))}
          </div>
        }
        zoom={
          prefs.zoom !== false
            ? {
                percent: zoomPct,
                min: 25,
                max: 200,
                onChange: (pct) => setZoom(pct / 100),
                onReset: () => setZoom(1),
              }
            : undefined
        }
      />
    </div>
  );
}
