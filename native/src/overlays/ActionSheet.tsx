import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { OptionRow } from "../controls/OptionRow";
import { Icon } from "../icons/Icon";
import { BottomSheet } from "./BottomSheet";

export type ActionRow = {
  label: string;
  /** A quiet word at the row's end. */
  detail?: string;
  icon?: LucideIcon;
  /** A face in place of a glyph. */
  face?: ReactNode;
  /** Given for a choice: whether it is the one picked. */
  selected?: boolean;
  /** The choice stands alone, to turn on or off, so it ends in a box and not a bullet. */
  many?: boolean;
  danger?: boolean;
  onPress: () => void;
};

/** A menu as rows rising from the bottom of the screen. Picking one closes it. */
export function ActionSheet({
  open,
  onClose,
  title,
  label = title,
  rows,
}: {
  open: boolean;
  onClose: () => void;
  /** Shown over the rows, when they need one. */
  title?: string;
  rows: readonly ActionRow[];
} & ({ label: string } | { title: string; label?: string })) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={title}
      label={label}
      footer={<Button size="lg" variant="secondary" label="Cancel" onPress={onClose} className="mx-3 mt-2" />}
    >
      <View className="gap-0.5">
        {rows.map((row, index) => (
          <OptionRow
            // Two folders on the way to a page can have the same name.
            key={`${index}-${row.label}`}
            label={row.label}
            detail={row.detail}
            mark={row.face ?? (row.icon ? <Icon icon={row.icon} color={row.danger ? "danger" : "cream-muted"} /> : undefined)}
            selected={row.selected}
            many={row.many}
            danger={row.danger}
            onPress={() => {
              onClose();
              row.onPress();
            }}
          />
        ))}
      </View>
    </BottomSheet>
  );
}
