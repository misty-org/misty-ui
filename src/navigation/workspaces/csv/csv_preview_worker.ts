import { createCsvProcessor } from "./csv_processor";
import type { CsvWorkerRequest } from "./csv_preview_worker_protocol";

const processRequest = createCsvProcessor();
self.onmessage = (event: MessageEvent<CsvWorkerRequest>) => {
  self.postMessage(processRequest(event.data));
};
