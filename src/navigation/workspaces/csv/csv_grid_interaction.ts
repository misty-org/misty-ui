// Ported from Orca components/editor/csv/grid/csv-grid-interaction.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import type { ClipboardEvent, KeyboardEvent } from "react";
import type { CsvCellPosition, CsvCellSelection } from "./csv_cell_selection";

export type CsvGridInteraction = {
  selection: CsvCellSelection | null;
  focusVersion: number;
  ownerId: string;
  editing: { position: CsvCellPosition; value: string } | null;
  select: (row: number, column: number, extend: boolean) => boolean;
  edit: (row: number, column: number) => void;
  change: (value: string) => void;
  advance: (row: number, column: number, tab: boolean, back: boolean) => void;
  commit: () => boolean;
  cancel: () => void;
  save: () => void;
  keyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  copy: (event: ClipboardEvent<HTMLDivElement>) => void;
  paste: (event: ClipboardEvent<HTMLDivElement>) => void;
};
