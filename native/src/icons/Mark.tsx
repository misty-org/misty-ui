import { Image, View, type ImageSourcePropType } from "react-native";
import { SvgXml } from "react-native-svg";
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

/** An agent's own logo, by the alias the desktop asks for it by, such as `engine:claude`. */
export function Mark({ of, size = 18 }: { of: string; size?: number }) {
  const color = useThemeColor("cream-bright");
  const mark = markArt[of] ?? byAlias.get(of);
  const box = { width: size, height: size };
  if (mark) return <SvgXml xml={mark.svg} {...box} color={color} />;
  const picture = pictures[of];
  return picture ? <Image source={picture} style={box} /> : <View style={box} />;
}
