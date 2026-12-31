import init, { open } from "../pkg/misty_docs_wasm";

const ready = init();

self.onmessage = async (event: MessageEvent<{ id: number; bytes: Uint8Array; width: number }>) => {
  const { id, bytes, width } = event.data;
  try {
    await ready;
    const doc = open(bytes);
    try {
      const size = doc.pageSize(0);
      const inches = size.widthTwip / 1440;
      size.free();
      const page = doc.renderPage(0, Math.max(24, Math.round(width / Math.max(1, inches))));
      const canvas = new OffscreenCanvas(page.widthPx, page.heightPx);
      canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(page.rgba), page.widthPx, page.heightPx), 0, 0);
      page.free();
      const picture = await canvas.convertToBlob({ type: "image/webp", quality: 0.85 });
      self.postMessage({ id, ok: true, picture });
    } finally {
      doc.free();
    }
  } catch (cause) {
    self.postMessage({ id, ok: false, error: cause instanceof Error ? cause.message : String(cause) });
  }
};
