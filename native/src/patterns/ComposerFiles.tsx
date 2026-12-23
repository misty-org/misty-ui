import { RotateCw, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { FileKindMark, type FileKind } from "../display/FileKindMark";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";
import { Icon } from "../icons/Icon";

export type ComposerFile = {
  id: string;
  name: string;
  kind: FileKind;
  /** Its size, in words. */
  details: string;
  /** The picture itself, filling its tile. Without one, the file is shown by its name. */
  picture?: ReactNode;
  state: "uploading" | "ready" | "failed";
  /** Why it couldn't be added. */
  problem?: string;
};

function Tile({ file, onRemove, onRetry }: { file: ComposerFile; onRemove: () => void; onRetry?: () => void }) {
  if (file.picture && file.state === "ready")
    return (
      <View className="size-16 overflow-hidden rounded-lg bg-control-hover">
        <View accessible accessibilityRole="image" accessibilityLabel={file.name} className="size-full">{file.picture}</View>
        <Press accessibilityLabel={`Remove ${file.name}`} hitSlop={6} wash="bg-control-active" className="absolute top-0 right-0 size-9 items-end p-1" onPress={onRemove}>
          <View className="size-6 items-center justify-center rounded-md bg-charcoal-card">
            <Icon icon={X} size="detail" color="cream-bright" />
          </View>
        </Press>
      </View>
    );
  return (
    <View className="min-h-16 max-w-64 flex-row items-center gap-1.5 rounded-lg bg-control-hover py-1 pr-1 pl-2.5">
      {file.state === "uploading" ? <Spinner label={`Adding ${file.name}`} /> : <FileKindMark bare kind={file.kind} />}
      <View className="min-w-0 shrink">
        <Text oneLine size="meta">{file.name}</Text>
        {file.state === "failed" ? (
          <Text size="caption" tone="danger" accessibilityRole="alert">{file.problem || "Couldn’t add this."}</Text>
        ) : (
          <Text oneLine size="caption" tone="muted">{file.details}</Text>
        )}
      </View>
      {file.state === "failed" && onRetry ? <IconButton label={`Try ${file.name} again`} icon={RotateCw} onPress={onRetry} /> : null}
      <IconButton label={`Remove ${file.name}`} icon={X} onPress={onRemove} />
    </View>
  );
}

/** What goes with a message, over its text: pictures as small tiles and other files by name. */
export function ComposerFiles({
  files,
  onRemove,
  onRetry,
}: {
  files: readonly ComposerFile[];
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
}) {
  if (!files.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      contentContainerClassName="gap-2 px-1 pt-1 pb-1.5"
    >
      {files.map((file) => (
        <Tile key={file.id} file={file} onRemove={() => onRemove(file.id)} onRetry={onRetry && (() => onRetry(file.id))} />
      ))}
    </ScrollView>
  );
}
