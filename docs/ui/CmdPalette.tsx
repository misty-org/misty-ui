// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { CmdPaletteInput, CmdPaletteList, CmdPaletteOverlay } from "./CmdPaletteParts";

/** `editor.html` line 4316: the command palette, from `paletteSlice` (`editor_palette_ui.ts`). */
export function CmdPalette() {
  const { t } = useT();
  return (
    <CmdPaletteOverlay>
      <div className="cmd-box" role="dialog" aria-label={t("cmdPalette.commandPalette.label")} aria-modal="true">
        <div className="cmd-search">
          <span className="ms cmd-search-icon" aria-hidden="true">
            search
          </span>
          <CmdPaletteInput />
          <span className="cmd-kbd">
            ⌘⇧P
          </span>
        </div>
        <CmdPaletteList />
      </div>
    </CmdPaletteOverlay>
  );
}
