import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { entryMark } from "@misty-ui/shared/patterns/review/workingTreeEntries";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import type { RowActions } from "../controls/SwipeRow";
import { Badge } from "../display/Badge";
import { ChangeCount } from "../display/ChangeCount";
import { Text } from "../display/Text";
import { useLargeText } from "../lib/largeText";

const words: Record<string, string> = { A: "added", U: "new", "?": "new", D: "deleted", R: "renamed", C: "copied", M: "changed", "!": "in conflict" };

export type ChangedFileRowProps = RowActions & {
  path: string;
  /** The letter Git marks it with. Without one, only its lines are counted. */
  status?: string;
  added?: number;
  removed?: number;
  /** One thing to do with it at the row's end, such as staging it. */
  action?: { label: string; icon: LucideIcon; disabled?: boolean; onPress: () => void };
  onPress: () => void;
  onLongPress?: () => void;
};

/** A changed file: its name, the folder it is in, and how much of it changed. */
export function ChangedFileRow({ path, status, added = 0, removed = 0, action, onPress, onLongPress, ...rowActions }: ChangedFileRowProps) {
  const large = useLargeText();
  const slash = path.lastIndexOf("/");
  const name = path.slice(slash + 1);
  const folder = slash > 0 ? path.slice(0, slash) : "";
  const { code, tone } = entryMark(status);
  const letter = code === "?" ? "U" : code;
  const count = added || removed ? <ChangeCount added={added} removed={removed} /> : null;
  return (
    <View className="flex-row items-center bg-charcoal-bg pr-2">
      <Press
        {...rowActions}
        scrolls
        accessibilityLabel={[name, folder && `in ${folder}`, code && (words[code] ?? "changed"), count && `${added} added, ${removed} removed`].filter(Boolean).join(", ")}
        wash="bg-row-active"
        className="min-h-12 min-w-0 flex-1 flex-row items-center gap-3 py-1.5 pr-2 pl-4"
        onPress={onPress}
        onLongPress={onLongPress}
      >
        {letter ? <Badge label={letter} tone={tone} className="min-w-6 justify-center self-center" /> : null}
        <View className="min-w-0 flex-1">
          <Text oneLine={!large}>{name}</Text>
          {folder ? <Text oneLine ellipsizeMode="head" size="caption" tone="muted">{folder}</Text> : null}
          {large ? count : null}
        </View>
        {large ? null : count}
      </Press>
      {action ? <IconButton label={`${action.label} ${name}`} icon={action.icon} disabled={action.disabled} onPress={action.onPress} /> : null}
    </View>
  );
}
