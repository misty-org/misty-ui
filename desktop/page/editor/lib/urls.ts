// SPDX-License-Identifier: Apache-2.0

const WS = /[\0- \xA0\u1680\u180E\u2000-\u2029\u205F\u3000]/g;

export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const u = url.replace(WS, "");
  if (/^(https?:|mailto:)/i.test(u)) return url.trim();
  if (/^\/(?![/\\])/.test(u) || u.startsWith("#")) return url.trim();
  return undefined;
}

export function safeImageSrc(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  const u = src.replace(WS, "");
  if (/^https?:/i.test(u) || /^\/(?![/\\])/.test(u) || /^blob:/i.test(u)) return src.trim();
  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(u)) return src.trim();
  return undefined;
}
