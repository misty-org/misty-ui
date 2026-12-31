// SPDX-License-Identifier: Apache-2.0

import { SkipLink } from "./SkipLink";
import { SlidesChrome } from "./SlidesChrome";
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
      <SlidesChrome />
      <Workspace />
      <BottomBar />
      <FileInput />
      <SlidesModal />
      <Show />
      <PrintSheet />
    </>
  );
}
