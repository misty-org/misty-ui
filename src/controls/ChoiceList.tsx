import { Check } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { cn } from "../class_names";
import { renderIcon, type IconSource } from "../layout/ActionBar";
import { Text } from "../display/Text";
import { Pressable } from "./Pressable";

export type ChoiceRowProps = {
  selected: boolean;
  /** One of several that can be picked together: the row is a checkbox, not a radio. */
  multiple?: boolean;
  label: string;
  /** What the choice is, before its words: only where the icon tells the choices apart (text and voice). */
  icon?: IconSource;
  /** One muted line about the choice, up to two lines before it fades. */
  description?: string;
  /** The number key that picks it, announced as its shortcut. */
  shortcut?: number;
  shortcutPrefix?: string;
  disabled?: boolean;
  onSelect(): void;
};

/**
 * One answer to choose: its number key when it has one, its words, a line about it, and a
 * checkmark at the right once chosen. Rows live in a ChoiceList, which gives them their group.
 */
function ChoiceRow({
  selected,
  multiple,
  label,
  icon,
  description,
  shortcut,
  shortcutPrefix,
  disabled,
  onSelect,
}: ChoiceRowProps) {
  return (
    <Pressable
      role={multiple ? "checkbox" : "radio"}
      aria-checked={selected}
      aria-keyshortcuts={
        shortcut
          ? shortcutPrefix
            ? `Alt+${shortcut}`
            : String(shortcut)
          : undefined
      }
      disabled={disabled}
      data-slot="choice-row"
      className="flex min-h-8 w-full items-center gap-3 rounded-lg py-1.5 pr-2 pl-3 text-left hover:bg-control-hover"
      onClick={onSelect}
    >
      {shortcut ? (
        <span
          aria-hidden="true"
          className={cn(
            "grid h-5 min-w-5 shrink-0 place-items-center rounded-md px-1 text-caption tabular-nums",
            selected
              ? "bg-cream text-charcoal-bg"
              : "bg-row-hover text-cream-muted",
          )}
        >
          {`${shortcutPrefix ?? ""}${shortcut}`}
        </span>
      ) : null}
      {renderIcon(icon)}
      <span className="grid min-w-0 flex-1">
        <Text size="control" full>
          {label}
        </Text>
        {description ? (
          <Text size="meta" tone="muted" lines={2} full>
            {description}
          </Text>
        ) : null}
      </span>
      {selected ? <Check aria-hidden="true" className="shrink-0" /> : null}
    </Pressable>
  );
}

export type ChoiceListOption = {
  /** What is picked; defaults to the label. */
  value?: string;
  label: string;
  icon?: IconSource;
  description?: string;
  /** Details outside the button so reading or selecting text never chooses an option. */
  preview?: ReactNode;
  disabled?: boolean;
};

export type ChoiceListProps = {
  /** What is being chosen, for screen readers: usually the question itself. */
  label: string;
  options: ReadonlyArray<ChoiceListOption>;
  /** The picked values. One at most unless `multiple`. */
  selected: ReadonlyArray<string>;
  /** Called with the value of the row chosen; the caller toggles or replaces. */
  onSelect(value: string): void;
  /** Several may be picked: the rows are checkboxes. */
  multiple?: boolean;
  /** Announces 1–9 as each row's shortcut. The caller handles the keys. */
  shortcuts?: boolean;
  /** Holding Alt or Option picks an option while editing a text answer. */
  shortcutPrefix?: "Alt+" | "⌥";
  disabled?: boolean;
  /** Layout only: margins or placement. */
  className?: string;
};

/**
 * A vertical list of choices on one RowGroup's fill, with no lines between them, the number key
 * before each when `shortcuts`, and a checkmark on each picked row: one pick
 * (a radio group) or several (`multiple`). For questions an agent asks, quiz answers and other
 * pick-from-these lists whose rows carry a line of description. Short sets of mutually exclusive
 * options in a bar use ChoiceGroup instead.
 *
 * ```tsx
 * <ChoiceList label={question.text} multiple={question.multiSelect}
 *   options={question.options} selected={picked} onSelect={toggle} shortcuts />
 * ```
 */
export function ChoiceList({
  label,
  options,
  selected,
  onSelect,
  multiple = false,
  shortcuts = false,
  shortcutPrefix,
  disabled = false,
  className,
}: ChoiceListProps) {
  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-label={label}
      data-slot="choice-list"
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-0.5 rounded-xl bg-row-hover p-1",
        className,
      )}
    >
      {options.map((option, index) => {
        const value = option.value ?? option.label;
        // Adapted from T3 Code ComposerPendingUserInputPanel.tsx (3230a8a3, MIT © 2026 T3 Tools Inc.).
        return (
          <Fragment key={value}>
            <ChoiceRow
              multiple={multiple}
              selected={selected.includes(value)}
              label={option.label}
              icon={option.icon}
              description={option.description}
              shortcut={shortcuts && index < 9 ? index + 1 : undefined}
              shortcutPrefix={shortcutPrefix}
              disabled={disabled || option.disabled}
              onSelect={() => onSelect(value)}
            />
            {option.preview ? (
              <div
                className={cn(
                  "min-w-0 pe-2 pb-1.5",
                  shortcuts ? "ps-11" : "ps-3",
                )}
              >
                {option.preview}
              </div>
            ) : null}
          </Fragment>
        );
      })}
    </div>
  );
}
