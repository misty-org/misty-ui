import {
  File,
  FileText,
  FileType,
  Image,
  PenTool,
  Presentation,
  Shapes,
  Table2,
  Video,
  type LucideIcon,
} from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import type { ThemeColor } from "../lib/theme";

export type FileKind = "docs" | "canvas" | "whiteboard" | "sheets" | "slides" | "video" | "image" | "note" | "file";

const looks: Record<FileKind, { icon: LucideIcon; color: ThemeColor; wash: string }> = {
  docs: { icon: FileText, color: "tone-blue", wash: "bg-tone-blue" },
  canvas: { icon: Shapes, color: "tone-violet", wash: "bg-tone-violet" },
  whiteboard: { icon: PenTool, color: "tone-teal", wash: "bg-tone-teal" },
  sheets: { icon: Table2, color: "tone-green", wash: "bg-tone-green" },
  slides: { icon: Presentation, color: "tone-amber", wash: "bg-tone-amber" },
  video: { icon: Video, color: "tone-red", wash: "bg-tone-red" },
  image: { icon: Image, color: "tone-pink", wash: "bg-tone-pink" },
  note: { icon: FileType, color: "cream-muted", wash: "bg-cream-muted" },
  file: { icon: File, color: "cream-muted", wash: "bg-cream-muted" },
};

/** What kind of file it is, as its glyph on a wash of the kind's color. `bare` leaves the wash out. */
export function FileKindMark({ kind, bare }: { kind: FileKind; bare?: boolean }) {
  const { icon, color, wash } = looks[kind];
  if (bare) return <Icon icon={icon} size="detail" color={color} />;
  return (
    <View className="size-9 items-center justify-center overflow-hidden rounded-lg">
      <View className={cn("absolute inset-0 opacity-15", wash)} />
      <Icon icon={icon} size="leading" color={color} />
    </View>
  );
}
