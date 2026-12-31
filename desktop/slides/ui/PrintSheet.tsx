// SPDX-License-Identifier: Apache-2.0

import { slidesUiSlice } from "../src/slidesUiStore";

export function PrintSheet() {
  const urls = slidesUiSlice.use((s) => s.printUrls);
  return (
    <div className="print-sheet" aria-hidden="true">
      {urls.map((url, idx) => (
        <div key={idx} className="print-page">
          <img src={url} alt={`Slide ${idx + 1}`} className="print-slide" />
        </div>
      ))}
    </div>
  );
}
