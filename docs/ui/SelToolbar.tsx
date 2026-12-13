// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { useElementRef } from "../src/scope";
import { ColorApplyBar } from "./kit/ColorPicker";

/** The floating toolbar's color button: the popover's trigger, handed to module code under its id too. */
function useSelPickerTrigger(key: string, id: string) {
  const { ref: triggerRef, ...trigger } = usePopoverTrigger(key);
  const own = useElementRef<HTMLButtonElement>(id);
  const ref = useCallback((element: HTMLButtonElement | null) => {
    triggerRef(element);
    own(element);
  }, [triggerRef, own]);
  return { ref, ...trigger };
}

/** `editor.html` line 4362. */
export function SelToolbar() {
  const { t } = useT();
  const selToolbarRef = useElementRef("selToolbar");
  const textColor = useSelPickerTrigger("selTextColor", "selTextColorBtn");
  const highlight = useSelPickerTrigger("selHighlight", "selHighlightBtn");
  const selCommentRef = useElementRef<HTMLButtonElement>("selComment");
  return (
    <div ref={selToolbarRef} id="selToolbar" className="sel-toolbar" role="toolbar" aria-label={t("ui.selectionFormatting.label")} hidden>
      <button type="button" className="fmt" data-fmt="bold" title={t("selToolbar.boldB.title")} aria-label={t("selToolbar.bold.label")} aria-pressed="false">
        <span className="format-glyph bold-glyph" aria-hidden="true">
          B
        </span>
      </button>
      <button type="button" className="fmt" data-fmt="italic" title={t("selToolbar.italicI.title")} aria-label={t("selToolbar.italic.label")} aria-pressed="false">
        <span className="format-glyph italic-glyph" aria-hidden="true">
          I
        </span>
      </button>
      <button type="button" className="fmt" data-fmt="underline" title={t("selToolbar.underlineU.title")} aria-label={t("selToolbar.underline.label")} aria-pressed="false">
        <span className="format-glyph underline-glyph" aria-hidden="true">
          U
        </span>
      </button>
      <button type="button" className="fmt" data-fmt="strike" title={t("selToolbar.strikethrough.title")} aria-label={t("selToolbar.strikethrough.label")} aria-pressed="false">
        <span className="format-glyph strike-glyph" aria-hidden="true">
          S
        </span>
      </button>
      <span className="sel-divider" />
      <button type="button" id="selTextColorBtn" className="sel-color-btn" {...textColor} title={t("selToolbar.textColor.title")} aria-haspopup="dialog" aria-controls="selTextColorMenu" aria-label={t("selToolbar.textColor.label")}>
        <span className="color-apply-glyph" aria-hidden="true">
          A
        </span>
        <ColorApplyBar id="selTextColorBar" kind="text" />
      </button>
      <button type="button" id="selHighlightBtn" className="sel-color-btn" {...highlight} title={t("selToolbar.highlightColor.title")} aria-haspopup="dialog" aria-controls="selHighlightMenu" aria-label={t("selToolbar.highlightColor.label")}>
        <span className="ms color-apply-glyph" aria-hidden="true">
          ink_highlighter
        </span>
        <ColorApplyBar id="selHighlightBar" kind="highlight" />
      </button>
      <span className="sel-divider" />
      <button ref={selCommentRef} id="selComment" type="button" className="fmt" title={t("selToolbar.addComment.title")} aria-label={t("selToolbar.addComment.label")}>
        <span className="ms" aria-hidden="true">
          add_comment
        </span>
      </button>
    </div>
  );
}
