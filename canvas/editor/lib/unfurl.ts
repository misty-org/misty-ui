// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Link-card previews (UNF-01). The app fetches the page. Only cards a person inserted in this
// tab are unfurled (ADR-035: agent-inserted links stay inert until a person acts); the result is
// written into the card's attributes once, so every viewer and every export sees it.

import { hostOf } from "./embeds";

/** An embedding app's link previews. */
export interface Unfurler {
  preview(url: string): Promise<Preview | null>;
}

let unfurler: Unfurler | null = null;

export function setUnfurler(u: Unfurler | null) {
  unfurler = u;
}

const pictureUrl = (v: unknown): string => (typeof v === "string" && /^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(v) && v.length <= 2_000_000 ? v : httpUrl(v));

export const unfurlOn = () => !!unfurler;

export interface Preview {
  title: string;
  description: string;
  siteName: string;
  image: string;
}

const pending = new Set<string>();
const inflight = new Map<string, Promise<Preview | null>>();

/** A person just inserted a card for `url`: its node view may unfurl it. */
export function markPending(url: string) {
  pending.add(url);
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const httpUrl = (v: unknown) => (typeof v === "string" && v.length <= 2048 && /^https?:\/\//i.test(v) ? v : "");

/** Asks the app for `url`'s preview; `null` on any failure (the card keeps the hostname). */
async function fetchPreview(url: string): Promise<Preview | null> {
  const p = await unfurler?.preview(url).catch(() => null);
  return p ? { title: str(p.title, 200), description: str(p.description, 500), siteName: str(p.siteName, 100), image: pictureUrl(p.image) } : null;
}

/** The preview for a card a person inserted, once per URL (shared by re-mounts); otherwise null. */
export function unfurlFor(url: string): Promise<Preview | null> | null {
  const running = inflight.get(url);
  if (running) return running;
  if (!unfurlOn() || !pending.has(url)) return null;
  pending.delete(url);
  const p = fetchPreview(url).finally(() => setTimeout(() => inflight.delete(url), 0));
  inflight.set(url, p);
  return p;
}

/** The card attributes for a preview, falling back to the hostname. */
export function previewAttrs(url: string, p: Preview) {
  const site = hostOf(url);
  return { title: p.title || site, description: p.description, site: p.siteName || site, image: p.image };
}

/** A card image that may show, or undefined (no image, previews off, not a picture). */
export function cardImageSrc(image: string | null | undefined): string | undefined {
  return unfurler && image && pictureUrl(image) ? image : undefined;
}
