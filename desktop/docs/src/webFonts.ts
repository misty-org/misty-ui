// SPDX-License-Identifier: Apache-2.0

import { scriptFontUrl } from "./assetUrls";
import { sha256Hex as digestHex } from "./webCrypto";

export interface WebFontFile {
  file: string;
  bytes: number;
  sha256: string;
  local: boolean;
  mirror: string | null;
  url: string;
}

export interface NamedWebFontFace extends WebFontFile {
  family: string;
  style: string;
}

export interface ScriptFallbackFont extends WebFontFile {
  scripts: readonly string[];
}

export type ScriptFallbackKey =
  | "jp"
  | "kr"
  | "sc"
  | "arabic"
  | "devanagari"
  | "bengali"
  | "gurmukhi"
  | "gujarati"
  | "oriya"
  | "tamil"
  | "telugu"
  | "kannada"
  | "malayalam"
  | "sinhala"
  | "hebrew"
  | "thai"
  | "emoji";

export interface ManifestFace extends WebFontFile {
  key: string;
  family?: string;
  style?: string;
  scripts?: readonly string[];
}

export interface FontByteCache {
  get(url: string): Uint8Array | Promise<Uint8Array> | undefined;
  set(url: string, bytes: Uint8Array | Promise<Uint8Array>): unknown;
  delete(url: string): unknown;
}

