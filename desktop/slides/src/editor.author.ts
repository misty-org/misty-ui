// SPDX-License-Identifier: Apache-2.0

export interface AuthorIdentity {
  id: string;
  name: string;
}

const KEY = "misty-slides.author";

function read(): AuthorIdentity | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) || "null");
    if (
      typeof v === "object" &&
      v !== null &&
      "id" in v &&
      "name" in v &&
      typeof v.id === "string" &&
      typeof v.name === "string"
    ) {
      return { id: v.id, name: v.name };
    }
  } catch { }
  return null;
}

let loaded = false;
let me: AuthorIdentity | null = null;

function ensureLoaded(): AuthorIdentity | null {
  if (!loaded) {
    loaded = true;
    me = read();
  }
  return me;
}

export function newGuid(): string {
  return `{${crypto.randomUUID().toUpperCase()}}`;
}

export const hasName = (): boolean => {
  const current = ensureLoaded();
  return !!current && current.name.trim() !== "";
};

export function author(): AuthorIdentity {
  let current = ensureLoaded();
  if (!current) {
    current = { id: newGuid(), name: "" };
    me = current;
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { }
  }
  return current;
}

export function setName(name: string): void {
  const a = author();
  a.name = String(name || "").trim().slice(0, 255);
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { }
  document.dispatchEvent(new CustomEvent("misty-slides-author-changed"));
}

export function now(): string { return new Date().toISOString(); }
