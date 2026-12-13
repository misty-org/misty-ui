// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

/** An embedding app answering the editor's `/v1/…` calls itself, in place of the canvas server. */
export type ApiHandler = (url: URL, init: RequestInit | undefined) => Promise<Response> | null;

let handler: ApiHandler | null = null;

export function setApiHandler(h: ApiHandler | null) {
  handler = h;
}

export const apiHandled = () => !!handler;

/** `fetch` for the server's API: the embedding app's handler first, when it answers the path. */
export function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (handler && input.startsWith("/v1/")) {
    const answered = handler(new URL(input, "https://canvas.invalid"), init);
    if (answered) return answered;
  }
  return fetch(input, init);
}
