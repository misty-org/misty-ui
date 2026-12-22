// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// A host supplies a checked snapshot, while the engine retains and replays work.
//
// What the reader is told is derived from what the engine did and what the host
// can do (`session_access.mjs`'s `refusalAnnouncement`), never asserted: a
// `recoveryRequired` keeps the optimistic document and its log (`docs/169`), so
// every sentence here says the work is kept, and only a host with `snapshotFor`
// is described as loading the latest copy (RC-13).
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { refusalAnnouncement } from "./session_access";

export interface RecoverySnapshot {
  bytes: Uint8Array;
  revision: number;
}

export interface RecoveryProvider {
  snapshotFor?: (request: { room: string; minimumRevision: number }) => Promise<RecoverySnapshot | null | undefined> | RecoverySnapshot | null | undefined;
}

export interface RecoveryOutcome {
  kind: string;
  revision: number;
  [key: string]: unknown;
}

export interface RecoveryResult {
  replayed: number;
  retained: number;
}

export interface RecoveryDeps {
  document: () => WasmDocument | null;
  transport: () => { resync: () => void } | null;
  provider: () => RecoveryProvider | null | undefined;
  room: () => string;
  recovered: (result: RecoveryResult) => Promise<void> | void;
  status: (text: string, kind?: string) => void;
  t: (key: string, values?: Record<string, unknown>) => string;
}

export interface Recovery {
  receive: (outcome: { kind: string; revision?: number }) => Promise<void> | null;
  pending: () => boolean;
  needed: () => boolean;
  reset: () => void;
}

export function createRecovery({ document, transport, provider, room, recovered, status, t }: RecoveryDeps): Recovery {
  let active: Promise<void> | null = null, needed = false, generation = 0, minimum = 0;
  return {
    receive(outcome) {
      if (outcome.kind !== "recoveryRequired") return active;
      minimum = Math.max(minimum, Number(outcome.revision));
      if (active) return active;
      needed = true;
      const doc = document(), host = provider();
      const epoch = generation;
      const canRecover = Boolean(doc) && typeof host?.snapshotFor === "function";
      status(refusalAnnouncement(outcome, t, { canRecover }) ||
        t(canRecover ? "collab.recoveryNeeded" : "collab.outcome.recoveryUnavailable"), "warn");
      if (!canRecover || !doc || !host?.snapshotFor) return null;
      const snapshotFor = host.snapshotFor;
      active = (async () => {
        try {
          const snapshot = await snapshotFor.call(host, { room: room(), minimumRevision: minimum });
          if (document() !== doc || epoch !== generation) return;
          if (!snapshot || !(snapshot.bytes instanceof Uint8Array) || snapshot.bytes.length > 64 * 1024 * 1024 ||
              !Number.isSafeInteger(snapshot.revision) || snapshot.revision < minimum) {
            throw new Error(t("collab.snapshotInvalid"));
          }
          const result = JSON.parse(doc.collabRecover(snapshot.bytes, snapshot.revision)) as RecoveryResult;
          await recovered(result);
          if (document() !== doc || epoch !== generation) return;
          needed = false;
          transport()?.resync();
          status(t(result.retained ? "collab.recoveryRetained" : "collab.recoveryComplete",
            { replayed: result.replayed, retained: result.retained }), result.retained ? "warn" : "");
        } catch (error) {
          // `collabRecover` is atomic: a refused snapshot leaves the document and
          // its pending log exactly as they were, so the work is still here and
          // Review's retry is the way on.
          status(`${t("collab.recoveryFailed")} ${String((typeof error === "object" && error !== null && "message" in error ? error.message : undefined) || error)}`, "warn");
        } finally { if (epoch === generation) active = null; }
      })();
      return active;
    },
    pending: () => active !== null,
    needed: () => needed,
    reset() { generation++; active = null; needed = false; minimum = 0; },
  };
}
