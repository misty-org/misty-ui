// SPDX-License-Identifier: Apache-2.0

import { useScope } from "../src/scope";
import { openFileFromInput } from "../src/editor.files";
import { insertPicture } from "../src/editor.build";

export function FileInput() {
  const scope = useScope();
  return (
    <>
      <input
        ref={(el) => { scope.surface.fileInput = el; }}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept=".pptx,.pptm,.ppsx,.ppsm,.potx,.potm,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        onChange={(e) => { void openFileFromInput(e.target.files?.[0]); }}
      />
      <input
        ref={(el) => { scope.surface.pictureInput = el; }}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept="image/png,image/jpeg"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void insertPicture(f);
        }}
      />
    </>
  );
}
