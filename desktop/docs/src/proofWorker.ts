// SPDX-License-Identifier: Apache-2.0

import type { ProofResponder } from "./proofProtocol";

const queued: unknown[] = [];
const worker: { responder: ProofResponder | null } = { responder: null };

function deliver(message: unknown) {
  const reply = worker.responder!.handle(message);
  if (reply) self.postMessage(reply);
}

self.addEventListener("message", (event: MessageEvent) => {
  if (!worker.responder) {
    queued.push(event.data);
    return;
  }
  deliver(event.data);
});

import("./proofProtocol")
  .then(({ PROOF_MESSAGE, PROOF_PROTOCOL_VERSION, createProofResponder }) => {
    worker.responder = createProofResponder();
    while (queued.length) deliver(queued.shift());
    self.postMessage({ type: PROOF_MESSAGE.ready, version: PROOF_PROTOCOL_VERSION });
  })
  .catch(() => {
    self.postMessage({ type: "proof:ready", version: 0 });
  });
