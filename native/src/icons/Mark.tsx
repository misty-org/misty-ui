import { Image, View, type ImageSourcePropType } from "react-native";
import { SvgXml } from "react-native-svg";
import { Text } from "../display/Text";
import { useThemeColor } from "../lib/theme";
import agyPicture from "../../assets/agy.png";
import geminiPicture from "../../assets/gemini.png";
import { markArt } from "../mark_art";

/** Marks whose drawing needs filters, kept as pictures. */
const pictures: Record<string, ImageSourcePropType> = {
  "engine:gemini": geminiPicture,
  "engine:agy": agyPicture,
};
const byAlias = new Map(
  Object.values(markArt).flatMap((mark) => mark.aliases.map((alias) => [alias, mark] as const)),
);

export const hasMark = (of: string | undefined): of is string => Boolean(of && (markArt[of] ?? byAlias.get(of) ?? pictures[of]));

/**
 * A mark by the alias the desktop asks for it by, such as `engine:claude`. With no artwork it shows
 * the subject's initial, never nothing. An agent's logo is `AgentLogo`.
 */
export function Mark({ of, name, size = 18 }: { of: string; name?: string; size?: number }) {
  const color = useThemeColor("cream-bright");
  const mark = markArt[of] ?? byAlias.get(of);
  const box = { width: size, height: size };
  if (mark) return <SvgXml xml={mark.svg} {...box} color={color} />;
  const picture = pictures[of];
  if (picture) return <Image source={picture} style={box} />;
  const letter = (name ?? of.replace(/^[a-z]+:/, "")).trim().charAt(0).toUpperCase() || "?";
  return (
    <View style={[box, { alignItems: "center", justifyContent: "center" }]}>
      <Text allowFontScaling={false} weight="semibold" tone="bright" style={{ fontSize: size * 0.7, lineHeight: size }}>
        {letter}
      </Text>
    </View>
  );
}
