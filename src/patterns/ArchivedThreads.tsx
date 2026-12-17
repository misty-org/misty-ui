// Adapted from T3 Code's ArchivedThreadsPanel.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc. Only reversible actions belong in this list.
import { useMemo, useRef, useState } from "react";
import { ArchiveRestore, RefreshCw } from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { SearchField } from "../controls/SearchField";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import { EmptyState, ErrorState } from "../feedback/StateView";
import { SettingsRow, SettingsSection } from "./SettingsRow";

type ArchivedEntry = {
  key: string;
  title: string;
  group: string;
  agent?: string;
  archivedAt: string;
  pending: boolean;
  restore(): void;
};

const chunkSize = 50;

/** Search all authorized archived threads. Only mount the first chunk until
 * the reader asks for older rows. A search always includes every chunk. */
export function ArchivedThreads({
  scopeLabel,
  entries,
  loading,
  error,
  onRefresh,
}: {
  scopeLabel: string;
  entries: readonly ArchivedEntry[];
  loading: boolean;
  error?: string;
  onRefresh(): void;
}) {
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(chunkSize);
  const { groups, count } = useMemo(() => {
    const match = query.trim().toLocaleLowerCase();
    const sorted = entries
      .filter(
        (row) =>
          !match ||
          [row.title, row.group, row.agent].some((value) =>
            value?.toLocaleLowerCase().includes(match),
          ),
      )
      .sort(
        (a, b) =>
          Date.parse(b.archivedAt) - Date.parse(a.archivedAt) ||
          b.key.localeCompare(a.key),
      );
    const groups = new Map<string, ArchivedEntry[]>();
    for (const row of sorted.slice(0, limit)) {
      const rows = groups.get(row.group) ?? [];
      rows.push(row);
      groups.set(row.group, rows);
    }
    return { groups, count: sorted.length };
  }, [entries, query, limit]);

  function changeQuery(value: string) {
    setQuery(value);
    setLimit(chunkSize);
  }
  function clear() {
    changeQuery("");
    search.current?.focus();
  }
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Text tone="muted" size="meta" wrap>
        {scopeLabel}
      </Text>
      <div className="flex min-w-0 items-center gap-2">
        <SearchField
          ref={search}
          type="text"
          role="searchbox"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          containerClassName="min-w-0 flex-1"
          aria-label="Search archived threads"
          placeholder="Search archived threads"
          value={query}
          onChange={(event) => changeQuery(event.currentTarget.value)}
          onClear={clear}
          onKeyDown={(event) => {
            if (
              event.key !== "Escape" ||
              event.defaultPrevented ||
              event.altKey ||
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey
            )
              return;
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
              event.stopPropagation();
              return;
            }
            if (!query && !event.repeat) return;
            event.preventDefault();
            event.stopPropagation();
            clear();
          }}
        />
        <IconButton
          label="Refresh archived threads"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshCw />
        </IconButton>
      </div>
      {error ? (
        <ErrorState
          inline
          title="Couldn’t load archived threads"
          line={error}
          action={{ label: "Try again", onClick: onRefresh }}
        />
      ) : !entries.length && loading ? (
        <PaneLoading inline label="Loading archived threads" />
      ) : !entries.length ? (
        <EmptyState
          inline
          title="No archived threads"
          line="Open a thread’s actions in Agent threads and choose Archive thread. Settled threads stay in their own list."
        />
      ) : !groups.size ? (
        <div role="status">
          <EmptyState
            inline
            title="No matching archived threads"
            line="Try another thread name, group or agent."
            action={{ label: "Clear search", onClick: clear }}
          />
        </div>
      ) : (
        <>
          {[...groups.entries()].map(([title, rows]) => (
            <SettingsSection title={title} key={title}>
              {rows.map((row) => (
                <SettingsRow
                  key={row.key}
                  label={row.title}
                  description={[
                    row.agent !== title ? row.agent : undefined,
                    "Archived " +
                      new Date(row.archivedAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      }),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                >
                  <Button
                    disabled={row.pending}
                    aria-label={"Restore " + row.title}
                    onClick={row.restore}
                  >
                    <ArchiveRestore />
                    {row.pending ? "Restoring" : "Restore"}
                  </Button>
                </SettingsRow>
              ))}
            </SettingsSection>
          ))}
          {count > limit && (
            <Button
              variant="quiet"
              onClick={() => setLimit((value) => value + chunkSize)}
            >
              Show more archived threads
            </Button>
          )}
        </>
      )}
    </div>
  );
}
