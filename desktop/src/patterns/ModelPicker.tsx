import { Settings, Zap } from "lucide-react";
import * as React from "react";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { Button, type ButtonIcon } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { LevelName, LevelSlider } from "../controls/LevelSlider";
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
import { MenuIconSlot } from "../overlays/MenuItem";
import { MenuTrigger } from "../overlays/MenuTrigger";
import { Popover, PopoverContent } from "../overlays/Popover";
import { Text } from "../display/Text";

/** One model the picker lists. */
export interface ModelPickerModel {
  /** What `onPick` gets. */
  value: string;
  /** Its own name, such as "Sonnet 5.5". */
  label: string;
  /**
   * What else it goes by, such as its id. The search matches it; it shows only beside a model that
   * shares its name with another.
   */
  detail?: string;
  /** The reasoning-effort levels it takes, weakest first; empty when it takes none. */
  efforts: readonly string[];
  /** More words the search matches. */
  keywords?: readonly string[];
  /** "more" puts it under "More models", as the engine's own menu does. */
  section?: "main" | "more";
  /** Whose model it is, for a list with several agents' or providers' models. */
  provider?: string;
}

/** One agent in the picker's rail. */
export interface ModelPickerAgent {
  value: string;
  /** Its name, which its models give as their `provider`. */
  label: string;
  /** Its logo. */
  icon: ButtonIcon;
}

/** A faster way to run the same model, as a switch beside the effort. */
export interface ModelPickerSpeed {
  /** The engine's own name for it, such as "Fast". */
  label: string;
  on: boolean;
  onChange(on: boolean): void;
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
  /** The current model's levels; the effort slider hides when there are none. */
  efforts: readonly string[];
  /** The level a row would run at if picked now. */
  effortFor(value: string): string;
  /** A level's name: the engine's own when it gives one. */
  effortLabel(level: string): string;
  /** What the engine notes on a level, such as "Recommended": its tooltip at the picker's foot. */
  effortNote?(level: string): string | undefined;
  /** A row picked, with the level shown on it (changed by the arrow keys, or its own). */
  onPick(value: string, effort: string): void;
  /** Register keyboard jumps only on the mounted model list. */
  registerShortcuts?(
    element: HTMLElement,
    choose: (index: number) => void,
    picker: { close(): void; switchProvider?(direction: 1 | -1): void },
  ): () => void;
  /** Register this mounted picker, including its effort slider. */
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
  /** The model's faster speed, when it has one. */
  speed?: ModelPickerSpeed;
  /**
   * The agents whose models are listed, as a rail of logos beside them. The picker opens on the
   * current model's agent, a logo shows another's models, and a search looks through them all.
   * Leave out where the agent is fixed.
   */
  agents?: readonly ModelPickerAgent[];
  /** Opens where agents are installed and signed in: the rail's last button. */
  onManageAgents?(): void;
  /** Which edge of its trigger the picker lines up with. Default "start". */
  align?: "start" | "end";
  /** `icon` when the bar is short of room: the mark, without words. */
  mode?: "full" | "icon";
  disabled?: boolean;
}

/**
 * Which agent, which model and how hard it thinks, as one quiet button ("Opus 5.6 High") that
 * opens one popup: a search over the models, one name per row and a radio bullet on the current
 * one, the agents as a rail of logos beside them when there is a choice of agent (`agents`), and at
 * the foot the effort as a slider with the model's faster speed after it. It stays open after a
 * pick, until a click outside it or Escape. A model picked runs at the
 * level last used with it. The foot shows only for a model that takes levels or has a faster speed.
 * A composer never draws the agent, the effort or the speed as buttons of their own.
 *
 * ```tsx
 * <ModelPicker label="Model" icon={mark} models={models} value={id} shown="Sonnet 5.5"
 *   effort="medium" efforts={levels} effortFor={rowEffort} effortLabel={nameOf}
 *   onPick={(model, effort) => choose({ model, effort })} onEffort={(effort) => choose({ effort })} />
 * ```
 */
