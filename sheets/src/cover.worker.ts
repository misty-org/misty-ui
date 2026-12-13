import init, { register_font, render_xlsx } from "../pkg/casual_calc_wasm";

const faces = ["Carlito-Regular.ttf", "Carlito-Bold.ttf", "Caladea-Regular.ttf"];

const ready = init({ module_or_path: new URL("../pkg/casual_calc_wasm_bg.wasm", import.meta.url) }).then(() =>
  Promise.all(
    faces.map(async (face) => {
      try {
        const response = await fetch(new URL(/* @vite-ignore */ `../fonts/${face}`, import.meta.url));
        if (response.ok) register_font(new Uint8Array(await response.arrayBuffer()));
      } catch {}
    }),
  ),
);

self.onmessage = async (event: MessageEvent<{ id: number; bytes: Uint8Array; width: number; height: number }>) => {
  const { id, bytes, width, height } = event.data;
  try {
    await ready;
    const png = render_xlsx(bytes, width, height, 96);
    self.postMessage({ id, ok: true, png: png.buffer }, { transfer: [png.buffer] });
  } catch (cause) {
    self.postMessage({ id, ok: false, error: cause instanceof Error ? cause.message : String(cause) });
  }
};
