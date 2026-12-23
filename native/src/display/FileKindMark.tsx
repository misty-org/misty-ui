import {
  File,
  FileText,
  FileType,
  Folder,
  Image,
  PenTool,
  Presentation,
  Shapes,
  Table2,
  Video,
  type LucideIcon,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import type { ThemeColor } from "../lib/theme";

export type FileKind = "docs" | "canvas" | "whiteboard" | "sheets" | "slides" | "video" | "image" | "note" | "file";
/** What a list of files and folders can mark. */
export type FileMarkKind = FileKind | "folder";

const looks: Record<FileMarkKind, { icon: LucideIcon; color: ThemeColor; wash: string }> = {
  folder: { icon: Folder, color: "cream-muted", wash: "bg-cream-muted" },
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

/**
 * What kind of file it is, or that it is a folder, as its glyph on a wash of the kind's color. `bare`
 * leaves the wash out. A `picture` of the file fills the mark in place of the glyph.
 */
export function FileKindMark({ kind, bare, picture }: { kind: FileMarkKind; bare?: boolean; picture?: ReactNode }) {
  const { icon, color, wash } = looks[kind];
  if (bare) return <Icon icon={icon} size="detail" color={color} />;
  return (
    <View className="size-9 items-center justify-center overflow-hidden rounded-lg">
      <View className={cn("absolute inset-0 opacity-15", wash)} />
      {picture ?? <Icon icon={icon} size="leading" color={color} />}
    </View>
  );
}
