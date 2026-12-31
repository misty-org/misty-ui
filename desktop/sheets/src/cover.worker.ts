import init, { register_font, render_xlsx, session_open_as, session_save_as } from "../pkg/misty_sheets_wasm";

const faces = ["Carlito-Regular.ttf", "Carlito-Bold.ttf", "Caladea-Regular.ttf"];

const ready = init({ module_or_path: new URL("../pkg/misty_sheets_wasm_bg.wasm", import.meta.url) }).then(() =>
  Promise.all(
    faces.map(async (face) => {
      try {
        const response = await fetch(new URL(/* @vite-ignore */ `../../office-fonts/${face}`, import.meta.url));
        if (response.ok) register_font(new Uint8Array(await response.arrayBuffer()));
      } catch {}
    }),
  ),
);

self.onmessage = async (event: MessageEvent<{ id: number; bytes: Uint8Array; width: number; height: number; format: string }>) => {
  const { id, bytes, width, height, format } = event.data;
  try {
    await ready;
    let workbook = bytes;
    if (format === "csv" || format === "tsv" || format === "ods") {
      session_open_as(format, bytes);
      workbook = session_save_as("xlsx");
    }
    const png = render_xlsx(workbook, width, height, 96);
    self.postMessage({ id, ok: true, png: png.buffer }, { transfer: [png.buffer] });
  } catch (cause) {
    self.postMessage({ id, ok: false, error: cause instanceof Error ? cause.message : String(cause) });
  }
};
