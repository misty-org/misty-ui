// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { SkipLink } from "./SkipLink";
import { AppHeader } from "./AppHeader";
import { OpRecovery } from "./OpRecovery";
import { Workspace } from "./Workspace";
import { BottomBar } from "./BottomBar";
import { FileInput } from "./FileInput";
import { OpModal } from "./OpModal";
import { Show } from "./Show";
import { PrintSheet } from "./PrintSheet";

export function EditorMarkup() {
  return (
    <>
      <SkipLink />
      <AppHeader />
      <OpRecovery />
      <Workspace />
      <BottomBar />
      <FileInput />
      <OpModal />
      <Show />
      <PrintSheet />
    </>
  );
}
