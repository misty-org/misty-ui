import * as React from "react";

import { cn } from "../class_names";

/**
 * Takes the device's top safe area (the status bar and notch) for everything inside it: it pads
 * itself by the inset and tells its children the inset is already taken, so a header inside does
 * not pad for it a second time. Use it on a phone screen whose top is not a shared header
 * (`LargeTitleHeader`, `FramedPage`), which already clear the status bar on their own. On a
 * computer the inset is zero and it changes nothing.
 */
export function SafeArea({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="safe-area"
      className={cn("pt-(--inset-top) *:[--inset-top:0px]", className)}
      {...props}
    />
  );
}
