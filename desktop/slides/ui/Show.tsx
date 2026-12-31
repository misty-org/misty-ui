// SPDX-License-Identifier: Apache-2.0

import { useScope } from "../src/scope";

export function Show() {
  const scope = useScope();
  return (
    <div
      ref={(el) => { scope.surface.show = el; }}
      className="show"
      hidden
      tabIndex={0}
      aria-label="Slide show"
    >
      <img
        ref={(el) => { scope.surface.showImg = el; }}
        className="show-img"
        alt=""
        draggable={false}
      />
      <img
        ref={(el) => { scope.surface.showFade = el; }}
        className="show-fade"
        alt=""
        draggable={false}
        hidden
      />
    </div>
  );
}
