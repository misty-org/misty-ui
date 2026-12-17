// Orca github-project/ProjectViewWrapper and useProjectViewTable. MIT © 2026 Lovecast Inc.
import { useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../display/Table";
import { Text } from "../../display/Text";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { OptionSelect } from "../../controls/OptionSelect";
import { GithubProjectEdit } from "./GithubProjectEdit";

export interface GithubProjectField {
  id: string;
  name: string;
  kind: "NUMBER" | "TEXT" | "SINGLE_SELECT" | "ITERATION" | "DATE";
  options: { id: string; name: string }[];
}
export interface GithubProjectItem {
  id: string;
  url: string;
  title: string;
  number: number;
  kind: "Issue" | "PR";
  state: string;
  revision: string;
  limited: boolean;
  values: Record<string, string>;
}
export interface GithubProjectPage {
  url: string;
  title: string;
  viewer: string;
  revision: string;
  fields: GithubProjectField[];
  views: { number: number; name: string }[];
  view: number | null;
  next: string | null;
  rows: GithubProjectItem[];
  limited: boolean;
}
export interface GithubProjectChange {
  fieldId: string;
  itemId: string;
  itemRevision: string;
  value: string | null;
}
export function displayValue(field: GithubProjectField, value?: string | null) {
  if (value == null || value === "") return "–";
  if (field.kind === "SINGLE_SELECT" || field.kind === "ITERATION")
    return field.options.find((o) => o.id === value)?.name ?? "Unavailable";
  return value;
}

interface TableProps {
  page: GithubProjectPage;
  busy: boolean;
  pageIndex: number;
  onOpen: (url: string) => void;
  onView: (url: string) => void;
  onRefresh: () => void;
  onPage: (back: boolean) => void;
  onChange: (value: GithubProjectChange) => void;
}

export function GithubProjectTable({
  page,
  busy,
  pageIndex,
  onOpen,
  onView,
  onRefresh,
  onPage,
  onChange,
}: TableProps) {
  const [edit, setEdit] = useState<{
    row: GithubProjectItem;
    field: GithubProjectField;
  }>();
  if (
    edit &&
    page.rows.includes(edit.row) &&
    page.fields.includes(edit.field)
  ) {
    return (
      <GithubProjectEdit
        {...edit}
        viewer={page.viewer}
        busy={busy}
        onCancel={() => setEdit(undefined)}
        onChange={onChange}
      />
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Text tone="bright" weight="semibold" className="min-w-0 flex-1">
          {page.title}
        </Text>
        <Text size="meta" tone="muted">
          @{page.viewer}
        </Text>
        <OptionSelect
          aria-label="Project view"
          disabled={busy}
          value={String(page.view ?? "")}
          onValueChange={(v) => onView(page.url + (v ? "/views/" + v : ""))}
          options={[
            { value: "", label: "All items" },
            ...page.views.map((v) => ({
              value: String(v.number),
              label: v.name,
            })),
          ]}
        />
        <IconButton label="Refresh project" disabled={busy} onClick={onRefresh}>
          <RefreshCw />
        </IconButton>
      </div>
      {page.limited && (
        <Text tone="muted" size="meta" wrap>
          Showing up to 50 views and 50 fields.
        </Text>
      )}
      {page.rows.length === 0 ? (
        <Text tone="muted" wrap>
          No issues or pull requests from this repository on this page.
        </Text>
      ) : (
        <Table aria-label="GitHub project items">
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>State</TableHead>
              {page.fields.map((field) => (
                <TableHead className="whitespace-nowrap" key={field.id}>
                  {field.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {page.rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Button
                    variant="quiet"
                    icon={ExternalLink}
                    disabled={busy}
                    onClick={() => onOpen(row.url)}
                  >
                    <span className="max-w-80 truncate">
                      {row.kind} #{row.number} · {row.title}
                    </span>
                  </Button>
                </TableCell>
                <TableCell>{row.state.toLowerCase()}</TableCell>
                {page.fields.map((field) => {
                  const label = displayValue(
                    field,
                    Object.hasOwn(row.values, field.id)
                      ? row.values[field.id]
                      : undefined,
                  );
                  return (
                    <TableCell key={field.id}>
                      <Button
                        variant="quiet"
                        disabled={busy || row.limited}
                        aria-label={
                          "Edit " +
                          field.name +
                          " for " +
                          row.kind +
                          " #" +
                          row.number
                        }
                        onClick={() => setEdit({ row, field })}
                      >
                        <span className="max-w-64 truncate">{label}</span>
                      </Button>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {page.rows.some((r) => r.limited) && (
        <Text size="meta" tone="muted" wrap>
          Items with incomplete field values are read-only.
        </Text>
      )}
      <div className="flex items-center justify-end gap-2">
        <Text size="meta" tone="muted">
          Page {pageIndex + 1}
        </Text>
        <Button
          variant="quiet"
          disabled={busy || !pageIndex}
          onClick={() => onPage(true)}
        >
          Previous
        </Button>
        <Button
          variant="quiet"
          disabled={busy || !page.next}
          onClick={() => onPage(false)}
        >
          Next
        </Button>
      </div>
    </>
  );
}
