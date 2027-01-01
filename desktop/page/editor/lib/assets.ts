// SPDX-License-Identifier: Apache-2.0

import { createStore } from "./store";

let resolver: ((src: string) => string | null) | null = null;

export const assetVersion = createStore(0);

export function refreshAssets() {
  assetVersion.set(assetVersion.get() + 1);
}

export function setAssetResolver(fn: ((src: string) => string | null) | null) {
  resolver = fn;
}

export function resolveAsset(src: string): string;
export function resolveAsset(src: string | null | undefined): string | null | undefined;
export function resolveAsset(src: string | null | undefined) {
  return src && resolver ? resolver(src) ?? src : src;
}
