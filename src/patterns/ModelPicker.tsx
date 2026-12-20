// Interaction adapted from OpenChamber (MIT, Copyright (c) 2025 Bohdan Triapitsyn).
import { Gauge } from "lucide-react";
import * as React from "react";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import type { ButtonIcon } from "../controls/Button";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../overlays/Command";
import { DropdownMenu, DropdownMenuContent } from "../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../overlays/MenuItem";
import { MenuTrigger } from "../overlays/MenuTrigger";
import { Popover, PopoverContent } from "../overlays/Popover";
import { Text } from "../display/Text";

/** One model the picker lists. */
export interface ModelPickerModel {
  /** What `onPick` gets. */
  value: string;
  /** Its own name, such as "Sonnet 5.5". */
  label: string;
  /** What else it goes by, such as its id. Not shown; the search matches it. */
  detail?: string;
  /** The reasoning-effort levels it takes, weakest first; empty when it takes none. */
  efforts: readonly string[];
  /** More words the search matches. */
  keywords?: readonly string[];
  /** "more" puts it under "More models", as the engine's own menu does. */
  section?: "main" | "more";
  /** Optional provider name for filtering a multi-provider list. */
  provider?: string;
}

export interface ModelPickerProps {
  /** What is picked, such as "Model": the trigger's name and the list's name. */
  label: string;
  /** The 18px mark before the name, such as the engine's. */
  icon?: ButtonIcon;
  /** Undefined while the models are read: the list shows the spinner. */
  models: readonly ModelPickerModel[] | undefined;
  /** The current model's value; no row is checked when it matches none. */
  value: string;
  /** What the trigger says: the current model's name. */
  shown: string;
  /** The current effort, or "" when the current model takes none. */
  effort: string;
  /** The current model's levels; the effort button hides when there are none. */
  efforts: readonly string[];
  /** The level a row would run at if picked now. */
  effortFor(value: string): string;
  /** A level's name: the engine's own when it gives one. */
  effortLabel(level: string): string;
  /** What the engine notes on a level in its menu, such as "Recommended". */
  effortNote?(level: string): string | undefined;
  /** A row picked, with the level shown on it (changed by the arrow keys, or its own). */
  onPick(value: string, effort: string): void;
  /** Register keyboard jumps only on the mounted model list. */
  registerShortcuts?(
    element: HTMLElement,
    choose: (index: number) => void,
    picker: { close(): void; switchProvider?(direction: 1 | -1): void },
  ): () => void;
  /** Register this mounted picker, including its visible effort menu. */
  registerControls?(
    element: HTMLElement,
    control: {
      open(): void;
      openEffort(): boolean;
      stepEffort(direction: 1 | -1): boolean;
    },
  ): () => void;
  /** T3 additive selection, scoped to composers that can launch worktrees. */
  selectedModels?: readonly string[];
  /** Keep the picker open and toggle every selection in a comparison-only dialog. */
  comparisonOnly?: boolean;
  onToggleModel?(value: string): void;
  onEffort(level: string): void;
  /** More rows at the end of the effort menu, such as a speed switch. */
  effortRows?: React.ReactNode;
  /** `icon` when the bar is short of room: the mark and a gauge, without words. */
  mode?: "full" | "icon";
  disabled?: boolean;
}

/**
 * The model and how hard it thinks, as two buttons side by side (after OpenChamber's): the model
 * opens a search over the models, one name per row and a radio bullet on the current one; a model picked
 * runs at the level last used with it. The level is its own button and menu, shown only for a model
 * that takes levels.
 *
 * ```tsx
 * <ModelPicker label="Model" icon={mark} models={models} value={id} shown="Sonnet 5.5"
 *   effort="medium" efforts={levels} effortFor={rowEffort} effortLabel={nameOf}
 *   onPick={(model, effort) => choose({ model, effort })} onEffort={(effort) => choose({ effort })} />
 * ```
 */
