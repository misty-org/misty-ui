import { workerJobs } from "../src/lib/worker_jobs";

const jobs = workerJobs(() => new Worker(new URL("./src/cover.worker.ts", import.meta.url), { type: "module" }));

/** A document's first page drawn about `width` pixels wide, for its card's cover. It runs on an engine of its own,
 *  so an open Docs editor is never touched. */
export async function renderDocsCover(bytes: Uint8Array, width: number): Promise<Blob> {
  const copy = bytes.slice();
  const drawn = await jobs.run<{ picture: Blob }>({ bytes: copy, width }, [copy.buffer]);
  return drawn.picture;
}
