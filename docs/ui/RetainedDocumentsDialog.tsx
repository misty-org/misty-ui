// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { retainedDocumentsHooks, retainedDocumentsSlice } from "../src/recovery_chrome";
import { useScope, useSlice } from "../src/scope";

/** The Retained local documents dialog (`recovery_chrome.ts`): one download per retained document, each its own
 *  gesture, since browsers may block bulk downloads. */
export function RetainedDocumentsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("retainedDocuments");
  const modal = useModal("retainedDocuments");
  const count = useSlice(retainedDocumentsSlice, (state) => state.count);
  return (
    <div className="dialog-overlay" id="retainedDocumentsDialog" role="dialog" aria-modal="true" aria-labelledby="retainedDocumentsHeading" {...overlay}>
      <div className="dialog shared-link-dialog">
        <h2 id="retainedDocumentsHeading">{t("collab.retainedDocuments")}</h2>
        <div>
          {Array.from({ length: count }, (_, index) => (
            <button key={index} type="button" onClick={() => retainedDocumentsHooks(scope).save?.(index)}>
              {t("collab.downloadDocument", { number: index + 1 })}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => modal.close()}>
          {t("collab.close")}
        </button>
      </div>
    </div>
  );
}
