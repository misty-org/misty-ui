// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { SkipLink } from "./SkipLink";
import { Bar } from "./Bar";
import { AppMenuPopover } from "./AppMenuPopover";
import { PropertiesPanel } from "./PropertiesPanel";
import { SettingsPanel } from "./SettingsPanel";
import { CompactToolbar } from "./CompactToolbar";
import { Ribbon } from "./Ribbon";
import { PanelFile } from "./PanelFile";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { A11yCheckDialog } from "./A11yCheckDialog";
import { ControlPropsDialog } from "./ControlPropsDialog";
import { ControlFillDialog } from "./ControlFillDialog";
import { FormRolesDialog } from "./FormRolesDialog";
import { WordCountDialog } from "./WordCountDialog";
import { ContextMenuLayer } from "./kit/ContextMenuLayer";
import { ObjectOverlayChrome } from "./ObjectOverlayChrome";
import { PdfImportDialog } from "./PdfImportDialog";
import { RibbonTooltip } from "./RibbonTooltip";
import { KeyTipsLayer } from "./KeyTipsLayer";
import { ObjectContextBar } from "./ObjectContextBar";
import { ChartDataDialog } from "./ChartDataDialog";
import { CompactToolbarLayer } from "./CompactToolbarLayer";
import { ReviewInlineCard } from "./ReviewInlineCard";
import { CompatibilityFindingsDialog } from "./CompatibilityFindingsDialog";
import { DiffNavigators } from "./DiffNavigators";
import { DictionaryDialog } from "./DictionaryDialog";
import { InsertFromFileInput } from "./InsertFromFileInput";
import { AutoCorrectDialog } from "./AutoCorrectDialog";
import { TextLanguageDialog } from "./TextLanguageDialog";
import { AboutDialog } from "./AboutDialog";
import { PageSetupMenu } from "./PageSetupMenu";
import { HeaderFooterSettingsDialog } from "./HeaderFooterSettingsDialog";
import { PageBordersDialog } from "./PageBordersDialog";
import { WatermarkDialog } from "./WatermarkDialog";
import { StylesMenu } from "./StylesMenu";
import { SpacingMenu } from "./SpacingMenu";
import { LineNumbersMenu } from "./LineNumbersMenu";
import { TextWidthMenu } from "./TextWidthMenu";
import { FormattingMarksMenu } from "./FormattingMarksMenu";
import { TableMenu } from "./TableMenu";
import { RefAddTextMenu } from "./RefAddTextMenu";
import { InsertControlsMenu } from "./InsertControlsMenu";
import { ReviewMoreMenu } from "./ReviewMoreMenu";
import { UndoSnackbar } from "./UndoSnackbar";
import { InsertBreaksMenu } from "./InsertBreaksMenu";
import { RefNotesMenu } from "./RefNotesMenu";
import { ReviewDisplayMenu } from "./ReviewDisplayMenu";
import { LayoutBreaksMenu } from "./LayoutBreaksMenu";
import { RunningBandBar } from "./RunningBandBar";
import { RunningBandMenu } from "./RunningBandMenu";
import { HfPageNumberMenu } from "./HfPageNumberMenu";
import { InsertTableMenu } from "./InsertTableMenu";
import { TableStyleMenu } from "./TableStyleMenu";
import { TableLookMenu } from "./TableLookMenu";
import { TableTextDirectionMenu } from "./TableTextDirectionMenu";
import { FontMenu } from "./FontMenu";
import { TextColorMenu } from "./TextColorMenu";
import { HighlightMenu } from "./HighlightMenu";
import { UnderlineMenu } from "./UnderlineMenu";
import { TextColorCustom } from "./TextColorCustom";
import { UnderlineColorCustom } from "./UnderlineColorCustom";
import { ShapeGalleryMenu } from "./ShapeGalleryMenu";
import { ObjectPositionMenu } from "./ObjectPositionMenu";
import { ObjectArrangeMenu } from "./ObjectArrangeMenu";
import { ObjectRotateMenu } from "./ObjectRotateMenu";
import { ShapeFillMenu } from "./ShapeFillMenu";
import { ShapeOutlineMenu } from "./ShapeOutlineMenu";
import { SelTextColorMenu } from "./SelTextColorMenu";
import { SelHighlightMenu } from "./SelHighlightMenu";
import { ChangeCaseMenu } from "./ChangeCaseMenu";
import { BulletGalleryMenu } from "./BulletGalleryMenu";
import { NumberGalleryMenu } from "./NumberGalleryMenu";
import { ZoomMenu } from "./ZoomMenu";
import { PdfLayoutMenu } from "./PdfLayoutMenu";
import { LanguageMenu } from "./LanguageMenu";
import { HeaderModeMenu } from "./HeaderModeMenu";
import { FontAdvancedDialog } from "./FontAdvancedDialog";
import { TableInsertDialog } from "./TableInsertDialog";
import { TextToTableDialog } from "./TextToTableDialog";
import { TableToTextDialog } from "./TableToTextDialog";
import { TableInsertCellsDialog } from "./TableInsertCellsDialog";
import { TableDeleteCellsDialog } from "./TableDeleteCellsDialog";
import { TableBordersDialog } from "./TableBordersDialog";
import { TablePositionDialog } from "./TablePositionDialog";
import { SplitCellDialog } from "./SplitCellDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import { PictureUrlDialog } from "./PictureUrlDialog";
import { StyleNameDialog } from "./StyleNameDialog";
import { VersionNameDialog } from "./VersionNameDialog";
import { BookmarkDialog } from "./BookmarkDialog";
import { ProofLanguagesDialog } from "./ProofLanguagesDialog";
import { NoteSettingsDialog } from "./NoteSettingsDialog";
import { ConvertNotesDialog } from "./ConvertNotesDialog";
import { RestrictEditingDialog } from "./RestrictEditingDialog";
import { SessionRightsDialog } from "./SessionRightsDialog";
import { DropCapDialog } from "./DropCapDialog";
import { TabStopsDialog } from "./TabStopsDialog";
import { TocDialog } from "./TocDialog";
import { TocUpdateDialog } from "./TocUpdateDialog";
import { CaptionDialog } from "./CaptionDialog";
import { CrossRefDialog } from "./CrossRefDialog";
import { FieldDialog } from "./FieldDialog";
import { LinkPopover } from "./LinkPopover";
import { LinkDialog } from "./LinkDialog";
import { AltTextDialog } from "./AltTextDialog";
import { ObjectLayoutDialog } from "./ObjectLayoutDialog";
import { ShapeShadowDialog } from "./ShapeShadowDialog";
import { CmdPalette } from "./CmdPalette";
import { FindPanel } from "./FindPanel";
import { SelToolbar } from "./SelToolbar";
import { PasteOptions } from "./PasteOptions";
import { LinkChip } from "./LinkChip";
import { SuggestingBanner } from "./SuggestingBanner";
import { ViewingBanner } from "./ViewingBanner";
import { VersionPreviewBanner } from "./VersionPreviewBanner";
import { VersionRowMenu } from "./VersionPanel";
import { DraftRecoveryBar } from "./DraftRecoveryBar";
import { Workarea } from "./Workarea";
import { Footer } from "./Footer";
import { StatusLiveRegion } from "./StatusLiveRegion";
import { StatusAlertRegion } from "./StatusAlertRegion";
import { StatusToast } from "./StatusToast";
import { RetainedDocumentsDialog } from "./RetainedDocumentsDialog";

