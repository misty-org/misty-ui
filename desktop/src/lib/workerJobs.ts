const IDLE_MS = 30_000;

type Send = <T>(message: Record<string, unknown>, transfer?: Transferable[]) => Promise<T>;

export interface WorkerJobs {
  run<T>(message: Record<string, unknown>, transfer?: Transferable[]): Promise<T>;
  together<T>(job: (send: Send) => Promise<T>): Promise<T>;
}

interface Reply {
  id: number;
  ok: boolean;
  error?: string;
  [key: string]: unknown;
}

/** One worker that runs jobs one at a time, started on the first job and stopped once it has had nothing to do
 *  for a while, so an engine kept only to draw covers holds no memory between bursts of them. */
export function workerJobs(start: () => Worker): WorkerJobs {
  let worker: Worker | null = null;
  let idle: ReturnType<typeof setTimeout> | null = null;
  let seq = 0;
  let tail: Promise<unknown> = Promise.resolve();

  const stop = () => {
    worker?.terminate();
    worker = null;
  };

  const once = <T>(message: Record<string, unknown>, transfer: Transferable[]) =>
    new Promise<T>((resolve, reject) => {
      if (idle) clearTimeout(idle);
      idle = null;
      worker ??= start();
      const id = ++seq;
      const own = worker;
      const done = () => {
        own.removeEventListener("message", onMessage);
        own.removeEventListener("error", onError);
        idle = setTimeout(stop, IDLE_MS);
      };
      const onMessage = (event: MessageEvent<Reply>) => {
        if (event.data?.id !== id) return;
        done();
        if (event.data.ok) resolve(event.data as T);
        else reject(new Error(event.data.error || "The engine couldn't draw this file."));
      };
      const onError = (event: ErrorEvent) => {
        event.preventDefault();
        done();
        stop();
        reject(new Error("The engine couldn't start."));
      };
      own.addEventListener("message", onMessage);
      own.addEventListener("error", onError);
      own.postMessage({ ...message, id }, transfer);
    });

  const send: Send = (message, transfer = []) => once(message, transfer);

  const together = <T>(job: (send: Send) => Promise<T>): Promise<T> => {
    const queued = tail.then(() => job(send));
    tail = queued.catch(() => undefined);
    return queued;
  };

  return {
    run<T>(message: Record<string, unknown>, transfer?: Transferable[]) {
      return together<T>((post) => post<T>(message, transfer));
    },
    together,
  };
}
