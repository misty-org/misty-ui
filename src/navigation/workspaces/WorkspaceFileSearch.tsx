// Adapted from Orca right-sidebar/file-explorer/combined-search/{CombinedSearchStrip,
// CombinedSearchResults,CombinedSearchRowView} and content-search/SearchQueryRow.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CaseSensitive,
  File,
  ListFilter,
  Regex,
  Search,
  WholeWord,
  X,
} from "lucide-react";
import type { WorkspaceSearchSeed } from "./workspace_search_seed";
import { SearchField } from "../../controls/SearchField";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { Button } from "../../controls/Button";
import { FieldError } from "../../controls/Field";
import {
  WorkspaceSearchResult,
  type WorkspaceResultActions,
  type SearchResultOption as Option,
} from "./WorkspaceSearchResult";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";

export interface WorkspaceSearchOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  regex: boolean;
  include: string;
  exclude: string;
}
type NameMatch = {
  relativePath: string;
  name: string;
  dir: string;
  ranges: readonly (readonly [number, number])[];
};
type LineMatch = {
  path: string;
  line: number;
  column: number;
  text: string;
  highlight?: [number, number];
};
type Matcher = (
  query: string,
  limit: number | null,
) => { matches: NameMatch[]; total: number };
export interface WorkspaceFileSearch {
  index(): Promise<Matcher>;
  markdown?(): Promise<(query: string) => string[]>;
  search(query: string, filters: WorkspaceSearchOptions): Promise<LineMatch[]>;
  onOpen(relative: string, line?: number, column?: number): void;
}
const initial: WorkspaceSearchOptions = {
  caseSensitive: false,
  wholeWord: false,
  regex: false,
  include: "",
  exclude: "",
};
const previewLimit = 5;
function Highlight({
  text,
  ranges,
}: {
  text: string;
  ranges: NameMatch["ranges"];
}) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <mark
        key={start}
        className="rounded-sm bg-state-waiting/25 text-cream-bright"
      >
        {text.slice(start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

export function WorkspaceFileSearchPane({
  source,
  seed,
  commands,
  consume,
  fileIcon,
  onClose,
}: {
  source: WorkspaceFileSearch;
  seed?: WorkspaceSearchSeed;
  commands?: WorkspaceResultActions;
  consume?(): void;
  fileIcon?(name: string): ReactNode;
  onClose(): void;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("");
  const [details, setDetails] = useState(false);
  const [filters, setFilters] = useState(initial);
  const [active, setActive] = useState<number | "text">(0);
  const [limit, setLimit] = useState(previewLimit);
  const [matcher, setMatcher] = useState<Matcher | null>();
  const [result, setResult] = useState<LineMatch[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const attempt = useRef(0);
  useEffect(() => {
    let current = true;
    void source.index().then(
      (match) => {
        if (current) setMatcher(() => match);
      },
      () => {
        if (current) setMatcher(null);
      },
    );
    return () => {
      current = false;
      attempt.current++;
    };
  }, [source]);
  const value = query.trim();
  const names = useMemo(
    () =>
      value && matcher && (!folder || folder !== filters.include)
        ? matcher(value, limit)
        : undefined,
    [matcher, limit, value, folder, filters.include],
  );
  const reset = () => {
    attempt.current++;
    setLimit(previewLimit);
    setActive(0);
    setResult(undefined);
    setError(undefined);
    setBusy(false);
  };
  const update = (patch: Partial<WorkspaceSearchOptions>) => {
    reset();
    setFilters({ ...filters, ...patch });
  };
  async function scan(term = value, options = filters, force = false) {
    if (!term || (busy && !force)) return;
    const call = ++attempt.current;
    setBusy(true);
    setError(undefined);
    try {
      const matches = await source.search(term, options);
      if (call !== attempt.current) return;
      setResult(matches);
      setActive(matches.length ? "text" : 0);
    } catch (cause) {
      if (call === attempt.current)
        setError(
          typeof cause === "string"
            ? cause
            : cause instanceof Error
              ? cause.message
              : "Couldn’t search this workspace.",
        );
    } finally {
      if (call === attempt.current) setBusy(false);
    }
  }
  // Like Orca's use-combined-search-seed, consume each intent exactly once.
  // A repeated search can have the same text. Reopening the pane never replays it.
  useEffect(() => {
    if (!seed) return;
    let alive = true;
    void Promise.resolve().then(() => {
      if (!alive) return;
      const term = "query" in seed ? seed.query : value;
      const next =
        "include" in seed
          ? { ...filters, include: seed.include }
          : { ...filters, regex: false };
      if ("include" in seed) {
        setFolder(seed.include);
        setDetails(true);
      }
      reset();
      setFilters(next);
      setQuery(term);
      if (term) void scan(term, next, true);
      consume?.();
      field.current?.focus();
      field.current?.select();
    });
    return () => {
      alive = false;
    };
  }, [seed]);
  const options: Option[] = (names?.matches ?? []).map((match, index) => ({
    label: "Open " + match.relativePath,
    target: { path: match.relativePath },
    section: index === 0 ? "Files, " + names?.total : undefined,
    action: () => source.onOpen(match.relativePath),
    content: (
      <>
        <span className="grid size-4 shrink-0 place-items-center">
          {fileIcon?.(match.name) ?? <File />}
        </span>
        <span className="min-w-0 flex-1">
          <Text as="span" className="block" full>
            <Highlight text={match.name} ranges={match.ranges} />
          </Text>
          {match.dir && (
            <Text as="span" className="block" size="caption" tone="muted" full>
              {match.dir}
            </Text>
          )}
        </span>
      </>
    ),
  }));
  const more = !!names && names.total > names.matches.length;
  if (more)
    options.push({
      label: "Show more matching files",
      content: (
        <Text size="meta" tone="muted">
          Show more files, {names.total - names.matches.length}
        </Text>
      ),
      action: () => setLimit((count) => count + 100),
    });
  if (value && !busy && !result)
    options.push({
      label: "Search text",
      content: (
        <>
          <span className="grid size-4 shrink-0 place-items-center">
            <Search aria-hidden className="size-(--ui-icon-compact)" />
          </span>
          <Text size="meta" weight="medium">
            Search text
          </Text>
        </>
      ),
      action: () => void scan(),
    });
  result?.forEach((match, index) => {
    const label = match.path + ":" + match.line;
    options.push({
      label: "Open " + label,
      target: { path: match.path, line: match.line },
      section:
        index === 0
          ? "Text, " + result.length + (result.length === 200 ? "+" : "")
          : undefined,
      action: () => source.onOpen(match.path, match.line, match.column),
      content: (
        <span className="min-w-0 flex-1">
          <Text as="span" full size="caption" tone="muted" className="block">
            {label}
          </Text>
          <Text as="span" full size="meta" className="block font-mono">
            <Highlight
              text={match.text}
              ranges={match.highlight ? [match.highlight] : []}
            />
          </Text>
        </span>
      ),
    });
  });
  // Filename matching and the scoped text scan can finish in either order.
  const current =
    active === "text" ? (names?.matches.length ?? 0) + (more ? 1 : 0) : active;
  const focused = Math.max(0, Math.min(options.length - 1, current));
  useEffect(() => {
    document
      .getElementById(id + "-" + focused)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [id, focused]);
  const filtered = !!(filters.include || filters.exclude);
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      data-ignore-file-explorer-keys="true"
      onKeyDown={(event) => {
        if (
          !event.currentTarget.contains(event.target as Node) ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.key !== "Escape"
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <div
        className="shrink-0 space-y-1 px-2 pt-0.5 pb-1.5"
        data-combined-search-field=""
      >
        <SearchField
          ref={field}
          autoFocus
          value={query}
          maxLength={2048}
          placeholder="Search files"
          aria-label="Search workspace files"
          role="combobox"
          aria-expanded={!!options.length}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={
            options.length ? id + "-" + focused : undefined
          }
          onChange={(event) => {
            reset();
            setQuery(event.target.value);
          }}
          onClear={() => {
            reset();
            setQuery("");
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Escape" && !value) {
              event.preventDefault();
              onClose();
              return;
            }
            if (!options.length) return;
            if (
              options[focused]?.target &&
              (commands?.onCopyPath || commands?.onReveal) &&
              (event.key === "ContextMenu" ||
                (event.key === "F10" && event.shiftKey))
            ) {
              event.preventDefault();
              event.stopPropagation();
              document.getElementById(id + "-" + focused)?.dispatchEvent(
                new MouseEvent("contextmenu", {
                  bubbles: true,
                  cancelable: true,
                }),
              );
              return;
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setActive(
                (focused +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  options.length) %
                  options.length,
              );
            } else if (event.key === "Enter") {
              event.preventDefault();
              if (event.metaKey || event.ctrlKey) void scan();
              else options[focused]?.action();
            }
          }}
        />
        <div className="flex flex-wrap items-center gap-0.5">
          <IconButton
            size="sm"
            label="Match case"
            aria-pressed={filters.caseSensitive}
            onClick={() => update({ caseSensitive: !filters.caseSensitive })}
          >
            <CaseSensitive />
          </IconButton>
          <IconButton
            size="sm"
            label="Match whole word"
            aria-pressed={filters.wholeWord}
            onClick={() => update({ wholeWord: !filters.wholeWord })}
          >
            <WholeWord />
          </IconButton>
          <IconButton
            size="sm"
            label="Regular expression"
            aria-pressed={filters.regex}
            onClick={() => update({ regex: !filters.regex })}
          >
            <Regex />
          </IconButton>
          <IconButton
            size="sm"
            label="Text search filters"
            aria-expanded={details}
            aria-pressed={filtered}
            onClick={() => setDetails(!details)}
          >
            <ListFilter />
          </IconButton>
          <IconButton
            size="sm"
            className="ml-auto"
            label="Close file search"
            onClick={onClose}
          >
            <X />
          </IconButton>
        </div>
        {details && (
          <>
            <Input
              aria-label="Files to include"
              placeholder="Include *.ts, *.md"
              maxLength={512}
              value={filters.include}
              onChange={(e) => update({ include: e.target.value })}
            />
            <Input
              aria-label="Files to exclude"
              placeholder="Exclude build/**"
              maxLength={512}
              value={filters.exclude}
              onChange={(e) => update({ exclude: e.target.value })}
            />
            <Button
              variant="quiet"
              size="sm"
              disabled={!filtered}
              onClick={() => update({ include: "", exclude: "" })}
            >
              Clear filters
            </Button>
          </>
        )}
        <FieldError message={error} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
        {matcher === null && (
          <FieldError message="Couldn’t list files. Refresh to retry." />
        )}
        {matcher === undefined && (
          <PaneLoading inline label="Read workspace paths" />
        )}
        {matcher && !value && (
          <Text size="meta" tone="muted" wrap>
            Type a file name, or choose Search text to look inside files.
          </Text>
        )}
        <div role="listbox" id={id} aria-label="Workspace search results">
          {options.map((option, index) => (
            <WorkspaceSearchResult
              key={option.label}
              option={option}
              id={id + "-" + index}
              selected={focused === index}
              onActive={() => setActive(index)}
              commands={commands}
            />
          ))}
        </div>
        {busy && <PaneLoading inline label="Search text" />}
        {result?.length === 0 && (
          <Text size="meta" tone="muted" wrap>
            No matching text
          </Text>
        )}
      </div>
    </div>
  );
}