/** Everything `editor.html` puts in `<body>`, in its order. */
export function EditorMarkup() {
  return (
    <>
      <SkipLink />
      <Bar />
      <AppMenuPopover />
      <PropertiesPanel />
      <SettingsPanel />
      <CompactToolbar />
      <Ribbon />
      <PanelFile />
      <ShortcutsDialog />
      <A11yCheckDialog />
      <ControlPropsDialog />
      <ControlFillDialog />
      <FormRolesDialog />
      <WordCountDialog />
      <DictionaryDialog />
      <InsertFromFileInput />
      <AutoCorrectDialog />
      <TextLanguageDialog />
      <AboutDialog />
      <PageSetupMenu />
      <HeaderFooterSettingsDialog />
      <PageBordersDialog />
      <WatermarkDialog />
      <StylesMenu />
      <SpacingMenu />
      <LineNumbersMenu />
      <TextWidthMenu />
      <FormattingMarksMenu />
      <TableMenu />
      <RefAddTextMenu />
      <InsertControlsMenu />
      <ReviewMoreMenu />
      <UndoSnackbar />
      <InsertBreaksMenu />
      <RefNotesMenu />
      <ReviewDisplayMenu />
      <LayoutBreaksMenu />
      <RunningBandBar />
      <RunningBandMenu />
      <HfPageNumberMenu />
      <InsertTableMenu />
      <TableStyleMenu />
      <TableLookMenu />
      <TableTextDirectionMenu />
      <FontMenu />
      <TextColorMenu />
      <HighlightMenu />
      <UnderlineMenu />
      <TextColorCustom />
      <UnderlineColorCustom />
      <ShapeGalleryMenu />
      <ObjectPositionMenu />
      <ObjectArrangeMenu />
      <ObjectRotateMenu />
      <ShapeFillMenu />
      <ShapeOutlineMenu />
      <SelTextColorMenu />
      <SelHighlightMenu />
      <ChangeCaseMenu />
      <BulletGalleryMenu />
      <NumberGalleryMenu />
      <ZoomMenu />
      <PdfLayoutMenu />
      <LanguageMenu />
      <HeaderModeMenu />
      <FontAdvancedDialog />
      <TableInsertDialog />
      <TextToTableDialog />
      <TableToTextDialog />
      <TableInsertCellsDialog />
      <TableDeleteCellsDialog />
      <TableBordersDialog />
      <TablePositionDialog />
      <SplitCellDialog />
      <ConfirmDialog />
      <PictureUrlDialog />
      <StyleNameDialog />
      <VersionNameDialog />
      <BookmarkDialog />
      <ProofLanguagesDialog />
      <NoteSettingsDialog />
      <ConvertNotesDialog />
      <RestrictEditingDialog />
      <SessionRightsDialog />
      <DropCapDialog />
      <TabStopsDialog />
      <TocDialog />
      <TocUpdateDialog />
      <CaptionDialog />
      <CrossRefDialog />
      <FieldDialog />
      <LinkPopover />
      <LinkDialog />
      <AltTextDialog />
      <ObjectLayoutDialog />
      <ShapeShadowDialog />
      <CmdPalette />
      <FindPanel />
      <SelToolbar />
      <PasteOptions />
      <LinkChip />
      <SuggestingBanner />
      <ViewingBanner />
      <VersionPreviewBanner />
      <DraftRecoveryBar />
      <Workarea />
      <Footer />
      <StatusLiveRegion />
      <StatusAlertRegion />
      <StatusToast />
      <CompatibilityFindingsDialog />
      <CompactToolbarLayer />
      <ObjectContextBar />
      <ChartDataDialog />
      <PdfImportDialog />
      <RibbonTooltip />
      <ObjectOverlayChrome />
      <ContextMenuLayer />
      <ReviewInlineCard />
      <DiffNavigators />
      <VersionRowMenu />
      <KeyTipsLayer />
      <RetainedDocumentsDialog />
    </>
  );
}
