// Ported from Orca components/editor/csv/{CsvViewer,csv-delimiter-picker}.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ChoiceGroup } from "../../../controls/ChoiceGroup";
import { OptionSelect } from "../../../controls/OptionSelect";
import { Text } from "../../../display/Text";
import { Button } from "../../../controls/Button";
import type { CsvFilePreview } from "./csv_paged_preview";
import { useCsvPagedPreview } from "./use_csv_paged_preview";
import { CsvGrid } from "./CsvGrid";
import { CsvTableToolbar } from "./CsvTableToolbar";
import { detectCsvDelimiter } from "./csv_delimiter_detection";
import {
  remapCsvColumnWidths,
  type CsvColumnWidths,
  type DatasetWidths,
} from "./csv_column_widths";
import { csvSourceRow, type CsvInspectionSort } from "./csv_inspection";
import { useCsvEditor } from "./use_csv_editor";
import { csvSaveShortcut } from "./csv_grid_keyboard";

export type DatasetViews = Map<
  string,
  {
    choice: string;
    filter: string;
    sort: CsvInspectionSort | null;
    widths: Record<string, CsvColumnWidths>;
  }
>;

export interface WorkspaceDatasetProps {
  path: string;
  content: string;
  table: boolean;
  source: ReactNode;
  /** Live view only. Never serialize filters or share this map across owners. */
  views?: DatasetViews;
  savedWidths?: DatasetWidths;
  onPersistWidths?(delimiter: string, columns: CsvColumnWidths): void;
  onOpenUrl?(url: string): void;
  paged?: CsvFilePreview;
  onReload?(): void;
  dirty: boolean;
  active: boolean;
  saving: boolean;
  error?: string;
  onTableChange(value: boolean): void;
  onChange(value: string): boolean;
  onSave?(): Promise<void>;
}

export function WorkspaceDataset(props: WorkspaceDatasetProps) {
  const { table, source, onTableChange } = props;
  const toggle = (
    <ChoiceGroup
      label="Dataset view"
      size="sm"
      value={table ? "table" : "source"}
      options={[
        { value: "table", label: "Table" },
        { value: "source", label: "Source" },
      ]}
      onChange={(mode) => onTableChange(mode === "table")}
    />
  );
  // Only mount one editor. The shared Workbench buffer is the sole source
  // of truth. Only numeric column widths may leave this document.
  const { views, path } = props;
  const [initial] = useState(() => views?.get(path));
  const [choice, setChoice] = useState(initial?.choice ?? "auto");
  const [filter, setFilter] = useState(initial?.filter ?? "");
  const [sort, setSort] = useState<CsvInspectionSort | null>(
    initial?.sort ?? null,
  );
  const [widths, setWidths] = useState<Record<string, CsvColumnWidths>>(
    initial?.widths ?? {},
  );
  useLayoutEffect(() => {
    if (!views) return;
    views.delete(path);
    views.set(path, { choice, filter, sort, widths });
    if (views.size > 16) {
      const first = views.keys().next().value;
      if (first !== undefined) views.delete(first);
    }
  }, [views, path, choice, filter, sort, widths]);
  const settings = {
    choice,
    setChoice,
    filter,
    setFilter,
    sort,
    setSort,
    widths,
    setWidths,
  };
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onKeyDown={(event) => {
        if (
          !table ||
          !props.active ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          !csvSaveShortcut(event)
        )
          return;
        event.preventDefault();
        if (!event.repeat && props.dirty && !props.saving)
          void props.onSave?.();
      }}
    >
      {table ? (
        <DatasetTable {...props} settings={settings} toggle={toggle} />
      ) : (
        <>
          {source}
          <div className="flex shrink-0 items-center justify-end border-t px-2 py-1">
            {toggle}
          </div>
        </>
      )}
    </div>
  );
}

