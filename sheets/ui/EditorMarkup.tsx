// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { SkipLink } from "./SkipLink";
import { AppHeader } from "./AppHeader";
import { SettingsScrim } from "./SettingsScrim";
import { SettingsPanel } from "./SettingsPanel";
import { Menubar } from "./Menubar";
import { OcModal } from "./OcModal";
import { OcNetNotice } from "./OcNetNotice";
import { TbOpen } from "./TbOpen";
import { TbDeleteSheet } from "./TbDeleteSheet";
import { OcRecovery } from "./OcRecovery";
import { OcMacroBar } from "./OcMacroBar";
import { OcCfBar } from "./OcCfBar";
import { OcNetBar } from "./OcNetBar";
import { Toolbar } from "./Toolbar";
import { FormulaBar } from "./FormulaBar";
import { WorkArea } from "./WorkArea";
import { SheetBar } from "./SheetBar";
import { StatusBar } from "./StatusBar";

export function EditorMarkup() {
  return (
    <>
      <SkipLink />
      <AppHeader />
      <SettingsScrim />
      <SettingsPanel />
      <Menubar />
      <OcModal />
      <OcNetNotice />
      <TbOpen />
      <TbDeleteSheet />
      <OcRecovery />
      <OcMacroBar />
      <OcCfBar />
      <OcNetBar />
      <Toolbar />
      <FormulaBar />
      <WorkArea />
      <SheetBar />
      <StatusBar />
    </>
  );
}
