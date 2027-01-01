// SPDX-License-Identifier: Apache-2.0

export type ApiHandler = (url: URL, init: RequestInit | undefined) => Promise<Response> | null;

let handler: ApiHandler | null = null;

export function setApiHandler(h: ApiHandler | null) {
  handler = h;
}

export function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (handler && input.startsWith("/v1/")) {
    const answered = handler(new URL(input, "https://canvas.invalid"), init);
    if (answered) return answered;
  }
  return fetch(input, init);
}
