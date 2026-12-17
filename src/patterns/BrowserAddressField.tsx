// Address previews, Escape and row removal adapted from Orca's browser-pane
// address bar. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { History, PanelsTopLeft, X } from "lucide-react";
import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Input } from "../controls/Input";
import { Text } from "../display/Text";
import { NavRow } from "../navigation/NavRow";
import { BrowserHistoryDialog } from "./BrowserHistoryDialog";
import type { BrowserHistoryTools } from "./browser_history_rows";
import { Popover, PopoverAnchor, PopoverContent } from "../overlays/Popover";

export interface BrowserAddressEntry {
  title: string;
  url: string;
  tab?: string;
}

export interface BrowserAddressHandle {
  focus(history?: boolean): void;
}

interface Props {
  ref?: Ref<BrowserAddressHandle>;
  pathOnly?: boolean;
  historyTools?: BrowserHistoryTools;
  url: string;
  display: string;
  autoFocus?: boolean;
  disabled: boolean;
  entries: BrowserAddressEntry[];
  onSubmit(value: string, newTab: boolean): void | boolean;
  onSwitch(tab: string): void;
  onRemove(url: string): void;
  onClear(): void;
}

/** Search only the rows supplied by this browser view. Nothing is persisted here. */
export function BrowserAddressField(props: Props) {
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [panel, setPanel] = useState<"history" | "suggestions" | null>(null);
  const [showManager, setShowManager] = useState(false);
  const [cursor, setCursor] = useState<string>();
  const [switchTarget, setSwitchTarget] = useState<string>();
  const query = draft?.trim().toLowerCase() ?? "";
  const history = panel === "history";
  const seen = new Set<string>();
  const items =
    panel && !props.disabled && query.length <= 2048
      ? props.entries
          .filter((entry) => {
            if ((history && entry.tab) || seen.has(entry.url)) return false;
            if (
              query &&
              !`${entry.title} ${entry.url}`.toLowerCase().includes(query)
            )
              return false;
            seen.add(entry.url);
            return true;
          })
          .slice(0, history ? 100 : 8)
      : [];
  const open = !props.disabled && (history || items.length > 0);
  const index = items.findIndex((entry) => entry.url === cursor);
  const selected = items[index];
  const switchFocused = Boolean(selected?.tab && selected.tab === switchTarget);
  const stopPreview = () => {
    setSwitchTarget(undefined);
    setCursor(undefined);
  };
  const dismiss = () => {
    stopPreview();
    setPanel(null);
  };
  const leave = () => {
    dismiss();
    setDraft(null);
    input.current?.blur();
  };
  const choose = (
    entry?: BrowserAddressEntry,
    newTab = false,
    switchTab = false,
  ) => {
    if (props.disabled) return;
    if (history && !entry) return;
    if (entry?.tab && switchTab && !newTab) props.onSwitch(entry.tab);
    else if (props.onSubmit(entry?.url ?? draft ?? props.url, newTab) === false)
      return;
    leave();
  };
  const remove = (entry: BrowserAddressEntry) => {
    stopPreview();
    props.onRemove(entry.url);
  };

  useImperativeHandle(props.ref, () => ({
    focus(showHistory = false) {
      if (props.disabled) return;
      if (showHistory && props.historyTools && !props.pathOnly) {
        leave();
        setShowManager(true);
        return;
      }
      setShowManager(false);
      input.current?.focus();
      stopPreview();
      setDraft(showHistory ? "" : props.url);
      setPanel(showHistory ? "history" : null);
      if (!showHistory) requestAnimationFrame(() => input.current?.select());
    },
  }));
  useLayoutEffect(() => {
    if (index >= 0)
      document
        .getElementById(`${listId}-${index}`)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [index, listId]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const key = event.key;
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (selected) stopPreview();
      else if (open) {
        if (history) setDraft(props.url);
        dismiss();
      } else if (draft !== props.url) {
        setDraft(props.url);
        requestAnimationFrame(() => input.current?.select());
      } else leave();
    } else if (
      key === "Tab" &&
      selected?.tab &&
      event.shiftKey === switchFocused &&
      !event.altKey &&
      !event.metaKey &&
      !event.ctrlKey
    ) {
      // Orca keeps DOM focus in the field while Tab selects the switch action.
      event.preventDefault();
      setSwitchTarget(switchFocused ? undefined : selected.tab);
    } else if (key === "Enter") {
      event.preventDefault();
      choose(
        selected ?? (history ? items[0] : undefined),
        event.altKey,
        switchFocused,
      );
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      if (!open || !items.length) return;
      event.preventDefault();
      setSwitchTarget(undefined);
      const next =
        key === "ArrowDown"
          ? (index + 1) % items.length
          : index < 0
            ? items.length - 1
            : index - 1;
      setCursor(items[next]?.url);
    } else if (
      selected &&
      !selected.tab &&
      key === "Delete" &&
      event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      remove(selected);
    }
  }

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (!next) dismiss();
        }}
      >
        <PopoverAnchor asChild>
          <Input
            ref={input}
            autoFocus={props.autoFocus}
            disabled={props.disabled}
            value={selected?.url ?? draft ?? props.display}
            placeholder={
              props.pathOnly
                ? history
                  ? "Search recent paths"
                  : "Go to path"
                : history
                  ? "Search browser history"
                  : "Search or enter URL"
            }
            role="combobox"
            aria-label={
              props.pathOnly ? "Open path on this port" : "Page address"
            }
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={selected ? `${listId}-${index}` : undefined}
            aria-autocomplete="list"
            variant={props.pathOnly ? "compact" : "address"}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="min-w-0 flex-1 px-2.5"
            onFocus={(event) => {
              setDraft(props.url);
              const field = event.currentTarget;
              requestAnimationFrame(() => {
                if (
                  document.activeElement === field &&
                  field.value === props.url
                )
                  field.select();
              });
            }}
            onBlur={() => {
              dismiss();
              setDraft(null);
            }}
            onChange={(event) => {
              stopPreview();
              setDraft(event.target.value);
              if (!history) setPanel("suggestions");
            }}
            onKeyDown={onKeyDown}
          />
        </PopoverAnchor>
        <PopoverContent
          size="lg"
          kind="list"
          aria-label={
            props.pathOnly
              ? history
                ? "Local preview history"
                : "Path suggestions"
              : history
                ? "Browser history"
                : "Address suggestions"
          }
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (event.target === input.current) event.preventDefault();
          }}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
        >
          {history && (
            <div className="flex items-center justify-between gap-1 px-2">
              <Text size="meta" tone="muted">
                {props.pathOnly
                  ? "Paths entered on this port"
                  : "Recent in this view"}
              </Text>
              <Button
                variant="quiet"
                onClick={props.onClear}
                disabled={!props.entries.some((item) => !item.tab)}
              >
                Clear list
              </Button>
            </div>
          )}
          <div
            id={listId}
            role="listbox"
            aria-label={props.pathOnly ? "Paths" : "Pages"}
            className="max-h-72 min-w-0 overflow-y-auto"
          >
            {items.length === 0 && (
              <Text size="meta" tone="muted" className="p-2">
                {props.pathOnly ? "No recent paths" : "No recent pages"}
              </Text>
            )}
            {items.map((entry, i) => (
              <div key={entry.url} className="flex min-w-0 items-center gap-1">
                <NavRow
                  id={`${listId}-${i}`}
                  role="option"
                  tabIndex={-1}
                  tone="page"
                  selected={index === i}
                  aria-selected={index === i}
                  tall={Boolean(entry.title)}
                  className="min-w-0 flex-1"
                  onClick={() => choose(entry)}
                >
                  {entry.tab ? <PanelsTopLeft /> : <History />}
                  <span className="flex min-w-0 flex-1 flex-col text-left">
                    {entry.title && (
                      <Text size="control" className="truncate">
                        {entry.title}
                      </Text>
                    )}
                    <Text size="meta" tone="muted" className="truncate">
                      {entry.url}
                    </Text>
                  </span>
                </NavRow>
                {entry.tab ? (
                  <Button
                    variant={switchFocused && i === index ? "primary" : "quiet"}
                    tabIndex={-1}
                    aria-pressed={switchFocused && i === index}
                    onClick={() => choose(entry, false, true)}
                  >
                    Switch to tab
                  </Button>
                ) : (
                  <IconButton
                    label={`Remove ${entry.url} from history`}
                    onClick={() => remove(entry)}
                  >
                    <X />
                  </IconButton>
                )}
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      {showManager && !props.disabled && props.historyTools && (
        <BrowserHistoryDialog
          key={String(props.historyTools.enabled)}
          tools={props.historyTools}
          onSubmit={props.onSubmit}
          onClose={() => setShowManager(false)}
        />
      )}
    </>
  );
}
