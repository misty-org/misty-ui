import { useId, useRef, useState, type KeyboardEvent } from "react";
import {
  FolderOpen,
  FolderPlus,
  GitBranch,
  Link2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { SearchField } from "../../controls/SearchField";
import { Kbd } from "../../display/Kbd";
import { rowShapeTwoLine } from "../../display/row_shape";
import { Text } from "../../display/Text";

export type ProjectSource = "blank" | "local" | "url" | "github";
interface ProjectSourceAction {
  id: ProjectSource;
  title: string;
  description: string;
  icon: LucideIcon;
}
/** What the source is for: a project to open here, a new team, or a team's repository. */
export type ProjectSourcePurpose = "project" | "team" | "link";
const linked = {
  local: "Link the repository this folder comes from. Files stay on this device.",
  url: "Link a repository by its HTTPS or SSH address, without cloning it.",
  github: "Link a repository as owner/repo, without cloning it.",
};
const words: Record<
  ProjectSourcePurpose,
  { list: string; others: string } & Record<ProjectSource, string>
> = {
  project: {
    list: "Project sources",
    others: "Other ways to add",
    blank: "Start an empty folder with Git set up.",
    local: "Open a folder that is already on this computer.",
    url: "Clone from an HTTPS or SSH address.",
    github: "Clone a GitHub repository as owner/repo.",
  },
  team: {
    list: "Team sources",
    others: "Or link a repository",
    blank: "Start with a name and no repository.",
    ...linked,
  },
  link: {
    list: "Repository sources",
    others: "Other ways to link",
    blank: "",
    ...linked,
  },
};
const sourceActions = (purpose: ProjectSourcePurpose): ProjectSourceAction[] => [
  {
    id: "blank",
    title: purpose === "project" ? "New project" : "New team",
    description: words[purpose].blank,
    icon: FolderPlus,
  },
  {
    id: "local",
    title: "Local folder",
    description: words[purpose].local,
    icon: FolderOpen,
  },
  {
    id: "url",
    title: "Git URL",
    description: words[purpose].url,
    icon: Link2,
  },
  {
    id: "github",
    title: "GitHub repository",
    description: words[purpose].github,
    icon: GitBranch,
  },
];

export interface ProjectSourcePickerProps {
  /** Defaults to `team`. */
  purpose?: ProjectSourcePurpose;
  allowLocal?: boolean;
  initialQuery?: string;
  onSelect(source: ProjectSource, query: string): void;
}

/** Choose a source with type-to-filter, arrow navigation, and an Enter hint on the active row. */
export function ProjectSourcePicker({
  purpose = "team",
  allowLocal = false,
  initialQuery = "",
  onSelect,
}: ProjectSourcePickerProps) {
  const listId = useId();
  const actionsRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [selectedKind, setSelectedKind] = useState<ProjectSource>();
  const text = query.trim().toLowerCase();
  const sources = sourceActions(purpose).filter(
    (item) =>
      (purpose !== "link" || item.id !== "blank") &&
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
        data-row-item=""
        className={cn(rowShapeTwoLine, "w-full text-left")}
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
  const { list: label, others } = words[purpose];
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
          <div className="overflow-hidden rounded-md bg-charcoal-card">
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
            aria-label={others}
            className="grid min-w-0 gap-1.5"
          >
            <Text size="meta" tone="muted" weight="medium">
              {others}
            </Text>
            <div className="divide-y divide-charcoal-border overflow-hidden rounded-md bg-charcoal-card">
              {sources.slice(1).map(action)}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
