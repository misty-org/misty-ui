// SPDX-License-Identifier: Apache-2.0

export interface PrefView {
  readonly localStorage: Storage;
}

export function readPref(key: string): string | null;
export function readPref<F>(key: string, fallback: F, view?: PrefView): string | F;
export function readPref<F>(key: string, fallback: F | null = null, view: PrefView = globalThis): string | F | null {
  try {
    const value = view.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function writePref(key: string, value: string, view: PrefView = globalThis): void {
  try {
    view.localStorage.setItem(key, value);
  } catch {
  }
}

export function loadPrefObject<T extends object>(key: string, defaults: T, view: PrefView = globalThis): T {
  try {
    return { ...defaults, ...(JSON.parse(readPref(key, "", view) || "{}") as Partial<T>) };
  } catch {
    return { ...defaults };
  }
}

export function savePrefObject(key: string, value: unknown, view: PrefView = globalThis): void {
  writePref(key, JSON.stringify(value), view);
}
