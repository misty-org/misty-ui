// Adapted from Orca task-page/PaginationBar, automations/listing/AutomationsListPanel
// and AutomationListToolbar. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ListFilter,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import {
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { NavRow, NavRowLabel } from "../NavRow";
import { WorkbenchPagination } from "./WorkbenchPagination";
import { createSidebarTextComparator } from "./text_order";
import {
  clampAutomationListSearchQueryInput,
  nextAutomationListSort,
  resolveAutomationListSearchQuery,
  shouldHandleAutomationListSearchArrowKey,
  shouldHandleAutomationListSearchEnterKey,
  type AutomationListSort,
  type AutomationListSortField,
} from "./list_controls";

export interface WorkbenchItem {
  id: string;
  name: string;
  icon?: ReactNode;
  subtitle?: string;
  keywords?: string;
  status: string;
  facets?: Record<string, string>;
  timestamp?: number;
  dateLabel?: string;
  onOpen?(): void;
  /** Separate from opening the task. Launching a workspace always takes an explicit click. */
  workspace?: { attached: boolean; onClick(): void };
  details?: () => ReactNode;
}

export interface WorkbenchItemsProps {
  label: string;
  dateHeading: string;
  rows: readonly WorkbenchItem[];
  empty: string;
}

/** Searchable list with independent filters and sortable date and name columns.
 * Rows either open a destination or expand to show the supplied detail controls.
 */