export function ModelPicker(props: ModelPickerProps) {
  const icon = props.mode === "icon";
  const [modelOpen, setModelOpen] = React.useState(false);
  const [effortOpen, setEffortOpen] = React.useState(false);
  return (
    <div
      className="flex min-w-0 max-w-full items-center gap-1"
      data-composer-control="model"
      ref={(element) => {
        if (!element || props.disabled) return;
        return props.registerControls?.(element, {
          open: () => setModelOpen(true),
          openEffort() {
            if (!props.efforts.length) return false;
            setEffortOpen(true);
            return true;
          },
          // T3 Code TraitsPicker.getReasoningTraitStep (3230a8a3).
          // The CLI catalog already contains only selectable levels in order.
          stepEffort(direction) {
            const levels = props.efforts;
            const current = levels.indexOf(props.effort);
            if (levels.length < 2 || current < 0) return false;
            const next =
              levels[(current + direction + levels.length) % levels.length];
            if (!next || next === props.effort) return false;
            props.onEffort(next);
            return true;
          },
        });
      }}
    >
      <ModelList {...props} open={modelOpen} setOpen={setModelOpen} />
      {props.efforts.length ? (
        <DropdownMenu open={effortOpen} onOpenChange={setEffortOpen}>
          {icon ? (
            <MenuTrigger
              label={`Reasoning effort: ${props.effortLabel(props.effort)}`}
              iconOnly
              icon={Gauge}
              disabled={props.disabled}
            />
          ) : (
            <MenuTrigger
              label="Reasoning effort"
              icon={Gauge}
              value={props.effortLabel(props.effort)}
              chevron={false}
              disabled={props.disabled}
              className="shrink-0"
            />
          )}
          <DropdownMenuContent
            align="start"
            side="top"
            width="md"
            data-misty-layer-portal
          >
            <MenuRadioGroup value={props.effort} onValueChange={props.onEffort}>
              {props.efforts.map((level) => {
                const note = props.effortNote?.(level);
                return (
                  <MenuRadioItem
                    key={level}
                    value={level}
                    label={props.effortLabel(level)}
                    state={note ? <Text tone="muted">{note}</Text> : undefined}
                  />
                );
              })}
            </MenuRadioGroup>
            {props.effortRows}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}

function ModelList(
  props: ModelPickerProps & { open: boolean; setOpen(value: boolean): void },
) {
  const { open } = props;
  const [query, setQuery] = React.useState("");
  const [provider, setProvider] = React.useState("");
  const search = React.useRef<HTMLInputElement>(null);
  const setOpen = (next: boolean) => {
    if (!next) {
      setQuery("");
      setProvider("");
    }
    props.setOpen(next);
  };
  // Adapted from T3 Code ModelPickerContent (3230a8a3, MIT © 2026 T3 Tools Inc.).
  // cmdk's onSelect omits the originating event. Read the modifier before it dispatches.
  const additive = React.useRef(false);
  const providers = [
    ...new Set(
      props.models?.flatMap((model) =>
        model.provider ? [model.provider] : [],
      ),
    ),
  ];
  const filter =
    providers.length > 1 && providers.includes(provider) ? provider : "";
  const models = filter
    ? props.models?.filter((model) => model.provider === filter)
    : props.models;
  const showProvider = (name: string) => {
    setQuery("");
    setProvider(name);
    search.current?.focus();
  };
  // T3 adjacentModelPickerProvider with All as the first entry. Browsing
  // affects the visible list only. Each row retains its original model key.
  const switchProvider = (direction: 1 | -1) => {
    const entries = ["", ...providers];
    const index = entries.indexOf(filter);
    showProvider(
      entries[(index + direction + entries.length) % entries.length] ?? "",
    );
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {props.mode === "icon" ? (
        <MenuTrigger
          kind="popover"
          label={`${props.label}: ${props.shown}`}
          iconOnly
          icon={props.icon}
          disabled={props.disabled}
        />
      ) : (
        <MenuTrigger
          kind="popover"
          label={props.label}
          icon={props.icon}
          value={props.shown}
          chevron={false}
          disabled={props.disabled}
          className="max-w-full"
        />
      )}
      <PopoverContent
        align="start"
        side="top"
        kind="flush"
        size="lg"
        onOpenAutoFocus={(event) => {
          if (search.current) {
            event.preventDefault();
            search.current.focus();
          }
        }}
        data-misty-layer-portal
      >
        {providers.length > 1 && (
          <>
            <ChoiceGroup
              label="Provider"
              value={filter || "*"}
              fill
              className="m-2"
              options={[
                { value: "*", label: "All" },
                ...providers.map((name) => ({ value: name, label: name })),
              ]}
              onChange={(name) => showProvider(name === "*" ? "" : name)}
            />
            <span className="sr-only" role="status">
              {filter || "All providers"}
            </span>
          </>
        )}
        <Command
          ref={(root) => {
            if (!root || !props.registerShortcuts) return;
            // cmdk filters and reorders the rows. Follow the visible order,
            // like T3 ModelPickerContent, and reuse the normal pick path.
            return props.registerShortcuts(
              root,
              (index) => {
                if (props.disabled || !open) return;
                const active = Array.from(
                  root.querySelectorAll<HTMLElement>("[data-model-option]"),
                ).filter(
                  (row) =>
                    !row.closest(
                      "[hidden],[aria-disabled=true],[aria-hidden=true]",
                    ),
                );
                active[index]?.click();
              },
              {
                close: () => setOpen(false),
                switchProvider:
                  providers.length > 1 ? switchProvider : undefined,
              },
            );
          }}
          label={props.label}
          defaultValue={props.value}
          onClickCapture={(event) => {
            additive.current = event.shiftKey;
          }}
          onKeyDownCapture={(event) => {
            additive.current = event.key === "Enter" && event.shiftKey;
          }}
        >
          <CommandInput
            ref={search}
            value={query}
            onValueChange={setQuery}
            placeholder="Search models"
            aria-label="Search models"
          />
          <CommandList>
            {models === undefined ? (
              <PaneLoading label={props.label} inline />
            ) : (
              <>
                <CommandEmpty>
                  {models.length
                    ? "No models match"
                    : "This engine doesn't list its models"}
                </CommandEmpty>
                {[
                  models.filter((model) => model.section !== "more"),
                  models.filter((model) => model.section === "more"),
                ].map((group, index) =>
                  group.length ? (
                    <React.Fragment key={index}>
                      {index > 0 &&
                      models.some((model) => model.section !== "more") ? (
                        <CommandSeparator />
                      ) : null}
                      <CommandGroup>
                        {group.map((model) => (
                          <CommandItem
                            data-model-option=""
                            key={model.value}
                            value={model.value}
                            keywords={[
                              model.label,
                              ...(model.detail ? [model.detail] : []),
                              ...(model.keywords ?? []),
                            ]}
                            label={model.label}
                            description={
                              model.detail && model.detail !== model.label
                                ? model.detail
                                : model.value !== "default" &&
                                    model.value !== model.label
                                  ? model.value
                                  : undefined
                            }
                            checked={
                              props.selectedModels?.includes(model.value) ??
                              model.value === props.value
                            }
                            onSelect={() => {
                              if (
                                (additive.current || props.comparisonOnly) &&
                                props.onToggleModel
                              ) {
                                additive.current = false;
                                props.onToggleModel(model.value);
                                return;
                              }
                              setOpen(false);
                              props.onPick(
                                model.value,
                                props.effortFor(model.value),
                              );
                            }}
                          />
                        ))}
                      </CommandGroup>
                    </React.Fragment>
                  ) : null,
                )}
              </>
            )}
          </CommandList>
          {props.onToggleModel && (
            <Text tone="muted" size="caption" wrap className="px-3 py-2">
              {props.comparisonOnly
                ? "Click or press Enter to add or remove a model. Press Escape to finish choosing."
                : "Shift-click or press Shift+Enter to compare models in separate worktrees."}
            </Text>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