type Settings = {
  choice: string;
  setChoice: (choice: string) => void;
  filter: string;
  setFilter: (filter: string) => void;
  sort: CsvInspectionSort | null;
  setSort: (sort: CsvInspectionSort | null) => void;
  widths: Record<string, CsvColumnWidths>;
  setWidths: (
    updater: (
      previous: Record<string, CsvColumnWidths>,
    ) => Record<string, CsvColumnWidths>,
  ) => void;
};
const defaults: CsvColumnWidths = {};

type TableProps = WorkspaceDatasetProps & {
  settings: Settings;
  toggle: ReactNode;
};
type GridSettings = {
  delimiter: string;
  columnWidths: CsvColumnWidths;
  changeWidths: (widths: CsvColumnWidths) => void;
  onOpenUrl?: (url: string) => void;
  footer: (count: number, columns: number, onReset?: () => void) => ReactNode;
};

function DatasetTable(props: TableProps) {
  const {
    path,
    content,
    settings,
    toggle,
    savedWidths,
    onPersistWidths,
    paged,
    active,
  } = props;
  const { choice, setChoice, setSort, widths, setWidths } = settings;
  const detected = useMemo(
    () => detectCsvDelimiter(path, content, { truncated: !!paged }),
    [path, content, paged],
  );
  const delimiter =
    choice === "auto"
      ? detected
      : choice === "comma"
        ? ","
        : choice === "semicolon"
          ? ";"
          : "\t";
  const detectedName =
    detected === "," ? "Comma" : detected === ";" ? "Semicolon" : "Tab";
  const columnWidths =
    widths[delimiter] ?? savedWidths?.[delimiter] ?? defaults;
  const changeWidths = useCallback(
    (next: CsvColumnWidths) => {
      onPersistWidths?.(delimiter, next);
      setWidths((previous) => ({ ...previous, [delimiter]: next }));
    },
    [setWidths, delimiter, onPersistWidths],
  );
  const footer: GridSettings["footer"] = (count, columns, onReset) => (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-2 py-1">
      <Text size="meta" tone="muted">
        {count.toLocaleString()} {count === 1 ? "row" : "rows"}
      </Text>
      <Text size="meta" tone="muted">
        {columns.toLocaleString()} {columns === 1 ? "column" : "columns"}
      </Text>
      <OptionSelect
        className="w-auto"
        aria-label="Delimiter"
        value={choice}
        options={[
          { value: "auto", label: "Auto (" + detectedName + ")" },
          { value: "comma", label: "Comma (,)" },
          { value: "semicolon", label: "Semicolon (;)" },
          { value: "tab", label: "Tab" },
        ]}
        onValueChange={(next) => {
          onReset?.();
          setSort(null);
          setChoice(next);
        }}
      />
      <div className="ml-auto">{toggle}</div>
    </div>
  );
  const grid = {
    delimiter,
    columnWidths,
    changeWidths,
    footer,
    onOpenUrl: active ? props.onOpenUrl : undefined,
  };
  if (paged)
    return active ? (
      <CsvPagedTable
        key={paged.revision + delimiter}
        file={paged}
        onReload={props.onReload}
        {...grid}
      />
    ) : null;
  return <EditableTable {...props} grid={grid} />;
}

