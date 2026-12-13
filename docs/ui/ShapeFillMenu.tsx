// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { shapeChromeHooks } from "../src/editor_shape_chrome";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope } from "../src/scope";
import { ShapeMenuContents } from "./ShapeMenuContents";

/** `editor.html` line 2798: Word's Shape Fill menu, opened from the object bar's button
 *  (`editor_shape_chrome.ts`), its contents from `shapeMenuSlice`. */
export function ShapeFillMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("shapeFill");
  return (
    <div
      id="shapeFillMenu"
      className="context-menu color-menu"
      role="dialog"
      aria-label={t("ui.shapeFill.label")}
      {...menu}
      onClick={(event) => shapeChromeHooks(scope).menuClick?.(event.nativeEvent, "fill")}
    >
      <ShapeMenuContents kind="fill" />
    </div>
  );
}
