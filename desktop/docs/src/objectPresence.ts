// SPDX-License-Identifier: Apache-2.0

export interface ObjectPresence {
  has(): boolean;
  forget(): void;
  isCached(): boolean;
}

export function createObjectPresence(read: () => string): ObjectPresence {
  let cached: boolean | null = null;
  return {
    has() {
      if (cached !== null) return cached;
      try {
        const objects: unknown = JSON.parse(read());
        cached = Array.isArray(objects) && objects.length > 0;
      } catch {
        cached = false;
      }
      return cached;
    },
    forget() {
      cached = null;
    },
    isCached() {
      return cached !== null;
    },
  };
}
