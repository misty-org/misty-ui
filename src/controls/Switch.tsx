import * as SwitchPrimitives from "@radix-ui/react-switch";
import * as React from "react";

import { cn } from "../class_names";
import { haptic } from "../gestures/haptics";
import { usePan } from "../gestures/recognizers";
import { useControllable } from "../lib/controllable";
import { useTouch } from "../lib/FormFactor";
import { usePressRef } from "../touch/press";

/**
 * On or off, for a setting (`SettingsRow`); a pick in a list is a `Checkbox`. On a touch screen
 * its thumb can also be dragged across, flipping it once let go past the middle, and each flip
 * plays the toggle haptic.
 */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, checked, defaultChecked, onCheckedChange, disabled, ...props }, ref) => {
  const touch = useTouch();
  const [on, setOn] = useControllable(checked, defaultChecked ?? false, onCheckedChange);
  const root = usePressRef<HTMLButtonElement>(ref);
  const thumb = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef({ from: 0, travel: 0, at: 0 });
  const flip = (next: boolean) => {
    if (next === on) return;
    if (touch) haptic(next ? "toggle-on" : "toggle-off");
    setOn(next);
  };
  const letGo = () => {
    const element = thumb.current;
    if (!element) return;
    element.style.removeProperty("translate");
    element.style.removeProperty("transition");
  };
  usePan(root.own, {
    axis: "x",
    enabled: touch && !disabled,
    onStart() {
      const track = root.own.current;
      const element = thumb.current;
      if (!track || !element) return;
      const travel = Math.max(0, track.clientWidth - element.offsetWidth);
      drag.current = { from: on ? travel : 0, travel, at: on ? travel : 0 };
      element.style.setProperty("transition", "none");
    },
    onMove({ dx }) {
      const element = thumb.current;
      if (!element) return;
      const { from, travel } = drag.current;
      const at = Math.min(travel, Math.max(0, from + dx));
      drag.current.at = at;
      element.style.setProperty("translate", `${at}px 0`);
    },
    onEnd({ cancelled }) {
      const { at, travel } = drag.current;
      letGo();
      if (!cancelled && travel > 0) flip(at > travel / 2);
    },
  });
  return (
    <SwitchPrimitives.Root
      data-slot="switch"
      data-touch-hit={touch ? "" : undefined}
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border",
        "border-cream/10 bg-charcoal-hover",
        "outline-none transition-colors duration-150 ease-out",
        "focus-visible:border-cream disabled:cursor-not-allowed",
        "disabled:opacity-50 data-[state=checked]:border-cream-muted data-[state=checked]:bg-cream-muted",
        className,
      )}
      {...props}
      checked={on}
      onCheckedChange={flip}
      disabled={disabled}
      ref={root.ref}
    >
      <SwitchPrimitives.Thumb
        ref={thumb}
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block size-4 rounded-full bg-charcoal-bg",
          "ring-1 ring-cream/15 transition-transform duration-150 ease-out data-[state=checked]:translate-x-4",
          "data-[state=checked]:bg-cream-bright data-[state=checked]:ring-cream-bright/20 data-[state=unchecked]:translate-x-0",
          "data-[disabled]:bg-charcoal-border data-[disabled]:ring-charcoal-border",
        )}
      />
    </SwitchPrimitives.Root>
  );
});
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