export function WorkbenchItems({
  label,
  dateHeading,
  rows,
  empty,
}: WorkbenchItemsProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<AutomationListSort | null>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState("");
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const search = resolveAutomationListSearchQuery(query);
  const facets = (row: WorkbenchItem): Record<string, string> => ({
    Status: row.status,
    ...row.facets,
  });
  const names = [
    ...new Set([
      ...rows.flatMap((row) => Object.keys(facets(row))),
      ...Object.keys(filters),
    ]),
  ];
  const filtered = rows.filter((row) => {
    if (search.status === "too_large") return false;
    if (
      Object.entries(filters).some(
        ([key, value]) => value && facets(row)[key] !== value,
      )
    )
      return false;
    if (search.status !== "active") return true;
    const text = [
      row.name,
      row.subtitle,
      row.keywords,
      ...Object.values(facets(row)),
    ]
      .join(" ")
      .toLowerCase();
    return search.query.split(/\s+/).every((word) => text.includes(word));
  });
  if (sort) {
    const compare = createSidebarTextComparator();
    const sign = sort.direction === "asc" ? 1 : -1;
    filtered.sort((a, b) => {
      if (sort.field === "name") return sign * compare(a.name, b.name);
      if (a.timestamp === undefined || b.timestamp === undefined)
        return (
          Number(a.timestamp === undefined) - Number(b.timestamp === undefined)
        );
      return sign * (a.timestamp - b.timestamp) || compare(a.name, b.name);
    });
  }
  const pageSize = 25;
  const pages = Math.ceil(filtered.length / pageSize);
  const page = Math.min(index, Math.max(0, pages - 1));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const active = Object.values(filters).filter(Boolean).length;
  const reset = () => {
    setIndex(0);
    setFilters({});
    setQuery("");
  };
  const heading = (field: AutomationListSortField, title: string) => (
    <Button
      size="sm"
      variant="quiet"
      aria-label={"Sort by " + title}
      icon={
        sort?.field === field
          ? sort.direction === "asc"
            ? ArrowUp
            : ArrowDown
          : undefined
      }
      onClick={() => {
        setIndex(0);
        setSort(nextAutomationListSort(sort, field));
      }}
    >
      {title}
    </Button>
  );
  return (
    <section
      aria-label={label}
      className="@container flex min-w-0 flex-col gap-2"
    >
      <div className="flex min-w-0 items-center gap-1">
        <SearchField
          aria-label={"Search " + label}
          placeholder={"Search " + label}
          value={query}
          className="min-w-0 flex-1"
          onChange={(event) => {
            setIndex(0);
            setQuery(clampAutomationListSearchQueryInput(event.target.value));
          }}
          onKeyDown={(event) => {
            const buttons =
              list.current?.querySelectorAll<HTMLButtonElement>("[data-entry]");
            if (!buttons?.length) return;
            if (shouldHandleAutomationListSearchArrowKey(event)) {
              event.preventDefault();
              buttons[
                event.key === "ArrowDown" ? 0 : buttons.length - 1
              ]?.focus();
            } else if (shouldHandleAutomationListSearchEnterKey(event)) {
              event.preventDefault();
              buttons[0]?.click();
            }
          }}
        />
        <DropdownMenu>
          <MenuTrigger
            icon={ListFilter}
            label={active ? "Filters (" + active + ")" : "Filters"}
          />
          <DropdownMenuContent aria-label={"Filter " + label}>
            {names.map((name, i) => (
              <div key={name}>
                {i > 0 && <MenuSeparator />}
                <Text size="meta" tone="muted" className="px-2">
                  {name}
                </Text>
                <MenuRadioGroup
                  value={filters[name] ?? ""}
                  onValueChange={(value) => {
                    setIndex(0);
                    setFilters({ ...filters, [name]: value });
                  }}
                >
                  <MenuRadioItem label="All" value="" />
                  {[
                    ...new Set(
                      rows.map((row) => facets(row)[name]).filter(Boolean),
                    ),
                  ].map((value) => (
                    <MenuRadioItem key={value} value={value} label={value} />
                  ))}
                </MenuRadioGroup>
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {(active > 0 || query) && (
          <IconButton label="Clear filters" onClick={reset}>
            <X />
          </IconButton>
        )}
      </div>
      <div className="flex min-w-0 items-center justify-between">
        <div className="flex items-center gap-1">
          {heading("name", "Name")}
          <Text size="meta" tone="muted">
            {filtered.length}
          </Text>
        </div>
        {heading("lastRun", dateHeading)}
      </div>
      <div ref={list} className="flex min-w-0 flex-col">
        {!visible.length && (
          <Text wrap size="meta" tone="muted" className="p-2">
            {search.status === "too_large"
              ? "Search text exceeds 2 KB."
              : rows.length
                ? "No matching items"
                : empty}
          </Text>
        )}
        {visible.map((row, i) => {
          const open = !!row.details && expanded === row.id;
          return (
            <div key={row.id} className="flex min-w-0 flex-col">
              <div className="flex min-w-0 items-center gap-2">
                <NavRow
                  className="min-w-0 flex-1"
                  tall
                  data-entry=""
                  tone="page"
                  selected={open}
                  aria-expanded={row.details ? open : undefined}
                  aria-label={row.name + ", " + row.status}
                  onClick={() => {
                    if (row.details) setExpanded(open ? "" : row.id);
                    else row.onOpen?.();
                  }}
                  onKeyDown={(event) => {
                    if (!shouldHandleAutomationListSearchArrowKey(event))
                      return;
                    event.preventDefault();
                    const next = i + (event.key === "ArrowDown" ? 1 : -1);
                    list.current
                      ?.querySelectorAll<HTMLButtonElement>("[data-entry]")
                      [next]?.focus();
                  }}
                >
                  {row.icon}
                  <span className="flex min-w-0 flex-1 flex-col items-start">
                    <NavRowLabel className="max-w-full">{row.name}</NavRowLabel>
                    {row.subtitle && (
                      <Text size="meta" tone="muted" className="max-w-full">
                        {row.subtitle}
                      </Text>
                    )}
                  </span>
                  <span className="flex max-w-[44%] flex-col items-end">
                    <Text size="meta" className="max-w-full">
                      {row.status}
                    </Text>
                    {row.dateLabel && (
                      <Text size="caption" tone="muted" className="max-w-full">
                        {row.dateLabel}
                      </Text>
                    )}
                  </span>
                </NavRow>
                {row.workspace && (
                  <Button
                    variant={row.workspace.attached ? "secondary" : "quiet"}
                    aria-label={
                      (row.workspace.attached
                        ? "Resume workspace for "
                        : "Start workspace from ") + row.name
                    }
                    iconEnd={ArrowRight}
                    onClick={row.workspace.onClick}
                  >
                    {row.workspace.attached ? "Resume" : "Start"}
                  </Button>
                )}
              </div>
              {open && row.details?.()}
            </div>
          );
        })}
      </div>
      <WorkbenchPagination label={label} page={page} pages={pages} setIndex={setIndex} />
    </section>
  );
}
