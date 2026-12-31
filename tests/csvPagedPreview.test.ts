import { afterEach, expect, it, vi } from "vitest";
import { CsvPagedPreview } from "../desktop/src/navigation/workspaces/csv/csvPagedPreview";
import { normalizeDatasetWidths } from "../desktop/src/navigation/workspaces/csv/csvColumnWidths";
import { createCsvProcessor } from "../desktop/src/navigation/workspaces/csv/csvProcessor";
import type {
  CsvWorkerRequest,
  CsvWorkerResponse,
} from "../desktop/src/navigation/workspaces/csv/csvPreviewWorkerProtocol";

const chunk = 256 * 1024;
function fixture(text: string) {
  const bytes = new TextEncoder().encode(text);
  const read = vi.fn(async (offset: number, length: number) =>
    bytes.slice(offset, offset + length),
  );
  const preview = new CsvPagedPreview({
    revision: "test",
    size: bytes.length,
    read,
  });
  return { preview, read, bytes };
}
afterEach(() => vi.unstubAllGlobals());

it("parses the exact BOM, quoted UTF-8 and CRLF spanning host chunks and revalidates cached rows", async () => {
  const prefix = '\ufeffid;message\r\n1;"';
  const value = "a".repeat(chunk - 2 - new TextEncoder().encode(prefix).length);
  const { preview, read, bytes } = fixture(
    prefix + value + '🚢\n""ok"""\r\n2;last\r\n',
  );
  const progress = vi.fn();
  const index = await preview.buildIndex(";", progress);
  expect(progress.mock.calls).toEqual([[chunk], [bytes.length]]);
  expect(index).toMatchObject({ columnCount: 2, rowCount: 3 });
  expect(await preview.page(0, index.pages[0]!)).toEqual([["id", "message"]]);
  const rows = await preview.rows(index, 0, 1, () => false);
  expect(rows?.get(0)).toEqual(["1", value + '🚢\n"ok"']);
  expect(rows?.get(1)).toEqual(["2", "last"]);
  expect(read.mock.calls.every(([, length]) => length <= chunk)).toBe(true);
  read.mockClear();
  expect(await preview.rows(index, 0, 1, () => false)).toEqual(rows);
  expect(read.mock.calls).toEqual([
    [0, 0],
    [0, 0],
  ]);
  read.mockRejectedValueOnce(new Error("/secret/document.csv"));
  await expect(preview.rows(index, 0, 1, () => false)).rejects.toMatchObject({
    code: "changed-on-disk",
  });
  preview.close();
});

it("aborts stale, short, invalid and canceled reads without exposing partial rows", async () => {
  const { preview, read } = fixture("abc\n1\n2\n");
  await expect(preview.read(0, 9)).rejects.toThrow("Invalid CSV page range");
  expect(read).not.toHaveBeenCalled();
  const index = await preview.buildIndex(",", () => {});
  expect(await preview.rows(index, 0, 1, () => true)).toBeNull();
  read.mockResolvedValueOnce(new Uint8Array());
  await expect(preview.read(0, 1)).rejects.toMatchObject({
    code: "changed-on-disk",
  });
  const waiting = preview.read(0, 1);
  preview.close();
  await expect(waiting).rejects.toMatchObject({ code: "canceled" });
  await expect(preview.page(0, index.pages[0]!)).rejects.toMatchObject({
    code: "canceled",
  });
});

it("bounds record size and rejects binary data and unsafe column counts", async () => {
  for (const [data, code] of [
    ["header\nhello\0there", "binary-data"],
    ["x".repeat(1024 * 1024 + 1), "preview-record-limit"],
    ["x,".repeat(4096), "preview-column-limit"],
  ] as const) {
    const { preview } = fixture(data);
    await expect(preview.buildIndex(",", () => {})).rejects.toMatchObject({
      code,
    });
    preview.close();
  }
});

it("routes worker messages through the real indexer, transfers only byte buffers and closes the worker", async () => {
  const terminate = vi.fn();
  const processRequest = createCsvProcessor();
  const transfers: number[] = [];
  class Worker {
    onmessage?: (event: { data: CsvWorkerResponse }) => void;
    terminate = terminate;
    postMessage(request: CsvWorkerRequest, buffers: ArrayBuffer[]) {
      transfers.push(buffers.length);
      const data = processRequest(request);
      queueMicrotask(() => this.onmessage?.({ data }));
    }
  }
  vi.stubGlobal("Worker", Worker);
  const { preview } = fixture("a\tb\n1\t2");
  const index = await preview.buildIndex("\t", () => {});
  expect(await preview.page(0, index.pages[0]!)).toEqual([
    ["a", "b"],
    ["1", "2"],
  ]);
  expect(transfers).toEqual([0, 1, 0, 1]);
  preview.close();
  expect(terminate).toHaveBeenCalledOnce();
});

it("sanitizes stored widths by delimiter, integer column and bounds", () => {
  expect(
    normalizeDatasetWidths({
      ",": {
        0: 48,
        1: 47,
        2: "110",
        3: NaN,
        4: Infinity,
        "05": 110,
        4096: 250,
      },
      "\t": { 2: 1200, 3: 1201 },
      ";": null,
      filter: "hidden",
    }),
  ).toEqual({ ",": { 0: 48 }, "\t": { 2: 1200 } });
  expect(normalizeDatasetWidths({ ",": [200] })).toBeUndefined();
});
