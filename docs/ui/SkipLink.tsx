// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";

/** `editor.html` line 166. */
export function SkipLink() {
  const { t } = useT();
  return (
    <a className="skip-link" href="#pages">
      {t("ui.skipDocument")}
    </a>
  );
}