// Ported from Orca preview/CsvPagedViewer.tsx. Large tables use a separate
// read-only renderer and never construct the editable document from a prefix.
function CsvPagedTable({
  file,
  delimiter,
  columnWidths,
  changeWidths,
  footer,
  onOpenUrl,
  onReload,
}: GridSettings & { file: CsvFilePreview; onReload?: () => void }) {
  const preview = useCsvPagedPreview(file, delimiter);
  const count = Math.max(0, (preview.index?.rowCount ?? 0) - 1);
  const columns = preview.index?.columnCount ?? 0;
  return (
    <>
      <Text wrap size="meta" tone="muted" className="border-b px-3 py-2">
        Large table preview is read-only. Source shows the first 1 MiB.
      </Text>
      {preview.error ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-3">
          <Text wrap role="alert" tone="danger">
            {preview.error}
          </Text>
          {onReload && (
            <Button size="sm" onClick={onReload}>
              Reload
            </Button>
          )}
        </div>
      ) : preview.index ? (
        <CsvGrid
          header={preview.header}
          columnWidths={columnWidths}
          onColumnWidthsChange={changeWidths}
          rowCount={count}
          columnCount={columns}
          sampleRows={preview.sample}
          getRow={preview.getRow}
          onVisibleRows={preview.onVisibleRows}
          onOpenUrl={onOpenUrl}
        />
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center p-3">
          <Text wrap role="status" tone="muted">
            Indexing table {Math.floor((100 * preview.progress) / file.size)}%
          </Text>
        </div>
      )}
      {footer(count, columns)}
    </>
  );
}

function EditableTable({
  content,
  dirty,
  error,
  saving,
  active,
  onChange,
  onSave,
  settings,
  grid,
}: TableProps & { grid: GridSettings }) {
  const { choice, setChoice, filter, setFilter, sort, setSort } = settings;
  const { delimiter, columnWidths, changeWidths, onOpenUrl, footer } = grid;
  const editor = useCsvEditor({
    content,
    delimiter,
    filter,
    sort,
    active,
    onChange,
    onSave: dirty && !saving ? onSave : undefined,
    onMutation: (mutation, columns) => {
      if (choice === "auto")
        setChoice(
          delimiter === "," ? "comma" : delimiter === ";" ? "semicolon" : "tab",
        );
      const next = remapCsvColumnWidths(columnWidths, columns, mutation);
      if (next !== columnWidths) changeWidths(next);
      if (
        mutation.kind === "insert-column" ||
        mutation.kind === "delete-columns" ||
        mutation.kind === "move-column"
      )
        setSort(null);
    },
  });
  const { document, columns, count, selection, inspectionRows } = editor;
  const sample = useMemo(() => document?.rows.slice(1, 201) ?? [], [document]);
  const getRow = (index: number) =>
    document?.rows[csvSourceRow(index + 1, inspectionRows)];
  const problem = editor.error || error;
  return (
    <>
      <CsvTableToolbar
        selection={selection}
        getSelectedRows={editor.selectedRows}
        sourceRow={csvSourceRow(selection?.focus.row ?? 0, inspectionRows)}
        sourceRowCount={document?.rows.length ?? 0}
        columnCount={columns}
        filter={filter}
        sort={sort}
        saving={saving}
        canEdit={!!document && active}
        canSave={active && dirty && !!document && !!onSave}
        onFilter={(value) => {
          editor.reset();
          setFilter(value);
        }}
        onSort={(value) => {
          editor.reset();
          setSort(value);
        }}
        onApply={editor.apply}
        onEdit={() =>
          editor.edit(selection?.focus.row ?? 0, selection?.focus.column ?? 0)
        }
        onSave={() => void editor.save()}
        onCopy={() => void editor.copy()}
        onPaste={() => void editor.paste()}
      />
      {problem && (
        <Text
          wrap
          role="alert"
          size="meta"
          tone="danger"
          className="border-b px-3 py-2"
        >
          {problem}
        </Text>
      )}
      {document?.rows.length ? (
        <CsvGrid
          key={delimiter}
          header={document.rows[0]!}
          rowCount={count}
          columnCount={columns}
          sampleRows={sample}
          getRow={getRow}
          interaction={editor.interaction}
          onOpenUrl={onOpenUrl}
          columnWidths={columnWidths}
          onColumnWidthsChange={changeWidths}
        />
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center p-3">
          <Text wrap tone="muted">
            {document
              ? "Use Columns to add the first column."
              : "Open Source to inspect this file."}
          </Text>
        </div>
      )}
      {footer(count, columns, editor.reset)}
    </>
  );
}
