// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Who comments are signed as (`UX-011`). There is no account in this browser to read a
// name from, so it is a local setting: asked once inside the Comments pane, never in a
// browser dialog, and changed from File > Options. As Misty Sheets's `commentAuthor`, an
// empty name is allowed and signs as "Author" rather than blocking the comment.
//
// The author's id is a GUID minted here once and kept, so the deck's author list names
// one person once however often they comment. Randomness is the host's to supply; the
// engine never samples it.

export interface AuthorIdentity {
  id: string;
  name: string;
}

const KEY = "misty-slides.author";

function read(): AuthorIdentity | null {
  try {
    const v: unknown = JSON.parse((localStorage.getItem(KEY) ?? localStorage.getItem("openpresent.author")) || "null");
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
  } catch { /* storage off or damaged: a fresh identity */ }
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

/// A GUID in braces, upper case, as PowerPoint writes comment and author ids.
export function newGuid(): string {
  return `{${crypto.randomUUID().toUpperCase()}}`;
}

/// Whether the user has given a name yet.
export const hasName = (): boolean => {
  const current = ensureLoaded();
  return !!current && current.name.trim() !== "";
};

/// `{ id, name }`, minting the id on first use.
export function author(): AuthorIdentity {
  let current = ensureLoaded();
  if (!current) {
    current = { id: newGuid(), name: "" };
    me = current;
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* kept for this tab */ }
  }
  return current;
}

export function setName(name: string): void {
  const a = author();
  a.name = String(name || "").trim().slice(0, 255);
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* kept for this tab */ }
  document.dispatchEvent(new CustomEvent("misty-slides-author-changed"));
}

/// The time now, as `xsd:dateTime` in UTC, which the engine is given and never reads.
export function now(): string { return new Date().toISOString(); }
