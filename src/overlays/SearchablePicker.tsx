import * as React from "react";
import type { ButtonIcon } from "../controls/Button";
import type { IconButtonProps } from "../controls/IconButton";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "./Command";
import { cn } from "../class_names";
import { selectFieldClass } from "../controls/Select";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { MenuChevron } from "./MenuChevron";
import type { MenuIcon } from "./MenuItem";
import { MenuTrigger } from "./MenuTrigger";
import { Popover, PopoverContent, PopoverTrigger } from "./Popover";

export interface SearchablePickerOption {
  /** The row's key, when two options share a value. */
  id?: string;
  /** What `onPick` gets; the option whose value is the picker's `value` is checked. */
  value: string;
  label: string;
  /** The 18px icon, only when it tells options apart. */
  icon?: MenuIcon;
  /** More words the search matches besides the label. */
  keywords?: ReadonlyArray<string>;
  /** Muted text at the row's end that says where it belongs, such as the Space a Project is in. */
  detail?: string;
  disabled?: boolean;
  /** Why a disabled option can't be picked, in a tooltip. */
  reason?: string;
}

/** A row after the options, set apart by a separator, such as "Lend a folder". */
export interface SearchablePickerAction {
  icon: MenuIcon;
  label: string;
  onSelect(): void;
}

export interface SearchablePickerProps {
  /** Prevent opening or picking while an owning action is in progress. */
  disabled?: boolean;
  /** What is picked, e.g. "Folder": the trigger's name and tooltip and the list's name. */
  label: string;
  /** The trigger's 18px icon. */
  icon?: ButtonIcon;
  /** Undefined while the options are read: the list shows the spinner. */
  options: ReadonlyArray<SearchablePickerOption> | undefined;
  value: string | null | undefined;
  /** What the trigger says when nothing is picked. Defaults to `label`. */
  placeholder?: string;
  /** The search field's placeholder and name, e.g. "Search folders". */
  searchLabel: string;
  /** The one line shown when nothing matches, e.g. "No folders match". */
  emptyLabel: string;
  onPick(value: string): void;
  /** Told each time the list opens, e.g. to read the options again. */
  onOpen?(): void;
  actions?: ReadonlyArray<SearchablePickerAction>;
  /**
   * Opens the list from your own element instead of the default trigger, such as a path line's
   * segment. It must forward its ref and props to a button.
   */
  trigger?: React.ReactElement;
  side?: "top" | "bottom";
  align?: "start" | "end";
  /**
   * The default trigger's size and look. `field` draws it as a form's field, the same frame as a
   * Select's (the pick at its start, the chevron at its end, muted while nothing is picked), for a
   * picker in a dialog's form beside other fields; its list is then the field's width.
   */
  size?: IconButtonProps["size"];
  variant?: "quiet" | "secondary" | "field";
  /** With `variant="field"`, the wiring a `Field` hands its control. */
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  /** Layout only, on the default trigger. */
  className?: string;
}

/**
 * A picker with a search field over its options: a trigger that shows the pick, and a list where
 * typing narrows the rows, the current one checked, actions after a separator. For lists long
 * enough to search (folders, models, Projects); short fixed choices use OptionSelect.
 *
 * ```tsx
 * <SearchablePicker label="Folder" icon={Folder} value={current} onPick={open}
 *   options={folders?.map((f) => ({ value: f.path, label: f.name }))}
 *   searchLabel="Search folders" emptyLabel="No folders match" />
 * ```
 */
export function SearchablePicker(props: SearchablePickerProps) {
  const [open, setOpen] = React.useState(false);
  React.useLayoutEffect(() => {
    if (props.disabled) setOpen(false);
  }, [props.disabled]);
  const picked = props.options?.find((option) => option.value === props.value);
  const close = (then: () => void) => {
    setOpen(false);
    if (!props.disabled) then();
  };
  return (
    <Popover
      open={open && !props.disabled}
      onOpenChange={(next) => {
        if (next && props.disabled) return;
        setOpen(next);
        if (next) props.onOpen?.();
      }}
    >
      {props.trigger ? (
        <PopoverTrigger asChild disabled={props.disabled}>
          {props.trigger}
        </PopoverTrigger>
      ) : props.variant === "field" ? (
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={props.disabled}
            id={props.id}
            aria-label={props.label}
            aria-describedby={props["aria-describedby"]}
            aria-invalid={props["aria-invalid"]}
            data-placeholder={picked ? undefined : ""}
            className={cn(selectFieldClass, props.className)}
          >
            <span>
              <OverflowFadeText>
                {picked?.label || props.placeholder || props.label}
              </OverflowFadeText>
            </span>
            <MenuChevron />
          </button>
        </PopoverTrigger>
      ) : (
        <MenuTrigger
          kind="popover"
          disabled={props.disabled}
          label={props.label}
          icon={props.icon}
          value={
            picked?.label || props.value || props.placeholder || props.label
          }
          size={props.size}
          variant={props.variant}
          className={props.className}
        />
      )}
      <PopoverContent
        align={props.align ?? "start"}
        side={props.side}
        kind="flush"
        size={props.variant === "field" ? "trigger" : undefined}
      >
        <Command label={props.label}>
          <CommandInput
            placeholder={props.searchLabel}
            aria-label={props.searchLabel}
          />
          <CommandList>
            {props.options === undefined ? (
              <PaneLoading label={props.label} inline />
            ) : (
              <>
                <CommandEmpty>{props.emptyLabel}</CommandEmpty>
                <CommandGroup>
                  {props.options.map((option) => {
                    const id = option.id ?? option.value;
                    return (
                      <CommandItem
                        key={id}
                        value={id}
                        keywords={[option.label, ...(option.keywords ?? [])]}
                        icon={option.icon}
                        label={option.label}
                        shortcut={option.detail ? <span className="tracking-normal">{option.detail}</span> : undefined}
                        checked={option.value === props.value}
                        disabled={option.disabled}
                        reason={option.reason}
                        onSelect={() => close(() => props.onPick(option.value))}
                      />
                    );
                  })}
                </CommandGroup>
              </>
            )}
            {props.actions?.length ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  {props.actions.map((action) => (
                    <CommandItem
                      key={action.label}
                      value={`action:${action.label}`}
                      icon={action.icon}
                      label={action.label}
                      onSelect={() => close(action.onSelect)}
                    />
                  ))}
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
