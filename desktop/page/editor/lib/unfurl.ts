// SPDX-License-Identifier: Apache-2.0

import { hostOf } from "./embeds";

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

export function markPending(url: string) {
  pending.add(url);
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const httpUrl = (v: unknown) => (typeof v === "string" && v.length <= 2048 && /^https?:\/\//i.test(v) ? v : "");

async function fetchPreview(url: string): Promise<Preview | null> {
  const p = await unfurler?.preview(url).catch(() => null);
  return p ? { title: str(p.title, 200), description: str(p.description, 500), siteName: str(p.siteName, 100), image: pictureUrl(p.image) } : null;
}

export function unfurlFor(url: string): Promise<Preview | null> | null {
  const running = inflight.get(url);
  if (running) return running;
  if (!unfurlOn() || !pending.has(url)) return null;
  pending.delete(url);
  const p = fetchPreview(url).finally(() => setTimeout(() => inflight.delete(url), 0));
  inflight.set(url, p);
  return p;
}

export function previewAttrs(url: string, p: Preview) {
  const site = hostOf(url);
  return { title: p.title || site, description: p.description, site: p.siteName || site, image: p.image };
}

/** A card image that may show, or undefined (no image, previews off, not a picture). */
export function cardImageSrc(image: string | null | undefined): string | undefined {
  return unfurler && image && pictureUrl(image) ? image : undefined;
}
