import { createCsvProcessor } from "./csvProcessor";
import type { CsvWorkerRequest } from "./csvPreviewWorkerProtocol";

const processRequest = createCsvProcessor();
self.onmessage = (event: MessageEvent<CsvWorkerRequest>) => {
  self.postMessage(processRequest(event.data));
};
