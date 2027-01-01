// SPDX-License-Identifier: Apache-2.0

import { toast } from "./store";
import { MAX_UPLOAD } from "./uploads";

const MARK = "data-misty-canvas-picker";

export async function snapshotFile(f: File): Promise<File> {
  if (f.size > MAX_UPLOAD) return f;
  const buf = await f.arrayBuffer();
  if (buf.byteLength !== f.size) throw new Error(`short read: ${buf.byteLength} of ${f.size} bytes`);
  return new File([buf], f.name, { type: f.type, lastModified: f.lastModified });
}

export function pickFile(accept: string, onFile: (f: File) => void): void {
  document.querySelectorAll(`input[${MARK}]`).forEach((n) => n.remove());
  const i = document.createElement("input");
  i.type = "file";
  i.accept = accept;
  i.setAttribute(MARK, "");
  i.hidden = true;
  i.tabIndex = -1;
  i.setAttribute("aria-hidden", "true");
  document.body.append(i);
  i.addEventListener("cancel", () => i.remove(), { once: true });
  i.addEventListener(
    "change",
    () => {
      const f = i.files?.[0];
      if (!f) return i.remove();
      snapshotFile(f).then(
        (copy) => {
          i.remove();
          onFile(copy);
        },
        () => {
          i.remove();
          toast(`Couldn't read “${f.name}”. Try picking it again.`, { icon: "triangle-alert" });
        },
      );
    },
    { once: true },
  );
  i.click();
}
