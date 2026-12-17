// Ported from Orca components/editor/csv/preview/worker/csv-preview-worker-client.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import type {
  CsvWorkerCommand,
  CsvWorkerResponse,
  CsvWorkerValue,
} from "./csv_preview_worker_protocol";
import { CsvPreviewError } from "./csv_preview_error";

import { createCsvProcessor } from "./csv_processor";
export class CsvPreviewWorkerClient {
  private worker?: Worker;
  private processInline?: ReturnType<typeof createCsvProcessor>;
  private nextId = 0;
  private pending = new Map<
    number,
    { resolve: (value: CsvWorkerValue) => void; reject: (error: Error) => void }
  >();
  private closed = false;

  constructor() {
    if (typeof Worker === "undefined") {
      this.processInline = createCsvProcessor();
      return;
    }
    this.worker = new Worker(
      new URL("./csv_preview_worker.ts", import.meta.url),
      { type: "module" },
    );
    this.worker.onmessage = (event: MessageEvent<CsvWorkerResponse>) => {
      const response = event.data;
      const request = this.pending.get(response.id);
      this.pending.delete(response.id);
      if (response.ok) {
        request?.resolve(response.value);
      } else {
        request?.reject(
          response.code
            ? new CsvPreviewError(response.code)
            : new Error(response.error),
        );
      }
    };
    this.worker.onerror = () =>
      this.close(new CsvPreviewError("worker-failed"));
    this.worker.onmessageerror = () =>
      this.close(new CsvPreviewError("worker-unreadable-response"));
  }

  request(command: CsvWorkerCommand): Promise<CsvWorkerValue> {
    if (this.closed) {
      return Promise.reject(new CsvPreviewError("canceled"));
    }
    const id = ++this.nextId;
    if (this.processInline) {
      const response = this.processInline({ id, command });
      if (response.ok) return Promise.resolve(response.value);
      return Promise.reject(
        response.code
          ? new CsvPreviewError(response.code)
          : new Error(response.error),
      );
    }
    const worker = this.worker;
    if (!worker) return Promise.reject(new CsvPreviewError("worker-failed"));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      try {
        worker.postMessage(
          { id, command },
          "bytes" in command ? [command.bytes.buffer] : [],
        );
      } catch (error) {
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  close(error = new CsvPreviewError("canceled")): void {
    this.closed = true;
    this.worker?.terminate();
    this.processInline = undefined;
    for (const request of this.pending.values()) {
      request.reject(error);
    }
    this.pending.clear();
  }
}
