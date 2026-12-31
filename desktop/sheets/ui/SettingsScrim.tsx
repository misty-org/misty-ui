// SPDX-License-Identifier: Apache-2.0

import { useElementRef } from "../src/scope";

export function SettingsScrim() {
  return (
    <div ref={useElementRef("settings-scrim")} id="settings-scrim" className="settings-scrim" hidden />
  );
}
