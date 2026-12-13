// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef, useSlice } from "../src/scope";
import { versionSharedSlice } from "../src/version_shared_part";

/** The Version history panel's shared grid and the device grid's heading (`editor.html` line 4693), from
 *  `versionSharedSlice` (`version_shared_part.ts`). The shared grid's rows are `version_panel.ts`'s. */
export function VersionSharedSection({ onGridKey, onMore, onSave }: { onGridKey: (event: KeyboardEvent) => void; onMore: () => void; onSave: () => void }) {
  const shared = useSlice(versionSharedSlice, (state) => state);
  const list = useElementRef<HTMLDivElement>("versionSharedList");
  const more = useElementRef<HTMLButtonElement>("versionSharedMore");
  const save = useElementRef<HTMLButtonElement>("versionSaveShared");
  return (
    <>
      <section id="versionSharedSection" className="version-section version-shared-section" hidden={!shared.sectionShown} aria-labelledby="versionSharedHeading">
        <h3 id="versionSharedHeading" className="version-section-head">
          {shared.heading}
        </h3>
        <div ref={list} id="versionSharedList" className="version-list version-shared-list" role="grid" tabIndex={0} aria-labelledby="versionSharedHeading" onKeyDown={(e) => onGridKey(e.nativeEvent)} />
        <p id="versionSharedStatus" className="version-foot-line version-foot-muted version-shared-status" aria-live="polite" hidden={!shared.status}>
          {shared.status}
        </p>
        <div className="version-shared-actions">
          <button ref={more} id="versionSharedMore" type="button" className="dialog-button" hidden={!shared.moreShown} disabled={shared.moreDisabled} title={shared.moreTitle ?? undefined} onClick={onMore}>
            {shared.moreLabel}
          </button>
          <button ref={save} id="versionSaveShared" type="button" className="dialog-button" hidden={!shared.saveShown} disabled={shared.saveDisabled} title={shared.saveTitle ?? undefined} onClick={onSave}>
            {shared.saveLabel}
          </button>
        </div>
      </section>
      <h3 id="versionDeviceHeading" className="version-section-head" hidden={!shared.deviceHeading}>
        {shared.deviceHeading}
      </h3>
    </>
  );
}
