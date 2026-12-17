// Adapted from Orca's sidebar/project-admission/dialog/AddRepoStartSteps.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useId, useRef, useState, type KeyboardEvent } from "react";
import {
  FolderOpen,
  FolderPlus,
  GitBranch,
  Link2,
  type LucideIcon,
} from "lucide-react";
import { Pressable } from "../../controls/Pressable";
import { SearchField } from "../../controls/SearchField";
import { Kbd } from "../../display/Kbd";
import { Text } from "../../display/Text";

export type ProjectSource = "blank" | "local" | "url" | "github";
interface ProjectSourceAction {
  id: ProjectSource;
  title: string;
  description: string;
  icon: LucideIcon;
}
const actions: readonly ProjectSourceAction[] = [
  {
    id: "blank",
    title: "New project",
    description: "Start with a name and no repository.",
    icon: FolderPlus,
  },
  {
    id: "local",
    title: "Local folder",
    description:
      "Share the Git remote with your Space. Files stay on this device.",
    icon: FolderOpen,
  },
  {
    id: "url",
    title: "Git URL",
    description: "Paste an HTTPS or SSH remote URL.",
    icon: Link2,
  },
  {
    id: "github",
    title: "GitHub repository",
    description: "Enter a GitHub repository as owner/repo.",
    icon: GitBranch,
  },
];

export interface ProjectSourcePickerProps {
  linking?: boolean;
  allowLocal?: boolean;
  initialQuery?: string;
  onSelect(source: ProjectSource, query: string): void;
}

/** Choose a source with type-to-filter, arrow navigation, and an Enter hint on the active row. */
export function ProjectSourcePicker({
  linking = false,
  allowLocal = false,
  initialQuery = "",
  onSelect,
}: ProjectSourcePickerProps) {
  const listId = useId();
  const actionsRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [selectedKind, setSelectedKind] = useState<ProjectSource>();
  const text = query.trim().toLowerCase();
  const sources = actions.filter(
    (item) =>
      (!linking || item.id !== "blank") &&
      (allowLocal || item.id !== "local") &&
      (!text ||
        item.title.toLowerCase().includes(text) ||
        item.description.toLowerCase().includes(text)),
  );
  const selected =
    sources.find((item) => item.id === selectedKind) ?? sources[0];
  const handleArrowNavigation = (event: KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing || !selected) return;
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      onSelect(selected.id, query);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = Array.from(
      actionsRef.current?.querySelectorAll<HTMLButtonElement>(
        "button[data-add-repo-action]",
      ) ?? [],
    );
    if (!buttons.length) return;
    const typing = event.target instanceof HTMLInputElement;
    const currentIndex = typing
      ? sources.indexOf(selected)
      : buttons.indexOf(document.activeElement as HTMLButtonElement);
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (currentIndex + delta + buttons.length) % buttons.length;
    event.preventDefault();
    if (typing) {
      setSelectedKind(sources[nextIndex]?.id);
      buttons[nextIndex]?.scrollIntoView?.({ block: "nearest" });
    } else buttons[nextIndex]?.focus();
  };
  function action({ id, icon: Icon, title, description }: ProjectSourceAction) {
    const active = id === selected?.id;
    return (
      <Pressable
        role="option"
        aria-selected={active}
        id={listId + "-" + id}
        key={id}
        data-add-repo-action
        tabIndex={active ? 0 : -1}
        wash="control"
        selected={active}
        onFocus={() => setSelectedKind(id)}
        onMouseMove={() => setSelectedKind(id)}
        onClick={() => onSelect(id, query)}
        className="flex min-h-12 w-full min-w-0 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) px-(--ui-control-inset) py-1.5 text-left"
      >
        <span className="grid size-7 shrink-0 place-items-center">
          <Icon aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <Text
            as="span"
            bare
            size="control"
            tone="bright"
            weight="medium"
            className="block"
          >
            {title}
          </Text>
          <Text
            as="span"
            wrap
            size="meta"
            tone="muted"
            className="mt-0.5 block"
          >
            {description}
          </Text>
        </span>
        {active ? <Kbd aria-hidden="true">⏎</Kbd> : null}
      </Pressable>
    );
  }
  const label = linking ? "Repository sources" : "Project sources";
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      onKeyDown={handleArrowNavigation}
    >
      <SearchField
        autoFocus
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={true}
        aria-controls={listId}
        aria-activedescendant={
          selected ? listId + "-" + selected.id : undefined
        }
        aria-label={"Search " + label.toLowerCase()}
        placeholder={"Search " + label.toLowerCase() + "…"}
        value={query}
        containerClassName="w-full"
        onChange={(event) => {
          setQuery(event.target.value);
          setSelectedKind(undefined);
        }}
      />
      <div
        ref={actionsRef}
        role="listbox"
        aria-label={label}
        id={listId}
        className="grid min-w-0 gap-3"
      >
        {sources[0] ? (
          <div className="rounded-md border border-charcoal-border">
            {action(sources[0])}
          </div>
        ) : (
          <Text tone="muted" role="status">
            No matching sources
          </Text>
        )}
        {sources.length > 1 ? (
          <div
            role="group"
            aria-label="Other ways to add"
            className="grid min-w-0 gap-1.5"
          >
            <Text size="meta" tone="muted" weight="medium">
              Other ways to add
            </Text>
            <div className="divide-y divide-charcoal-border overflow-hidden rounded-md border border-charcoal-border">
              {sources.slice(1).map(action)}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
