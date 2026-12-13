// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { PDF_LAYOUT_ICON, pdfLayoutChipSlice } from "../src/pdf_layout_chip";
import { usePopoverTrigger } from "../src/popover_manager";
import { useSlice } from "../src/scope";

/** The status bar's PDF layout chip (`editor.html`'s `#pdfLayoutStatus`), shown only for a PDF session and named
 *  from `pdfLayoutChipSlice` (`pdf_layout_chip.ts`); it opens `PdfLayoutMenu`. */
export function PdfLayoutStatus() {
  const { t } = useT();
  const trigger = usePopoverTrigger("pdfLayout");
  const layout = useSlice(pdfLayoutChipSlice, (s) => s.layout);
  const name = useSlice(pdfLayoutChipSlice, (s) => s.name);
  const spoken = useSlice(pdfLayoutChipSlice, (s) => s.spoken);
  return (
    <button
      id="pdfLayoutStatus"
      type="button"
      className="text-language-status pdf-layout-status"
      data-status-priority="3"
      data-layout={layout || undefined}
      title={spoken ?? t("pdfLayoutStatus.title")}
      aria-label={spoken ?? t("pdfLayoutStatus.label")}
      aria-haspopup="menu"
      aria-controls="pdfLayoutMenu"
      hidden={layout === ""}
      {...trigger}
    >
      <span id="pdfLayoutStatusIcon" className="ms" aria-hidden="true">
        {layout ? PDF_LAYOUT_ICON[layout] : "wrap_text"}
      </span>
      <span id="pdfLayoutStatusLabel" className="text-language-status-label">
        {name}
      </span>
      <span className="ms" aria-hidden="true">
        arrow_drop_down
      </span>
    </button>
  );
}
