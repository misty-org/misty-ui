import Svg, { Path } from "react-native-svg";
import { useThemeColor, type ThemeColor } from "../lib/theme";

export function MistyMark({ size = 24, color = "cream-bright" }: { size?: number; color?: ThemeColor }) {
  const stroke = useThemeColor(color);
  const line = { stroke, strokeWidth: 30, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <Svg width={size} height={size} viewBox="36 36 440 440" fill="none">
      <Path {...line} d="M183.7 400.5A60 60 0 0 1 65.5 386V126A60 60 0 0 1 171.6 87.6L317.1 262.3A73 73 0 1 1 204.9 262.3L227.9 234.6" />
      <Path {...line} d="M328.3 400.5A60 60 0 0 0 446.5 386V126A60 60 0 0 0 340.4 87.6L289.2 149.1" />
    </Svg>
  );
}