export interface FontResponse {
  ok: boolean;
  status: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export type FontFetch = (url: string) => Promise<FontResponse>;
export const NOTO_EMOJI_REVISION = "8998f5dd683424a73e2314a8c1f1e359c19e8742";
export const NOTO_CJK_REVISION = "f8d157532fbfaeda587e826d4cd5b21a49186f7c";

const NOTO_EMOJI = `https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@${NOTO_EMOJI_REVISION}/fonts`;
const NOTO_CJK = `https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@${NOTO_CJK_REVISION}/Sans/OTF`;

function declaredProvisioned(file: string): boolean {
  const declared = (globalThis as { MISTY_DOCS_PROVISIONED_FONTS?: unknown }).MISTY_DOCS_PROVISIONED_FONTS;
  if (declared === true) return true;
  return Array.isArray(declared) && declared.includes(file);
}

export function primaryUrlFor({ file, mirror }: { file: string; mirror?: string | null }): string {
  const own = scriptFontUrl(file);
  return (mirror === null || mirror === undefined || declaredProvisioned(file)) && own !== null
    ? own
    : mirror ?? own ?? file;
}

const face = (file: string, bytes: number, sha256: string, mirror: string | null): Readonly<WebFontFile> =>
  Object.freeze({
    file,
    bytes,
    sha256,
    local: mirror === null,
    mirror,
    url: primaryUrlFor({ file, mirror }),
  });

const local = (file: string, bytes: number, sha256: string) => face(file, bytes, sha256, null);

const mirrored = (file: string, bytes: number, sha256: string, mirror: string) =>
  face(file, bytes, sha256, mirror);

export const NAMED_WEB_FONT_FACES: readonly Readonly<NamedWebFontFace>[] = Object.freeze([
  Object.freeze({
    family: "Roboto",
    style: "normal",
    ...local(
      "Roboto-Variable.ttf",
      488_584,
      "d7598e12c5dbef095ff8272cfc55da0250bd07fbdecbac8a530b9b277872a134",
    ),
  }),
  Object.freeze({
    family: "Roboto",
    style: "italic",
    ...local(
      "Roboto-Italic-Variable.ttf",
      530_944,
      "9725a847af6b460ffca162ae66d20dad48b01876137947180b42d7dcd7887182",
    ),
  }),
  Object.freeze({
    family: "Noto Sans",
    style: "normal",
    ...local(
      "NotoSans-Variable.ttf",
      2_049_096,
      "bfb7bb691513f12e734dc346c03a03f784912432d7e3fa8e56efcf906fe86b3d",
    ),
  }),
  Object.freeze({
    family: "Noto Sans",
    style: "italic",
    ...local(
      "NotoSans-Italic-Variable.ttf",
      2_322_640,
      "58e6e0ebd1931b29a365aa2d3e2ee9a9e831a3af7cf3ad1462d4e72154f0b291",
    ),
  }),
  Object.freeze({
    family: "Noto Serif",
    style: "normal",
    ...local(
      "NotoSerif-Variable.ttf",
      1_887_192,
      "4d8e6761424656867019081a1a01336f3cb086982682698714054fc33f782713",
    ),
  }),
  Object.freeze({
    family: "Noto Serif",
    style: "italic",
    ...local(
      "NotoSerif-Italic-Variable.ttf",
      2_448_496,
      "e87acbc6c0efd0d9a20d6a8cbbda2b266c14be3a3a6f5af8ec9d7b2460570ad1",
    ),
  }),
]);

export const SCRIPT_FALLBACK_FONTS: Readonly<Record<ScriptFallbackKey, Readonly<ScriptFallbackFont>>> = Object.freeze({
  jp: Object.freeze({
    ...mirrored(
      "NotoSansCJKjp-Regular.otf",
      16_467_736,
      "68a3fc98800b2a27b371f2fb79991daf3633bd89309d4ffaa6946fd587f375b5",
      `${NOTO_CJK}/Japanese/NotoSansCJKjp-Regular.otf`,
    ),
    scripts: Object.freeze(["Hani", "Hira", "Kana"]),
  }),
  kr: Object.freeze({
    ...mirrored(
      "NotoSansCJKkr-Regular.otf",
      16_433_112,
      "6bcb2a0703aa137e874fc2dffa85f6c21ba9a67fa329e81b8c801663af7e992a",
      `${NOTO_CJK}/Korean/NotoSansCJKkr-Regular.otf`,
    ),
    scripts: Object.freeze(["Hani", "Hang"]),
  }),
  sc: Object.freeze({
    ...mirrored(
      "NotoSansCJKsc-Regular.otf",
      16_437_364,
      "2c76254f6fc379fddfce0a7e84fb5385bb135d3e399294f6eeb6680d0365b74b",
      `${NOTO_CJK}/SimplifiedChinese/NotoSansCJKsc-Regular.otf`,
    ),
    scripts: Object.freeze(["Hani"]),
  }),

  arabic: Object.freeze({
    ...local(
      "NotoSansArabic-Regular.ttf",
      234_892,
      "bdff3e5659d67e67def05b33f749683b9376ae819d65d3dd62ac4640b3aaef48",
    ),
    scripts: Object.freeze(["Arab"]),
  }),
  devanagari: Object.freeze({
    ...local(
      "NotoSansDevanagari-Regular.ttf",
      244_284,
      "306b53ecfb182a504dd8a7446093c316387d2fd8dc350d0792ed1753fe0996cd",
    ),
    scripts: Object.freeze(["Deva"]),
  }),
  bengali: Object.freeze({
    ...local(
      "NotoSansBengali-Regular.ttf",
      143_072,
      "b55c62ee531e3214da6c0701daecea89a52ba42db7d8206b92e6b51f397a3193",
    ),
    scripts: Object.freeze(["Beng"]),
  }),
  gurmukhi: Object.freeze({
    ...local(
      "NotoSansGurmukhi-Regular.ttf",
      55_172,
      "658d0207da305a1411c539a8b0bbeda64d4146e54fb4827facddb890b6b90d74",
    ),
    scripts: Object.freeze(["Guru"]),
  }),
  gujarati: Object.freeze({
    ...local(
      "NotoSansGujarati-Regular.ttf",
      200_704,
      "9b5a7aaeeb649a2e75a49d8b006a1f87db1b61c0df3b001609f4e0725d88dbf6",
    ),
    scripts: Object.freeze(["Gujr"]),
  }),
  oriya: Object.freeze({
    ...local(
      "NotoSansOriya-Regular.ttf",
      131_216,
      "a16645d056017927406546aa78e4ce15e782fd8783467267b75450453d007415",
    ),
    scripts: Object.freeze(["Orya"]),
  }),
  tamil: Object.freeze({
    ...local(
      "NotoSansTamil-Regular.ttf",
      73_992,
      "3c0a186feb3c63c7f6d63e1511dcdc144e745ae09b98e217c83f3e317974f6f9",
    ),
    scripts: Object.freeze(["Taml"]),
  }),
  telugu: Object.freeze({
    ...local(
      "NotoSansTelugu-Regular.ttf",
      235_176,
      "b274780b69d1d23fe84b55e809a152cb2ac5306d33864b1f87622f6971871aae",
    ),
    scripts: Object.freeze(["Telu"]),
  }),
  kannada: Object.freeze({
    ...local(
      "NotoSansKannada-Regular.ttf",
      182_416,
      "9ad74dc64838c6855b96f671fc08e425a58921b9d0c71712ea79c328a27e6e38",
    ),
    scripts: Object.freeze(["Knda"]),
  }),
  malayalam: Object.freeze({
    ...local(
      "NotoSansMalayalam-Regular.ttf",
      112_936,
      "c08de7fa8d032a5d6a4d120fb82c78cec60b362a4e73fa26360d89759ff2a7f9",
    ),
    scripts: Object.freeze(["Mlym"]),
  }),
  sinhala: Object.freeze({
    ...local(
      "NotoSansSinhala-Regular.ttf",
      154_912,
      "9e32612d47004552f3125e78648a9e2e7899a216ccd3cefbb93a9b5f4c809feb",
    ),
    scripts: Object.freeze(["Sinh"]),
  }),
  hebrew: Object.freeze({
    ...local(
      "NotoSansHebrew-Regular.ttf",
      26_860,
      "cdefaf8efd47045f6820928eba84db5bed7557539328952b5f828315485e02ee",
    ),
    scripts: Object.freeze(["Hebr"]),
  }),
  thai: Object.freeze({
    ...local(
      "NotoSansThai-Regular.ttf",
      37_780,
      "61cf814eec46b294d6ea4401ac295d0cecd5207bd2331dcc5a15e7301d30ee44",
    ),
    scripts: Object.freeze(["Thai"]),
  }),

  emoji: Object.freeze({
    ...mirrored(
      "Noto-COLRv1.ttf",
      4_991_984,
      "0ae57fe58645638523ba35f388d93739d292539a9acb84df5700c81b1e1a28d2",
      `${NOTO_EMOJI}/Noto-COLRv1.ttf`,
    ),
    scripts: Object.freeze(["Zyyy", "Latn", "Zinh"]),
  }),
});

export function allManifestFaces(): ManifestFace[] {
  return [
    ...NAMED_WEB_FONT_FACES.map((face) => ({
      key: `named:${face.family}/${face.style}`,
      ...face,
    })),
    ...Object.entries(SCRIPT_FALLBACK_FONTS).map(([key, font]) => ({
      key,
      ...font,
    })),
  ];
}

export function localUrlFor(face: { file: string }): string | null {
  return scriptFontUrl(face.file);
}

const BY_URL = new Map<string, ManifestFace>();
for (const entry of allManifestFaces()) {
  const own = localUrlFor(entry);
  if (own !== null) BY_URL.set(own, entry);
  if (entry.mirror) BY_URL.set(entry.mirror, entry);
}

export function fontKeyForCodePoint(cp: number): ScriptFallbackKey | null {
  if ((cp >= 0x3040 && cp <= 0x30ff) || (cp >= 0x31f0 && cp <= 0x31ff))
    return "jp";
  if (
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0x1100 && cp <= 0x11ff) ||
    (cp >= 0x3130 && cp <= 0x318f)
  )
    return "kr";
  if (
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0xf900 && cp <= 0xfaff)
  )
    return "sc";
  if (cp >= 0x0600 && cp <= 0x06ff) return "arabic";
  if (cp >= 0x0900 && cp <= 0x097f) return "devanagari";
  if (cp >= 0x0980 && cp <= 0x09ff) return "bengali";
  if (cp >= 0x0a00 && cp <= 0x0a7f) return "gurmukhi";
  if (cp >= 0x0a80 && cp <= 0x0aff) return "gujarati";
  if (cp >= 0x0b00 && cp <= 0x0b7f) return "oriya";
  if (cp >= 0x0b80 && cp <= 0x0bff) return "tamil";
  if (cp >= 0x0c00 && cp <= 0x0c7f) return "telugu";
  if (cp >= 0x0c80 && cp <= 0x0cff) return "kannada";
  if (cp >= 0x0d00 && cp <= 0x0d7f) return "malayalam";
  if (cp >= 0x0d80 && cp <= 0x0dff) return "sinhala";
  if (cp >= 0x0590 && cp <= 0x05ff) return "hebrew";
  if (cp >= 0x0e00 && cp <= 0x0e7f) return "thai";
  if (cp === 0xfe0f || cp === 0x200d) return "emoji";
  if (
    (cp >= 0x1f300 && cp <= 0x1f5ff) ||
    (cp >= 0x1f600 && cp <= 0x1f64f) ||
    (cp >= 0x1f680 && cp <= 0x1f6ff) ||
    (cp >= 0x1f700 && cp <= 0x1f77f) ||
    (cp >= 0x1f780 && cp <= 0x1f7ff) ||
    (cp >= 0x1f900 && cp <= 0x1f9ff) ||
    (cp >= 0x1fa70 && cp <= 0x1faff) ||
    (cp >= 0x1f1e6 && cp <= 0x1f1ff) ||
    (cp >= 0x1f000 && cp <= 0x1f0ff) ||
    (cp >= 0x1f200 && cp <= 0x1f2ff)
  )
    return "emoji";
  return null;
}

