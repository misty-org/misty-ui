// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export const EMU_PER_PX = 9525;

export const INSERTABLE_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/bmp",
  "image/tiff",
  "image/webp",
]);

export interface DecodedImage {
  bytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  mime: string;
}

export async function decodeImageBlob(blob: Blob): Promise<DecodedImage> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const bitmap = await createImageBitmap(blob);
  const widthPx = bitmap.width;
  const heightPx = bitmap.height;
  bitmap.close?.();
  return { bytes, widthPx, heightPx, mime: blob.type };
}

export interface PictureSelection {
  mode?: string;
  kind?: string;
  node?: string;
}

export function canChangePicture(selection: PictureSelection | null | undefined): boolean {
  return !!selection && selection.mode === "selected" && selection.kind === "image";
}

export interface PictureReplaceIo {
  doc(): WasmDocument | null | undefined;
  selection(): PictureSelection | null | undefined;
  runEdit(thunk: () => EditResult, options: { gate: boolean }): unknown;
  blocked(): boolean;
  setStatus(text: string, kind?: string): void;
  t(key: string, params?: Record<string, unknown>): string;
  createInput(): HTMLInputElement;
  decode?: (blob: Blob) => Promise<DecodedImage>;
}

export interface PictureReplace {
  choose(): void;
  replaceWith(file: File | null | undefined, node: string): Promise<void>;
}

export function createPictureReplace(io: PictureReplaceIo): PictureReplace {
  async function replaceWith(file: File | null | undefined, node: string): Promise<void> {
    if (!file) return;
    if (!INSERTABLE_IMAGE_TYPES.has(String(file.type || "").toLowerCase())) {
      io.setStatus(io.t("object.changePicture.unsupported"), "error");
      return;
    }
    let decoded: DecodedImage;
    try {
      decoded = await (io.decode ?? decodeImageBlob)(file);
    } catch {
      io.setStatus(io.t("object.changePicture.unreadable"), "error");
      return;
    }
    const widthEmu = Math.max(1, Math.round(decoded.widthPx * EMU_PER_PX));
    const heightEmu = Math.max(1, Math.round(decoded.heightPx * EMU_PER_PX));
    const hadAltText = !!io.doc()?.objectDescr?.(node);
    const applied = await io.runEdit(
      () => (io.doc() as WasmDocument).replacePicture(node, decoded.bytes, widthEmu, heightEmu, decoded.mime),
      { gate: true },
    );
    if (applied === false) return;
    io.setStatus(io.t(hadAltText ? "object.changePicture.doneAltText" : "object.changePicture.done"));
  }

  return {
    choose() {
      const selection = io.selection();
      if (!io.doc() || !canChangePicture(selection)) return;
      if (io.blocked()) return;
      const node = (selection as PictureSelection).node as string;
      const input = io.createInput();
      input.type = "file";
      input.accept = [...INSERTABLE_IMAGE_TYPES].join(",");
      input.addEventListener("change", () => {
        void replaceWith(input.files?.[0], node);
      });
      input.click();
    },
    replaceWith,
  };
}
