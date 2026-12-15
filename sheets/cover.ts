import { workerJobs } from "../src/lib/worker_jobs";

const jobs = workerJobs(() => new Worker(new URL("./src/cover.worker.ts", import.meta.url), { type: "module" }));

/** The top left of a workbook's first sheet, `width` by `height` pixels, as a PNG, for its card's cover. It runs on an
 *  engine of its own, so an open Sheets editor is never touched. */
export async function renderSheetsCover(bytes: Uint8Array, width: number, height: number, format = "xlsx"): Promise<Blob> {
  const copy = bytes.slice();
  const drawn = await jobs.run<{ png: ArrayBuffer }>({ bytes: copy, width, height, format }, [copy.buffer]);
  return new Blob([drawn.png], { type: "image/png" });
}
