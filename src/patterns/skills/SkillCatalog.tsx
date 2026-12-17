// Adapted from Orca components/skills/{SkillsPage,catalog/SkillsList,catalog/SkillsFilterToolbar}
// and components/rail-page/{RailPageHeader,RailPageToolbar} at 298e0587. MIT © 2026 Lovecast Inc.
import { useRef, useState, type KeyboardEvent } from "react";
import {
  Bot,
  CheckCheck,
  ClipboardCopy,
  FolderOpen,
  ListFilter,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { Button } from "../../controls/Button";
import { SearchField } from "../../controls/SearchField";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { notify } from "../../feedback/Notices";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../overlays/DropdownMenu";
import {
  MenuItem,
  MenuSeparator,
  MenuRadioGroup,
  MenuRadioItem,
} from "../../overlays/MenuItem";
import { SkillRow, SkillDetailDialog, gutter } from "./SkillRow";
import {
  countSkillsBySource,
  filterSkills,
  isSkillsFilterQueryTooLarge,
  sourceLabels,
  skillAgentOptions,
  type DiscoveredSkill,
  type SkillsFilterState,
  type SkillSourceKind,
} from "./skills_filter";

const OPTION_SELECTOR = '[role="option"]';
const defaults: SkillsFilterState = {
  query: "",
  agent: "all",
  sourceKind: "all",
};
const sources = Object.keys(sourceLabels) as SkillSourceKind[];

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify({ message: "Copied to clipboard." });
  } catch {
    notify({ tone: "error", message: "Couldn't copy to the clipboard." });
  }
}

