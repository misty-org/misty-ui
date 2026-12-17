// Ported from Orca components/editor/csv/preview/useCsvPagedPreview.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { useCallback, useEffect, useRef, useState } from "react";
import { CsvPagedPreview, type CsvFilePreview } from "./csv_paged_preview";
import { CsvPreviewError } from "./csv_preview_error";
import type { CsvIndex } from "./csv_byte_index";
type PreviewState = {
  index: CsvIndex | null;
  header: string[];
  sample: string[][];
  rows: Map<number, string[]>;
  progress: number;
  error: string | null;
};
const initialState = (): PreviewState => ({
  index: null,
  header: [],
  sample: [],
  rows: new Map(),
  progress: 0,
  error: null,
});

export function useCsvPagedPreview(file: CsvFilePreview, delimiter: string) {
  const [state, setState] = useState(initialState);
  const requestRows = useRef<(first: number, last: number) => void>(() => {});
  useEffect(() => {
    let canceled = false;
    let wanted: { first: number; last: number } | null = null;
    let loading = false;
    let preview: CsvPagedPreview;
    let validation: number | undefined;
    const fail = (error: unknown): void => {
      if (canceled) {
        return;
      }
      canceled = true;
      window.clearInterval(validation);
      preview.close();
      requestRows.current = () => {};
      setState(() => ({
        ...initialState(),
        error:
          error instanceof CsvPreviewError
            ? error.message
            : "Couldn’t read this table. Check the file and reload.",
      }));
    };
    setState(initialState());
    try {
      preview = new CsvPagedPreview(file);
    } catch {
      setState({
        ...initialState(),
        error: new CsvPreviewError("worker-failed").message,
      });
      return;
    }
    void (async () => {
      const index = await preview.buildIndex(delimiter, (progress) => {
        if (!canceled) {
          setState((previous) => ({ ...previous, progress }));
        }
      });
      const firstPage = index.pages[0]
        ? await preview.page(0, index.pages[0])
        : [];
      if (canceled) {
        return;
      }
      let checking = false;
      validation = window.setInterval(() => {
        if (checking || canceled || loading) return;
        checking = true;
        void preview
          .validateSnapshot()
          .catch(fail)
          .finally(() => {
            checking = false;
          });
      }, 5000);
      setState({
        index,
        header: firstPage[0] ?? [],
        sample: firstPage.slice(1, 201),
        rows: new Map(firstPage.slice(1).map((row, i) => [i, row])),
        progress: file.size,
        error: null,
      });
      const loadLatest = async (): Promise<void> => {
        if (loading) {
          return;
        }
        loading = true;
        try {
          while (wanted && !canceled) {
            const range = wanted;
            wanted = null;
            const rows = await preview.rows(
              index,
              range.first,
              range.last,
              () => canceled || wanted !== null,
            );
            if (rows && !canceled && !wanted) {
              setState((previous) => ({ ...previous, rows }));
            }
          }
        } finally {
          loading = false;
        }
      };
      requestRows.current = (first, last) => {
        wanted = { first, last };
        void loadLatest().catch(fail);
      };
    })().catch(fail);
    return () => {
      canceled = true;
      window.clearInterval(validation);
      requestRows.current = () => {};
      preview.close();
    };
  }, [file, delimiter]);
  const onVisibleRows = useCallback(
    (first: number, last: number) => requestRows.current(first, last),
    [],
  );
  const getRow = useCallback(
    (index: number) => state.rows.get(index),
    [state.rows],
  );
  return { ...state, onVisibleRows, getRow };
}
