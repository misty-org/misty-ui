// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { SkipLink } from "./SkipLink";
import { AppHeader } from "./AppHeader";
import { SettingsScrim } from "./SettingsScrim";
import { SettingsPanel } from "./SettingsPanel";
import { Menubar } from "./Menubar";
import { SheetsModal } from "./SheetsModal";
import { SheetsNetNotice } from "./SheetsNetNotice";
import { TbOpen } from "./TbOpen";
import { TbDeleteSheet } from "./TbDeleteSheet";
import { SheetsRecovery } from "./SheetsRecovery";
import { SheetsMacroBar } from "./SheetsMacroBar";
import { SheetsCfBar } from "./SheetsCfBar";
import { SheetsNetBar } from "./SheetsNetBar";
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
      <SheetsModal />
      <SheetsNetNotice />
      <TbOpen />
      <TbDeleteSheet />
      <SheetsRecovery />
      <SheetsMacroBar />
      <SheetsCfBar />
      <SheetsNetBar />
      <Toolbar />
      <FormulaBar />
      <WorkArea />
      <SheetBar />
      <StatusBar />
    </>
  );
}