export function SkillCatalog({
  skills,
  busy,
  error,
  workspace,
  onChooseWorkspace,
  onClearWorkspace,
  onRefresh,
  onReveal,
  onReview,
  onNew,
}: {
  skills: readonly DiscoveredSkill[];
  busy: boolean;
  error?: string;
  workspace: string;
  onChooseWorkspace: () => void;
  onClearWorkspace: () => void;
  onRefresh: () => void;
  onReveal: (path: string) => void;
  onReview?: (skill: DiscoveredSkill) => Promise<string>;
  onNew?: () => void;
}) {
  const [filters, setFilters] = useState(defaults);
  const [focusedId, setFocusedId] = useState("");
  const [detailId, setDetailId] = useState("");
  const [selected, setSelected] = useState<Set<string>>();
  const anchorIdRef = useRef("");
  const listRef = useRef<HTMLDivElement>(null);
  const detail = skills.find((skill) => skill.id === detailId);
  const visible = filterSkills(skills, filters);
  const counts = countSkillsBySource(skills);
  const agents = skillAgentOptions(skills);
  const checked = skills.filter((skill) => selected?.has(skill.id));
  const filtered =
    filters.query.trim() ||
    filters.sourceKind !== "all" ||
    filters.agent !== "all";
  const focusTargetId = visible.some((skill) => skill.id === focusedId)
    ? focusedId
    : visible[0]?.id;
  const selectRange = (items: DiscoveredSkill[]) =>
    setSelected(
      (current) =>
        new Set([...(current ?? []), ...items.map((item) => item.id)]),
    );
  const handleSelection = (index: number, on: boolean, range: boolean) => {
    const skill = visible[index];
    const anchorIndex = visible.findIndex(
      (candidate) => candidate.id === anchorIdRef.current,
    );
    if (range && on && anchorIndex !== -1) {
      const [from, to] = [anchorIndex, index].sort((a, b) => a - b);
      selectRange(visible.slice(from, to + 1));
      return;
    }
    anchorIdRef.current = skill.id;
    const next = new Set(selected);
    if (on) next.add(skill.id);
    else next.delete(skill.id);
    setSelected(next);
  };
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const options = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>(OPTION_SELECTOR) ?? [],
    );
    const index = options.indexOf(event.currentTarget);
    if (event.key === "ArrowDown") options[index + 1]?.focus();
    else if (event.key === "ArrowUp") options[index - 1]?.focus();
    else if (event.key === "Home") options[0]?.focus();
    else if (event.key === "End") options.at(-1)?.focus();
    else if (
      selected &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      event.key.toLowerCase() === "a"
    )
      selectRange(visible);
    else return;
    event.preventDefault();
  }
  return (
    <section
      aria-label="Skills"
      className="@container/skills flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col [--rail-page-gutter:1.5rem] @max-[40rem]/skills:[--rail-page-gutter:1rem]">
        <header
          data-rail-page-header=""
          className={cn(
            "flex min-h-[3.25rem] shrink-0 flex-wrap items-center gap-x-3 gap-y-1 py-1 border-b border-charcoal-border",
            gutter,
          )}
        >
          <div className="flex min-w-16 flex-1 items-center gap-2.5">
            <Text
              as="h1"
              size="control"
              weight="semibold"
              tone="bright"
              className="truncate tracking-tight"
            >
              {selected ? `${checked.length} selected` : "Skills"}
            </Text>
            <Text
              size="micro"
              tone="muted"
              className="min-w-0 truncate @max-[36rem]/skills:hidden"
            >
              {workspace || "This computer"}
            </Text>
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {selected ? (
              <>
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() => {
                    anchorIdRef.current = "";
                    setSelected(undefined);
                  }}
                >
                  Cancel
                </Button>
                <Button size="sm" onClick={() => selectRange(visible)}>
                  Select results
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!checked.length}
                  onClick={() =>
                    void copy(
                      checked
                        .map((row) => row.skillFilePath || row.name)
                        .join("\n"),
                    )
                  }
                >
                  <ClipboardCopy />
                  Copy list
                </Button>
              </>
            ) : (
              <>
                <IconButton
                  size="sm"
                  label="Refresh skills"
                  disabled={busy}
                  onClick={onRefresh}
                >
                  <RefreshCw className={busy ? "animate-spin" : ""} />
                </IconButton>
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() => setSelected(new Set())}
                  disabled={!skills.length}
                >
                  <CheckCheck />
                  Select
                </Button>
                {onNew && (
                  <Button size="sm" onClick={onNew}>
                    <Plus /> New skill
                  </Button>
                )}
                <Button size="sm" onClick={onChooseWorkspace}>
                  <FolderOpen />
                  {workspace ? "Change workspace" : "Choose workspace"}
                </Button>
                {workspace && (
                  <IconButton
                    label="Clear workspace"
                    size="sm"
                    onClick={onClearWorkspace}
                  >
                    <X />
                  </IconButton>
                )}
              </>
            )}
          </div>
        </header>
        <div
          data-rail-page-toolbar=""
          className={cn(
            "relative flex h-[2.625rem] shrink-0 items-stretch justify-between gap-3 border-b border-charcoal-border",
            gutter,
          )}
        >
          <nav
            data-rail-page-views=""
            aria-label="Skill sources"
            className="flex min-w-0 flex-1 items-stretch gap-4 overflow-x-auto"
          >
            {(["all", ...sources] as const).map((kind) => (
              <Pressable
                key={kind}
                aria-pressed={kind === filters.sourceKind}
                className="flex shrink-0 items-center gap-1.5 border-b-2 border-transparent text-caption font-medium text-cream-muted hover:text-cream-bright aria-pressed:border-cream-bright aria-pressed:text-cream-bright"
                onClick={() => setFilters({ ...filters, sourceKind: kind })}
              >
                {kind === "all" ? "All" : sourceLabels[kind]}
                <span className="text-micro font-normal tabular-nums text-cream-muted @max-[40rem]/skills:sr-only">
                  {kind === "all" ? skills.length : counts[kind]}
                </span>
              </Pressable>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton
                  label="Filter by agent"
                  size="sm"
                  count={filters.agent !== "all" ? 1 : undefined}
                >
                  <ListFilter />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <MenuRadioGroup
                  aria-label="Filter by agent"
                  value={filters.agent}
                  onValueChange={(agent) => setFilters({ ...filters, agent })}
                >
                  <MenuRadioItem icon={Bot} label="All agents" value="all" />
                  {agents.map((agent) => (
                    <MenuRadioItem
                      key={agent.id}
                      icon={Bot}
                      value={agent.id}
                      label={`${agent.label} · ${agent.count}`}
                    />
                  ))}
                </MenuRadioGroup>
                {filtered && (
                  <>
                    <MenuSeparator />
                    <MenuItem
                      label="Clear filters"
                      icon={RotateCcw}
                      onSelect={() => setFilters(defaults)}
                    />
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <SearchField
              findScope="page"
              aria-label="Search skills"
              placeholder="Search skills"
              value={filters.query}
              onChange={(event) =>
                setFilters({ ...filters, query: event.target.value })
              }
              containerClassName="w-44 @max-[40rem]/skills:w-28"
            />
          </div>
        </div>
        <div
          className={
            filters.query.trim() || filters.agent !== "all"
              ? cn(gutter, "py-1 text-right text-micro text-cream-muted")
              : "sr-only"
          }
          role="status"
        >
          {visible.length === 1 ? "1 result" : `${visible.length} results`}
        </div>
        {error && (
          <Text
            role="alert"
            tone="danger"
            size="meta"
            wrap
            className={cn(gutter, "py-2")}
          >
            {error}
          </Text>
        )}
        <div className="misty-scrollbar-stable min-h-0 flex-1 overflow-y-auto">
          <div className="py-2" data-skills-page-list="true">
            {visible.length ? (
              <div
                role="listbox"
                aria-label="Skills"
                aria-multiselectable={!!selected}
                aria-orientation="vertical"
                ref={listRef}
              >
                {visible.map((skill, index) => (
                  <SkillRow
                    key={skill.id}
                    skill={skill}
                    onCopy={copy}
                    onReveal={onReveal}
                    selecting={!!selected}
                    selected={!!selected?.has(skill.id)}
                    focusable={focusTargetId === skill.id}
                    onFocus={() => setFocusedId(skill.id)}
                    onKeyDown={navigate}
                    onOpen={() => setDetailId(skill.id)}
                    onSelect={(on, range) => handleSelection(index, on, range)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6">
                <Text size="meta" tone="muted">
                  {busy
                    ? "Scanning skills…"
                    : isSkillsFilterQueryTooLarge(filters.query)
                      ? "Search is limited to 2 KB."
                      : filtered
                        ? "No matching skills"
                        : "No local skills found"}
                </Text>
                {filtered && (
                  <Button variant="quiet" onClick={() => setFilters(defaults)}>
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
        {detail && (
          <SkillDetailDialog
            key={JSON.stringify([detail.id, detail.updatedAt])}
            skill={detail}
            onReview={
              onReview &&
              detail.skillFilePath &&
              detail.updatedAt != null &&
              (detail.sourceKind === "home" || detail.sourceKind === "repo")
                ? () => onReview(detail)
                : undefined
            }
            onCopy={copy}
            onReveal={onReveal}
            onClose={() => setDetailId("")}
          />
        )}
      </div>
    </section>
  );
}
