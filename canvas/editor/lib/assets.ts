// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import { createStore } from "./store";

let resolver: ((src: string) => string | null) | null = null;

/** Bumped when the embedding app has fetched an asset it could not show at once. */
export const assetVersion = createStore(0);

export function refreshAssets() {
  assetVersion.set(assetVersion.get() + 1);
}

/** An embedding app's way from a stored reference to a URL this viewer can show. */
export function setAssetResolver(fn: ((src: string) => string | null) | null) {
  resolver = fn;
}

export function resolveAsset(src: string): string;
export function resolveAsset(src: string | null | undefined): string | null | undefined;
export function resolveAsset(src: string | null | undefined) {
  return src && resolver ? resolver(src) ?? src : src;
}
