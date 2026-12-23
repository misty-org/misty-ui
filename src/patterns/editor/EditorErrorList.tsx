import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, CircleAlert, Info } from "lucide-react";
import { cn } from "../../class_names";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { ListRow } from "../../display/ListRow";
import { Text } from "../../display/Text";
import { EmptyState } from "../../feedback/StateView";
import { SectionHeading } from "../../layout/SectionHeading";

export type EditorDiagnosticSeverity = "error" | "warning" | "info";

export type EditorDiagnosticFilter = "all" | EditorDiagnosticSeverity;

export interface EditorDiagnosticItem {
  id: string;
  /** Workspace-relative file path. */
  path: string;
  /** 1-based line number. */
  line: number;
  /** 1-based column number. */
  column: number;
  severity: EditorDiagnosticSeverity;
  message: string;
  /** Optional language server or linter name (e.g. "ts", "pyright", "rustc"). */
  source?: string;
  /** Optional diagnostic code (e.g. "TS2322"). */
  code?: string;
}

export interface EditorErrorListProps {
  items: readonly EditorDiagnosticItem[];
  /** Controlled severity filter; omit to manage filter state internally. */
  filter?: EditorDiagnosticFilter;
  onFilterChange?(filter: EditorDiagnosticFilter): void;
  /** Jump to the diagnostic's file, line, and column. */
  onSelect(item: EditorDiagnosticItem): void;
  /** Optional status/header controls rendered at the right end of the filter bar. */
  headerEnd?: React.ReactNode;
  /** Optional empty state line when there are no diagnostics. */
  emptyLine?: string;
  className?: string;
}

function severityIcon(severity: EditorDiagnosticSeverity) {
  if (severity === "error") {
    return <CircleAlert className="size-(--ui-icon-detail) text-state-failed" aria-hidden="true" />;
  }
  if (severity === "warning") {
    return (
      <AlertTriangle className="size-(--ui-icon-detail) text-state-waiting" aria-hidden="true" />
    );
  }
  return <Info className="size-(--ui-icon-detail) text-[var(--tone-working)]" aria-hidden="true" />;
}

/**
 * Scrollable problems list for Editor language server diagnostics, grouped by file with severity
 * filtering and one-click jump to line and column.
 */
export function EditorErrorList({
  items,
  filter: controlledFilter,
  onFilterChange,
  onSelect,
  headerEnd,
  emptyLine = "Language server diagnostics appear here as you edit.",
  className,
}: EditorErrorListProps) {
  const [localFilter, setLocalFilter] = useState<EditorDiagnosticFilter>("all");
  const filter = controlledFilter ?? localFilter;
  const setFilter = (next: EditorDiagnosticFilter) => {
    setLocalFilter(next);
    onFilterChange?.(next);
  };

  const counts = useMemo(() => {
    let error = 0;
    let warning = 0;
    let info = 0;
    for (const item of items) {
      if (item.severity === "error") error += 1;
      else if (item.severity === "warning") warning += 1;
      else info += 1;
    }
    return { all: items.length, error, warning, info };
  }, [items]);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.severity === filter)),
    [filter, items],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, EditorDiagnosticItem[]>();
    for (const item of filtered) {
      const list = map.get(item.path) ?? [];
      list.push(item);
      map.set(item.path, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div
      data-slot="editor-error-list"
      className={cn("flex h-full min-h-0 flex-1 flex-col overflow-hidden", className)}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-2.5 py-1.5">
        <ChoiceGroup<EditorDiagnosticFilter>
          label="Filter problems"
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `All (${counts.all})` },
            { value: "error", label: `Errors (${counts.error})` },
            { value: "warning", label: `Warnings (${counts.warning})` },
          ]}
        />
        {headerEnd ? <div className="flex shrink-0 items-center gap-1">{headerEnd}</div> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-1.5">
        {grouped.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title={filter === "all" ? "No problems" : `No ${filter}s`}
            line={emptyLine}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {grouped.map(([filePath, list]) => (
              <div key={filePath} className="flex flex-col gap-0.5">
                <SectionHeading title={filePath} count={list.length} />
                {list.map((item) => {
                  const sourceMeta = [item.source, item.code].filter(Boolean).join(" ");
                  const location = `Line ${item.line}, Col ${item.column}`;
                  return (
                    <ListRow
                      key={item.id}
                      leading={severityIcon(item.severity)}
                      label={item.message}
                      description={sourceMeta ? `${location} (${sourceMeta})` : location}
                      trailing={
                        <Text size="caption" tone="muted">
                          {item.line}:{item.column}
                        </Text>
                      }
                      onOpen={() => onSelect(item)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
