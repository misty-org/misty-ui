import {
  File,
  FileText,
  FileType,
  NotebookText,
  Folder,
  Image,
  PenTool,
  Presentation,
  Table2,
  Video,
  type LucideIcon,
} from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Icon } from "../icons/Icon";
import { Text } from "./Text";

export type FileKind = "notebook" | "page" | "docs" | "whiteboard" | "sheets" | "slides" | "video" | "image" | "note" | "file";
/** What a list of files and folders can mark. */
export type FileMarkKind = FileKind | "folder";

const glyphs: Record<FileMarkKind, LucideIcon> = {
  folder: Folder,
  docs: FileText,
  notebook: NotebookText,
  page: File,
  whiteboard: PenTool,
  sheets: Table2,
  slides: Presentation,
  video: Video,
  image: Image,
  note: FileType,
  file: File,
};

/**
 * What kind of file it is, or that it is a folder, as its glyph on a gray wash; kinds have no colors. `bare`
 * leaves the wash out. A `picture` of the file fills the mark in place of the glyph, and so does the
 * `emoji` someone gave it.
 */
export function FileKindMark({ kind, bare, picture, emoji }: { kind: FileMarkKind; bare?: boolean; picture?: ReactNode; emoji?: string }) {
  const icon = glyphs[kind];
  if (emoji) {
    return (
      <View className={bare ? undefined : "size-9 items-center justify-center"}>
        <Text size={bare ? "meta" : "title"}>{emoji}</Text>
      </View>
    );
  }
  if (bare) return <Icon icon={icon} size="detail" color="cream-muted" />;
  return (
    <View className="size-9 items-center justify-center overflow-hidden rounded-lg">
      <View className="absolute inset-0 bg-cream-muted opacity-15" />
      {picture ?? <Icon icon={icon} size="leading" color="cream-muted" />}
    </View>
  );
}