export function ModelPicker(props: ModelPickerProps) {
  const [open, setOpen] = React.useState(false);
  const toEffort = React.useRef(false);
  return (
    <div
      className="flex min-w-0 max-w-full items-center"
      data-composer-control="model"
      ref={(element) => {
        if (!element || props.disabled) return;
        return props.registerControls?.(element, {
          open: () => setOpen(true),
          openEffort() {
            if (!props.efforts.length) return false;
            toEffort.current = true;
            setOpen(true);
            return true;
          },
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
      <ModelList {...props} open={open} setOpen={setOpen} toEffort={toEffort} />
    </div>
  );
}

/** The agents beside the models. Its keys stay its own, so the list never picks a model for them. */
function AgentRail(
  props: Pick<ModelPickerProps, "agents" | "disabled" | "onManageAgents"> & {
    /** The agent whose models are listed; "" while a search looks through them all. */
    shown: string;
    onShow(name: string): void;
  },
) {
  return (
    <div
      role="group"
      aria-label="Agents"
      className="scrollbar-none flex shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-charcoal-border p-1"
      // A click leaves the focus in the search, so typing goes on there.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "Escape") event.stopPropagation();
      }}
    >
      {props.agents?.map((agent) => (
        <IconButton
          key={agent.value}
          label={agent.label}
          tooltipSide="left"
          aria-pressed={agent.label === props.shown}
          disabled={props.disabled}
          onClick={() => props.onShow(agent.label)}
        >
          <MenuIconSlot icon={agent.icon} inButton />
        </IconButton>
      ))}
      {props.onManageAgents ? (
        <IconButton
          label="Manage agents"
          tooltipSide="left"
          className="mt-auto"
          onClick={props.onManageAgents}
        >
          <Settings />
        </IconButton>
      ) : null}
    </div>
  );
}

/** How hard the model thinks and how fast it runs, at the picker's foot. */
function EffortFoot(props: ModelPickerProps) {
  const { efforts, effort, onEffort, speed } = props;
  const at = Math.max(0, efforts.indexOf(effort));
  // The level under the thumb while it is dragged; only letting go picks it.
  const [dragged, setDragged] = React.useState<number>();
  if (!efforts.length && !speed) return null;
  const shown = efforts[dragged ?? at] ?? effort;
  const note = props.effortNote?.(shown);
  const level = dragged ?? at;
  return (
    <div
      data-slot="model-picker-foot"
      className="flex shrink-0 flex-col border-t border-charcoal-border px-3 py-2"
    >
      <div className="flex min-h-7 items-center justify-between gap-2">
        {efforts.length ? (
          <LevelName level={level} levels={efforts.length}>
            {props.effortLabel(shown)}
          </LevelName>
        ) : null}
        {note || speed ? (
          <div className="ml-auto flex min-w-0 items-center gap-2">
            {note ? (
              <Text size="control" tone="muted" className="min-w-0 text-right">
                {note}
              </Text>
            ) : null}
            {speed ? (
              <Button
                variant="quiet"
                size="sm"
                icon={Zap}
                aria-pressed={speed.on}
                disabled={props.disabled}
                onClick={() => speed.onChange(!speed.on)}
              >
                {speed.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {efforts.length > 1 ? (
        <LevelSlider
          aria-label="Reasoning effort"
          aria-valuetext={[props.effortLabel(shown), note]
            .filter(Boolean)
            .join(", ")}
          className="mt-1 mb-1.5"
          levels={efforts.length}
          value={level}
          disabled={props.disabled}
          onValueChange={setDragged}
          onValueCommit={(next) => {
            setDragged(undefined);
            const picked = efforts[next];
            if (picked && picked !== effort) onEffort(picked);
          }}
        />
      ) : null}
    </div>
  );
}

function ModelList(
  props: ModelPickerProps & {
    open: boolean;
    setOpen(value: boolean): void;
    /** Opened for the effort: the slider takes the focus instead of the search. */
    toEffort: React.RefObject<boolean>;
  },
) {
  const { open } = props;
  const [query, setQuery] = React.useState("");
  // The provider browsed to; until then a rail shows the current model's own agent.
  const [provider, setProvider] = React.useState<string>();
  const search = React.useRef<HTMLInputElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const effort = props.efforts.length ? props.effortLabel(props.effort) : "";
  const railed = Boolean(props.agents?.length);
  const setOpen = (next: boolean) => {
    if (!next) {
      setQuery("");
      setProvider(undefined);
    }
    props.setOpen(next);
  };
  // cmdk's onSelect omits the originating event. Read the modifier before it dispatches.
  const additive = React.useRef(false);
  const providers = [
    ...new Set(
      props.models?.flatMap((model) =>
        model.provider ? [model.provider] : [],
      ),
    ),
  ];
  const own = props.models?.find((model) => model.value === props.value);
  const browsed = provider ?? (railed ? (own?.provider ?? "") : "");
  const filter =
    (providers.length > 1 || railed) &&
    providers.includes(browsed) &&
    !(railed && query.trim())
      ? browsed
      : "";
  const models = filter
    ? props.models?.filter((model) => model.provider === filter)
    : props.models;
  // A name alone tells most models apart; two with the same name show what else they go by.
  const names = new Map<string, number>();
  for (const model of models ?? [])
    names.set(model.label, (names.get(model.label) ?? 0) + 1);
  const showProvider = (name: string) => {
    setQuery("");
    setProvider(name);
    search.current?.focus();
  };
  // T3 adjacentModelPickerProvider with All as the first entry. Browsing
  // affects the visible list only. Each row retains its original model key.
  const switchProvider = (direction: 1 | -1) => {
    const entries = railed ? providers : ["", ...providers];
    const index = entries.indexOf(filter);
    showProvider(
      entries[(index + direction + entries.length) % entries.length] ?? "",
    );
  };
  const { onManageAgents } = props;
  const manageAgents = onManageAgents
    ? () => {
        setOpen(false);
        onManageAgents();
      }
    : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <MenuTrigger
        kind="popover"
        label={[`${props.label}: ${props.shown}`, effort]
          .filter(Boolean)
          .join(", ")}
        icon={props.icon}
        disabled={props.disabled}
        iconOnly={props.mode === "icon"}
        className={props.mode === "icon" ? undefined : "max-w-full"}
        value={
          <>
            <span className="text-cream">{props.shown}</span>
            {effort ? ` ${effort}` : null}
          </>
        }
      />
      <PopoverContent
        ref={content}
        align={props.align ?? "start"}
        side="top"
        kind="flush"
        size="lg"
        aria-label={props.label}
        // A pick can move the focus to the composer; only a click outside closes it.
        onFocusOutside={(event) => event.preventDefault()}
        onOpenAutoFocus={(event) => {
          const slider = props.toEffort.current
            ? content.current?.querySelector<HTMLElement>("[role=slider]")
            : null;
          props.toEffort.current = false;
          const target = slider ?? search.current;
          if (target) {
            event.preventDefault();
            target.focus();
          }
        }}
        data-misty-layer-portal
      >
        {providers.length > 1 && !railed && (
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
          className="h-auto min-h-0"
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
          <div className={railed ? "flex h-72 min-h-0" : "contents"}>
            {railed ? (
              <AgentRail
                agents={props.agents}
                disabled={props.disabled}
                shown={filter}
                onShow={showProvider}
                onManageAgents={manageAgents}
              />
            ) : null}
            <CommandList
              className={railed ? "max-h-none min-w-0 flex-1" : undefined}
            >
              {models === undefined ? (
                <PaneLoading label={props.label} inline />
              ) : (
                <>
                  <CommandEmpty>
                    {models.length
                      ? "No models match"
                      : "No models listed"}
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
                                (names.get(model.label) ?? 0) > 1
                                  ? (model.detail ?? model.value)
                                  : railed && !filter
                                    ? model.provider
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
          </div>
          {props.onToggleModel && (
            <Text tone="muted" size="caption" wrap className="px-3 py-2">
              {props.comparisonOnly
                ? "Click or press Enter to add or remove a model. Press Escape to finish choosing."
                : "Shift-click or press Shift+Enter to compare models in separate worktrees."}
            </Text>
          )}
        </Command>
        <EffortFoot {...props} />
      </PopoverContent>
    </Popover>
  );
}
