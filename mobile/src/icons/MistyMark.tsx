import { mistyMark } from "@misty-ui/shared/icons/mistyMark";
import Svg, { Path, Rect } from "react-native-svg";
import { useThemeColor, type ThemeColor } from "../lib/theme";

const line = { strokeWidth: mistyMark.strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Misty's mark, bare and in the text's color. */
export function MistyMark({ size = 24, color = "cream-bright" }: { size?: number; color?: ThemeColor }) {
  const stroke = useThemeColor(color);
  return (
    <Svg width={size} height={size} viewBox={mistyMark.viewBox} fill="none">
      {mistyMark.strokes.map((d) => <Path key={d} {...line} stroke={stroke} d={d} />)}
    </Svg>
  );
}

/** Misty's app icon, the same in light and dark, for the page that greets. Everywhere else the mark stands bare. */
export function MistyIcon({ size = 88 }: { size?: number }) {
  const edge = useThemeColor("charcoal-border-strong");
  return (
    <Svg width={size} height={size} viewBox="-53 -53 618 618" fill="none">
      <Rect x={-51} y={-51} width={614} height={614} rx={138} fill="#000" stroke={edge} strokeWidth={4} />
      {mistyMark.strokes.map((d) => <Path key={d} {...line} stroke="#fff" d={d} />)}
    </Svg>
  );
}
