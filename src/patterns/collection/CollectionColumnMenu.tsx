import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { reorderIds } from "../../hooks/use_pointer_reorder";
import { MenuCheckItem, MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import type { CollectionColumn } from "./collection_item_types";

/** The columns a person can show and order in a list (CollectionItems' `chooseColumns`). */
export type CollectionColumnChoice = {
  /** Every column after the name, shown or not, in the caller's order. */
  all: CollectionColumn[];
  /** The shown columns' keys, in the order drawn. */
  shown: string[];
  onChange: (shown: string[]) => void;
  /** Puts back the caller's columns and widths; left out while nothing was changed. */
  onReset?: () => void;
};

/** Moves a shown column one place left or right. */
export function shiftColumn(shown: string[], key: string, direction: -1 | 1) {
  const target = shown[shown.indexOf(key) + direction];
  return target === undefined ? shown : reorderIds(shown, [key], target, direction === 1);
}

/** Shows a column after the ones the caller puts before it, or takes it away. */
function toggleColumn({ all, shown }: CollectionColumnChoice, key: string, on: boolean) {
  if (!on) return shown.filter((each) => each !== key);
  const keys = all.map((column) => column.key);
  const before = keys
    .slice(0, keys.indexOf(key))
    .reverse()
    .find((each) => shown.includes(each));
  const at = before === undefined ? 0 : shown.indexOf(before) + 1;
  return [...shown.slice(0, at), key, ...shown.slice(at)];
}

/** The header's menu: which columns show, and the place of the one it was opened on (`aimed`). */
export function CollectionColumnRows({
  choice,
  aimed,
}: {
  choice: CollectionColumnChoice;
  aimed?: string;
}) {
  const { all, shown, onChange, onReset } = choice;
  const at = aimed === undefined ? -1 : shown.indexOf(aimed);
  const shift = (direction: -1 | 1) => () => onChange(shiftColumn(shown, shown[at], direction));
  return (
    <>
      {at >= 0 ? (
        <>
          <MenuItem
            icon={ArrowLeft}
            label="Move left"
            disabled={at === 0}
            onSelect={shift(-1)}
          />
          <MenuItem
            icon={ArrowRight}
            label="Move right"
            disabled={at === shown.length - 1}
            onSelect={shift(1)}
          />
          <MenuSeparator />
        </>
      ) : null}
      <MenuCheckItem label="Name" checked disabled reason="The name always shows" />
      {all.map((column) => (
        <MenuCheckItem
          key={column.key}
          label={column.label}
          checked={shown.includes(column.key)}
          onCheckedChange={(on) => onChange(toggleColumn(choice, column.key, on))}
        />
      ))}
      <MenuSeparator />
      <MenuItem
        icon={RotateCcw}
        label="Reset columns"
        disabled={!onReset}
        onSelect={onReset}
      />
    </>
  );
}
