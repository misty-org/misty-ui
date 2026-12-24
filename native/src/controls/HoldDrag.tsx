import type { ReactNode } from "react";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import type { SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export type HeldFinger = {
  /** Where it is in what it holds. */
  x: number;
  y: number;
  /** Where it is on the screen. */
  absoluteX: number;
  absoluteY: number;
  /** How far it went since it landed. */
  translationX: number;
  translationY: number;
};

const read = ({ x, y, absoluteX, absoluteY, translationX, translationY }: HeldFinger): HeldFinger => {
  "worklet";
  return { x, y, absoluteX, absoluteY, translationX, translationY };
};

/**
 * What a finger picks up by holding it still, then carries. The one child is what is held.
 * It uses a native detector: the older kind loses its view for good when a hidden page takes it away.
 */
export function HoldDrag({
  enabled = true,
  finger,
  onStart,
  onCarry,
  onEnd,
  children,
}: {
  enabled?: boolean;
  /** Follows the finger without waiting for a render. */
  finger?: SharedValue<HeldFinger>;
  onStart: (at: HeldFinger) => void;
  onCarry: (at: HeldFinger) => void;
  /** Let go, or taken away by the system: then `kept` is false. */
  onEnd: (kept: boolean, at: HeldFinger) => void;
  children: ReactNode;
}) {
  const gesture = usePanGesture({
    enabled,
    activateAfterLongPress: 300,
    onActivate: (event) => {
      "worklet";
      finger?.set(read(event));
      scheduleOnRN(onStart, read(event));
    },
    onUpdate: (event) => {
      "worklet";
      finger?.set(read(event));
      scheduleOnRN(onCarry, read(event));
    },
    onDeactivate: (event) => {
      "worklet";
      scheduleOnRN(onEnd, !event.canceled, read(event));
    },
  });
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
}
