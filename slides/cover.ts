import { workerJobs } from "../src/lib/worker_jobs";

const jobs = workerJobs(() => new Worker(new URL("./src/render.worker.ts", import.meta.url), { type: "module" }));

/** A presentation's first slide drawn `width` pixels wide, as a PNG, for its card's cover. It runs on an engine of
 *  its own, so an open Slides editor is never touched. */
export function renderSlidesCover(bytes: Uint8Array, width: number): Promise<Blob> {
  return jobs.together(async (send) => {
    const copy = bytes.slice();
    await send({ op: "open", bytes: copy }, [copy.buffer]);
    const drawn = await send<{ png: ArrayBuffer }>({ op: "png", index: 0, width });
    return new Blob([drawn.png], { type: "image/png" });
  });
}