export function fallbackKeysFor(codePoints: Iterable<number>): ScriptFallbackKey[] {
  const keys = new Set<ScriptFallbackKey>();
  for (const cp of codePoints) {
    const key = fontKeyForCodePoint(cp);
    if (key) keys.add(key);
  }
  if (keys.has("jp") || keys.has("kr")) keys.delete("sc");
  return [...keys];
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return digestHex(bytes);
}

async function verifyFontBytes(url: string, bytes: Uint8Array): Promise<void> {
  const face = BY_URL.get(url);
  if (!face) return;
  if (bytes.length !== face.bytes) {
    throw new Error(
      `${face.file}: expected ${face.bytes} bytes, got ${bytes.length}`,
    );
  }
  const actual = await sha256Hex(bytes);
  if (actual !== face.sha256) {
    throw new Error(
      `${face.file}: SHA-256 mismatch (expected ${face.sha256}, got ${actual})`,
    );
  }
}

export async function fetchFontBytes(url: string, cache: FontByteCache, fetchImpl: FontFetch = fetch): Promise<Uint8Array> {
  const cached = cache.get(url);
  if (cached) return cached;

  const entry = BY_URL.get(url);
  const candidates = [url];
  if (entry?.mirror) {
    const other = url === entry.mirror ? localUrlFor(entry) : entry.mirror;
    if (other !== null && other !== url) candidates.push(other);
  }

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      const response = await fetchImpl(candidate);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length === 0) throw new Error("empty font response");
      await verifyFontBytes(candidate, bytes);
      cache.set(url, bytes);
      return bytes;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error(`${url}: no candidate succeeded`);
}

export function fetchSharedFontBytes(url: string, cache: FontByteCache): Uint8Array | Promise<Uint8Array> {
  const bytes = cache.get(url) ?? fetchFontBytes(url, cache).catch((error) => {
    cache.delete(url);
    throw error;
  });
  cache.set(url, bytes);
  return bytes;
}

export function packFontBytes(blobs: readonly Uint8Array[]): { bytes: Uint8Array; lengths: number[] } {
  const total = blobs.reduce((sum, bytes) => sum + bytes.length, 0);
  const bytes = new Uint8Array(total);
  const lengths: number[] = [];
  let offset = 0;
  for (const blob of blobs) {
    bytes.set(blob, offset);
    lengths.push(blob.length);
    offset += blob.length;
  }
  return { bytes, lengths };
}

