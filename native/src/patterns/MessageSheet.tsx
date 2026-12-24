import type { LucideIcon } from "lucide-react-native";
import { SmilePlus } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { BottomSheet } from "../overlays/BottomSheet";

const quick = ["👍", "❤️", "😂", "🎉", "👀"];
export type MessageTool = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Deletes. It comes last and asks once more. */
  danger?: boolean;
  onSelect: () => void;
};

/** A message's tools, the same in every chat: quick reactions over rows in one fixed order. */
export function MessageSheet({
  open,
  onClose,
  onReact,
  emojiPanel,
  tools,
}: {
  open: boolean;
  onClose: () => void;
  /** Left out for someone who may not react here. */
  onReact?: (emoji: string) => void;
  /** Every other emoji, where the sheet's own few aren't enough. */
  emojiPanel?: (onPick: (emoji: string) => void) => ReactNode;
  tools: readonly MessageTool[];
}) {
  const [page, setPage] = useState<"tools" | "emoji" | "delete">("tools");
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPage("tools");
  }
  const danger = tools.find((tool) => tool.danger);
  const pick = (act: () => void) => {
    onClose();
    act();
  };
  const react = (emoji: string) => pick(() => onReact?.(emoji));
  const face = (emoji: string, className: string) => (
    <Press key={emoji} accessibilityLabel={`React with ${emoji}`} wash="rounded-lg bg-control-active" className={className} onPress={() => react(emoji)}>
      <Text allowFontScaling={false} className="text-[24px] leading-[32px]">{emoji}</Text>
    </Press>
  );
  return (
    <BottomSheet full={page === "emoji"} open={open} onClose={onClose} label="Message actions" title={page === "delete" ? "Delete this message?" : undefined}>
      {page === "emoji" ? (
        emojiPanel?.(react)
      ) : page === "delete" && danger ? (
        <View className="flex-row gap-2 px-3 pt-2">
          <Button size="lg" variant="quiet" label="Cancel" className="flex-1" onPress={onClose} />
          <Button size="lg" variant="danger" label="Delete" className="flex-1" onPress={() => pick(danger.onSelect)} />
        </View>
      ) : (
        <>
          {onReact ? (
            <View className="flex-row gap-1.5 px-3 pb-2">
              {quick.map((emoji) => face(emoji, "h-11 flex-1 items-center justify-center rounded-lg bg-row-hover"))}
              {emojiPanel ? (
                <Press
                  accessibilityLabel="More reactions"
                  wash="rounded-lg bg-control-active"
                  className="h-11 flex-1 items-center justify-center rounded-lg bg-row-hover"
                  onPress={() => setPage("emoji")}
                >
                  <Icon icon={SmilePlus} size="leading" color="cream-muted" />
                </Press>
              ) : null}
            </View>
          ) : null}
          <View className="gap-0.5 px-2">
            {tools.map((tool) => (
              <Press
                key={tool.id}
                accessibilityLabel={tool.label}
                wash="rounded-lg bg-charcoal-hover"
                className="min-h-11 flex-row items-center gap-3 rounded-lg px-2.5 py-1"
                onPress={() => (tool.danger ? setPage("delete") : pick(tool.onSelect))}
              >
                <Icon icon={tool.icon} color={tool.danger ? "danger" : "cream-muted"} />
                <Text className={cn("flex-1", tool.danger && "text-danger")}>{tool.label}</Text>
              </Press>
            ))}
          </View>
        </>
      )}
    </BottomSheet>
  );
}
