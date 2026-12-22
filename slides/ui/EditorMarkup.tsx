// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { SkipLink } from "./SkipLink";
import { AppHeader } from "./AppHeader";
import { SlidesRecovery } from "./SlidesRecovery";
import { Workspace } from "./Workspace";
import { BottomBar } from "./BottomBar";
import { FileInput } from "./FileInput";
import { SlidesModal } from "./SlidesModal";
import { Show } from "./Show";
import { PrintSheet } from "./PrintSheet";

export function EditorMarkup() {
  return (
    <>
      <SkipLink />
      <AppHeader />
      <SlidesRecovery />
      <Workspace />
      <BottomBar />
      <FileInput />
      <SlidesModal />
      <Show />
      <PrintSheet />
    </>
  );
}
