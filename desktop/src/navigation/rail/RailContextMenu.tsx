import { useState, type ReactNode } from "react";
import { useTouch } from "../../lib/FormFactor";
import { ContextMenu, ContextMenuTrigger } from "../../overlays/ContextMenu";

/** Secondary actions stay reachable with Shift+F10 while Enter activates the rail button. */
export function RailContextMenu({
  trigger,
  children,
}: {
  trigger: ReactNode;
  children: ReactNode;
}) {
  const touch = useTouch();
  // Context menus render outside the rail. Expose their state on the trigger so
  // auto-hide can keep the rail visible while the pointer moves to the menu.
  const [open, setOpen] = useState(false);
  return (
    <ContextMenu onOpenChange={setOpen}>
      <ContextMenuTrigger
        asChild
        aria-haspopup="menu"
        aria-expanded={open}
        aria-keyshortcuts="Shift+F10"
        onKeyDown={(event) => {
          if (touch) return;
          if (
            event.key !== "ContextMenu" &&
            !(event.shiftKey && event.key === "F10")
          )
            return;
          event.preventDefault();
          const { x, y, width, height } =
            event.currentTarget.getBoundingClientRect();
          event.currentTarget.dispatchEvent(
            new MouseEvent("contextmenu", {
              bubbles: true,
              cancelable: true,
              button: 2,
              clientX: x + width / 2,
              clientY: y + height / 2,
            }),
          );
        }}
      >
        {trigger}
      </ContextMenuTrigger>
      {children}
    </ContextMenu>
  );
}
