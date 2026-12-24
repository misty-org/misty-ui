import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Field } from "../controls/Field";
import { hexOf, hsvOf, type Hsv } from "../lib/colors";
import { hidden } from "../lib/hidden";
import { ConfirmSheet } from "../overlays/ConfirmSheet";

const first: Hsv = { hue: 210, strength: 0.45, brightness: 0.85 };
const hues = [0, 60, 120, 180, 240, 300, 360];
const within = (part: number) => Math.min(1, Math.max(0, part));

/** Any color, for something that isn't one of the few offered: by hand on two fields, or typed as a hex code. */
export function ColorSheet({
  open,
  onClose,
  title,
  value,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** What it is now, as `#rrggbb`. */
  value?: string;
  /** Gets `#rrggbb`. The sheet stays until it is done, and says what went wrong. */
  onPick: (color: string) => unknown;
}) {
  const [color, setColor] = useState<Hsv>(first);
  const [typed, setTyped] = useState(hexOf(first));
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const now = hsvOf(value ?? "") ?? first;
      setColor(now);
      setTyped(hexOf(now));
    }
  }
  const put = (next: Hsv) => {
    setColor(next);
    setTyped(hexOf(next));
  };
  const valid = Boolean(hsvOf(typed));
  return (
    <ConfirmSheet open={open} onClose={onClose} title={title} confirm="Use color" disabled={!valid} onConfirm={() => onPick(hexOf(color))}>
      <Shades color={color} onChange={put} />
      <Hues color={color} onChange={put} />
      <Field
        label="Hex code"
        value={typed}
        maxLength={7}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        error={typed.length === 7 && !valid ? "Use a code such as #a0c4d4." : undefined}
        end={<View {...hidden()} style={{ backgroundColor: hexOf(color) }} className="mr-1 size-7 rounded-full border-[0.5px] border-charcoal-border-strong" />}
        onChangeText={(text) => {
          const code = text.startsWith("#") || !text ? text : `#${text}`;
          setTyped(code);
          const next = hsvOf(code);
          if (next) setColor(next);
        }}
      />
    </ConfirmSheet>
  );
}

type Picks = { color: Hsv; onChange: (next: Hsv) => void };

/** Follows a finger over a box, from its left top at 0, 0 to its right bottom at 1, 1. */
function useFinger(move: (across: number, down: number) => void) {
  const [box, setBox] = useState({ width: 1, height: 1 });
  const at = ({ x, y }: { x: number; y: number }) => move(within(x / box.width), within(y / box.height));
  const gesture = Gesture.Pan().runOnJS(true).minDistance(0).onBegin(at).onUpdate(at);
  return { gesture, box, onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => setBox({ width: layout.width, height: layout.height }) };
}

const thumb = "absolute -mt-3 -ml-3 size-6 rounded-full border-2";
const rim = { borderColor: "#fff" };

/** How strong the color is, across, and how bright, down. The hex code says the same to VoiceOver. */
function Shades({ color, onChange }: Picks) {
  const { gesture, box, onLayout } = useFinger((across, down) => onChange({ ...color, strength: across, brightness: 1 - down }));
  return (
    <GestureDetector gesture={gesture}>
      <View {...hidden()} onLayout={onLayout} className="h-40">
        <View style={{ backgroundColor: hexOf({ hue: color.hue, strength: 1, brightness: 1 }) }} className="absolute inset-0 overflow-hidden rounded-xl">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="pale" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#fff" stopOpacity="1" />
                <Stop offset="1" stopColor="#fff" stopOpacity="0" />
              </LinearGradient>
              <LinearGradient id="dark" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000" stopOpacity="0" />
                <Stop offset="1" stopColor="#000" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#pale)" />
            <Rect width="100%" height="100%" fill="url(#dark)" />
          </Svg>
        </View>
        <View pointerEvents="none" style={{ ...rim, left: color.strength * box.width, top: (1 - color.brightness) * box.height, backgroundColor: hexOf(color) }} className={thumb} />
      </View>
    </GestureDetector>
  );
}

/** Which color of the rainbow it is. */
function Hues({ color, onChange }: Picks) {
  const { gesture, box, onLayout } = useFinger((across) => onChange({ ...color, hue: Math.min(359, across * 360) }));
  const turn = (by: number) => onChange({ ...color, hue: (color.hue + by + 360) % 360 });
  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Hue"
        accessibilityValue={{ text: `${Math.round(color.hue)} degrees` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => turn(actionName === "increment" ? 15 : -15)}
        onLayout={onLayout}
        className="h-6"
      >
        <View className="absolute inset-0 overflow-hidden rounded-full">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="rainbow" x1="0" y1="0" x2="1" y2="0">
                {hues.map((hue) => <Stop key={hue} offset={String(hue / 360)} stopColor={hexOf({ hue: hue % 360, strength: 1, brightness: 1 })} stopOpacity="1" />)}
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#rainbow)" />
          </Svg>
        </View>
        <View pointerEvents="none" style={{ ...rim, left: (color.hue / 360) * box.width, top: 12, backgroundColor: hexOf({ hue: color.hue, strength: 1, brightness: 1 }) }} className={thumb} />
      </View>
    </GestureDetector>
  );
}
