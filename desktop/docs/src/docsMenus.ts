// SPDX-License-Identifier: Apache-2.0

// Declarative Docs Menu Bar and Command Palette command definitions.
// Every command operates directly on the live `EditorContext` and `WasmDocument`.

import type { OfficeCommandSpec, OfficeMenuItemSpec, OfficeMenuSection } from "../../office-chrome";
import type { EditorContext } from "./main";
import type { DocsToolbarFormatState } from "./docsUiStore";
import { openDocsPanel, setDocsUi, toggleDocsPanel } from "./docsUiStore";

export function buildDocsMenus(ed: EditorContext | null, fmt: DocsToolbarFormatState): OfficeMenuSection[] {
  const noDoc = !ed?.doc;
  const noSel = !ed?.doc || !ed?.selection;
  const scope = ed?.scope;

  const modal = (m: Parameters<typeof setDocsUi>[0] extends infer _ ? any : never) => {
    if (scope) setDocsUi({ modal: m }, scope);
  };

  return [
    {
      id: "file",
      label: "File",
      items: [
        { id: "file.new", label: "New blank document", shortcut: "⌘N", onSelect: () => { void ed?.newBlankDocument(); } },
        { id: "file.open", label: "Open…", shortcut: "⌘O", onSelect: () => ed?.openFilePicker?.() },
        { kind: "separator" },
        { id: "file.save", label: "Save", shortcut: "⌘S", disabled: noDoc, onSelect: () => { void ed?.saveDocument(); } },
        {
          id: "file.export",
          label: "Export",
          disabled: noDoc,
          children: [
            { id: "file.export.docx", label: "Word Document (.docx)", onSelect: () => { void ed?.exportDocumentAs("docx"); } },
            { id: "file.export.odt", label: "OpenDocument Text (.odt)", onSelect: () => { void ed?.exportDocumentAs("odt"); } },
            { id: "file.export.rtf", label: "Rich Text Format (.rtf)", onSelect: () => { void ed?.exportDocumentAs("rtf"); } },
            { id: "file.export.html", label: "HTML (.html)", onSelect: () => { void ed?.exportDocumentAs("html"); } },
            { id: "file.export.md", label: "Markdown (.md)", onSelect: () => { void ed?.exportDocumentAs("md"); } },
            { id: "file.export.txt", label: "Plain Text (.txt)", onSelect: () => { void ed?.exportDocumentAs("txt"); } },
          ],
        },
        { kind: "separator" },
        { id: "file.pageSetup", label: "Page Setup…", disabled: noDoc, onSelect: () => modal({ kind: "pageSetup" }) },
        { id: "file.print", label: "Print…", shortcut: "⌘P", disabled: noDoc, onSelect: () => ed?.printDocument() },
        { kind: "separator" },
        { id: "file.properties", label: "Document Properties…", disabled: noDoc, onSelect: () => openDocsPanel("properties", scope) },
        { id: "file.versions", label: "Version History", disabled: noDoc, onSelect: () => toggleDocsPanel("versions", scope) },
        { id: "file.compat", label: "Compatibility Report…", disabled: noDoc, onSelect: () => modal({ kind: "compatFindings" }) },
      ],
    },
    {
      id: "edit",
      label: "Edit",
      items: [
        { id: "edit.undo", label: "Undo", shortcut: "⌘Z", disabled: !fmt.canUndo, onSelect: () => ed?.undo?.() },
        { id: "edit.redo", label: "Redo", shortcut: "⇧⌘Z", disabled: !fmt.canRedo, onSelect: () => ed?.redo?.() },
        { kind: "separator" },
        { id: "edit.cut", label: "Cut", shortcut: "⌘X", disabled: !fmt.hasRange, onSelect: () => { void ed?.cut?.(); } },
        { id: "edit.copy", label: "Copy", shortcut: "⌘C", disabled: !fmt.hasRange, onSelect: () => { void ed?.copySelection?.(); } },
        { id: "edit.paste", label: "Paste", shortcut: "⌘V", disabled: noDoc, onSelect: () => { void ed?.paste?.(); } },
        { id: "edit.pastePlain", label: "Paste Without Formatting", shortcut: "⇧⌘V", disabled: noDoc, onSelect: () => { void ed?.pasteAsText?.(); } },
        { kind: "separator" },
        { id: "edit.selectAll", label: "Select All", shortcut: "⌘A", disabled: noDoc, onSelect: () => ed?.selectAll?.() },
        { id: "edit.find", label: "Find & Replace…", shortcut: "⌘F", disabled: noDoc, onSelect: () => openDocsPanel("find", scope) },
      ],
    },
    {
      id: "view",
      label: "View",
      items: [
        { id: "view.outline", label: "Document Outline", disabled: noDoc, onSelect: () => toggleDocsPanel("outline", scope) },
        { id: "view.pages", label: "Pages Thumbnails", disabled: noDoc, onSelect: () => toggleDocsPanel("pages", scope) },
        { id: "view.review", label: "Comments & Revisions", disabled: noDoc, onSelect: () => toggleDocsPanel("review", scope) },
        { kind: "separator" },
        { id: "view.formattingMarks", label: "Show Formatting Marks", checked: fmt.formattingMarks, disabled: noDoc, onSelect: () => ed?.toggleFormattingMarks?.() },
        { id: "view.darkDoc", label: "Dark Page Canvas", checked: fmt.darkDoc, disabled: noDoc, onSelect: () => ed?.toggleDarkDoc?.() },
        { id: "view.multiPage", label: "Multiple Pages Side by Side", checked: fmt.multiPage, disabled: noDoc, onSelect: () => ed?.toggleMultiPage?.() },
        { kind: "separator" },
        {
          id: "view.zoom",
          label: "Zoom",
          disabled: noDoc,
          children: [
            { id: "view.zoom.fitWidth", label: "Fit Width", onSelect: () => ed?.setZoomMode("fit-width") },
            { id: "view.zoom.fitPage", label: "Fit Page", onSelect: () => ed?.setZoomMode("fit-page") },
            { kind: "separator" },
            { id: "view.zoom.50", label: "50%", onSelect: () => ed?.setZoom(0.5) },
            { id: "view.zoom.75", label: "75%", onSelect: () => ed?.setZoom(0.75) },
            { id: "view.zoom.100", label: "100%", shortcut: "⌘0", onSelect: () => ed?.setZoom(1) },
            { id: "view.zoom.125", label: "125%", onSelect: () => ed?.setZoom(1.25) },
            { id: "view.zoom.150", label: "150%", onSelect: () => ed?.setZoom(1.5) },
            { id: "view.zoom.200", label: "200%", onSelect: () => ed?.setZoom(2) },
          ],
        },
        { kind: "separator" },
        { id: "view.settings", label: "Settings…", onSelect: () => toggleDocsPanel("settings", scope) },
      ],
    },
    {
      id: "insert",
      label: "Insert",
      items: [
        { id: "insert.table", label: "Table…", disabled: noDoc, onSelect: () => modal({ kind: "tableInsert" }) },
        { id: "insert.image", label: "Image from File…", disabled: noDoc, onSelect: () => ed?.insertImageFromFile?.() },
        { id: "insert.imageUrl", label: "Image from URL…", disabled: noDoc, onSelect: () => modal({ kind: "pictureUrl" }) },
        {
          id: "insert.chart",
          label: "Chart",
          disabled: noDoc,
          children: [
            { id: "insert.chart.bar", label: "Bar Chart", onSelect: () => { void ed?.insertChartWithData?.("bar"); } },
            { id: "insert.chart.column", label: "Column Chart", onSelect: () => { void ed?.insertChartWithData?.("column"); } },
            { id: "insert.chart.line", label: "Line Chart", onSelect: () => { void ed?.insertChartWithData?.("line"); } },
            { id: "insert.chart.pie", label: "Pie Chart", onSelect: () => { void ed?.insertChartWithData?.("pie"); } },
          ],
        },
        { id: "insert.link", label: "Hyperlink…", shortcut: "⌘K", disabled: noDoc, onSelect: () => modal({ kind: "link" }) },
        { kind: "separator" },
        { id: "insert.header", label: "Header", disabled: noDoc, onSelect: () => ed?.editRunningContent?.("header") },
        { id: "insert.footer", label: "Footer", disabled: noDoc, onSelect: () => ed?.editRunningContent?.("footer") },
        { id: "insert.hfSettings", label: "Header & Footer Settings…", disabled: noDoc, onSelect: () => modal({ kind: "headerFooter" }) },
        { kind: "separator" },
        {
          id: "insert.breaks",
          label: "Break",
          disabled: noSel,
          children: [
            { id: "insert.break.page", label: "Page Break", shortcut: "⌘↵", onSelect: () => { void ed?.runToolbarEdit((a, b) => ed.doc!.insertBreak(a, b, "page")); } },
            { id: "insert.break.column", label: "Column Break", onSelect: () => { void ed?.runToolbarEdit((a, b) => ed.doc!.insertBreak(a, b, "column")); } },
            { id: "insert.break.sectionNext", label: "Section Break (Next Page)", onSelect: () => { void ed?.runToolbarEdit((a, b) => ed.doc!.insertSectionBreak(a, b, "nextPage")); } },
            { id: "insert.break.sectionCont", label: "Section Break (Continuous)", onSelect: () => { void ed?.runToolbarEdit((a, b) => ed.doc!.insertSectionBreak(a, b, "continuous")); } },
          ],
        },
        { id: "insert.hr", label: "Horizontal Line", disabled: noSel, onSelect: () => { void ed?.runToolbarEdit((a, b) => (ed.doc as any).insertHorizontalRule?.(a, b) ?? ed.doc!.insertBreak(a, b, "line")); } },
        { id: "insert.dropCap", label: "Drop Cap…", disabled: noSel, onSelect: () => modal({ kind: "dropCap" }) },
        { kind: "separator" },
        { id: "insert.bookmark", label: "Bookmark…", disabled: noDoc, onSelect: () => modal({ kind: "bookmark" }) },
        { id: "insert.field", label: "Field…", disabled: noDoc, onSelect: () => modal({ kind: "field" }) },
        { id: "insert.symbol", label: "Symbol…", disabled: noDoc, onSelect: () => modal({ kind: "symbol" }) },
        { id: "insert.emoji", label: "Emoji…", disabled: noDoc, onSelect: () => modal({ kind: "emoji" }) },
        { id: "insert.comment", label: "Comment", disabled: noDoc, onSelect: () => openDocsPanel("review", scope) },
      ],
    },
    {
      id: "format",
      label: "Format",
      items: [
        { id: "format.bold", label: "Bold", shortcut: "⌘B", checked: fmt.bold, disabled: noSel, onSelect: () => ed?.toggleFormat?.("bold") },
        { id: "format.italic", label: "Italic", shortcut: "⌘I", checked: fmt.italic, disabled: noSel, onSelect: () => ed?.toggleFormat?.("italic") },
        { id: "format.underline", label: "Underline", shortcut: "⌘U", checked: fmt.underline, disabled: noSel, onSelect: () => ed?.toggleFormat?.("underline") },
        { id: "format.strike", label: "Strikethrough", checked: fmt.strike, disabled: noSel, onSelect: () => ed?.toggleFormat?.("strike") },
        { id: "format.sup", label: "Superscript", checked: fmt.superscript, disabled: noSel, onSelect: () => ed?.toggleFormat?.("superscript") },
        { id: "format.sub", label: "Subscript", checked: fmt.subscript, disabled: noSel, onSelect: () => ed?.toggleFormat?.("subscript") },
        { kind: "separator" },
        {
          id: "format.align",
          label: "Alignment",
          disabled: noSel,
          children: [
            { id: "format.align.left", label: "Align Left", checked: fmt.align === "left", onSelect: () => ed?.applyParagraphAlign?.("left") },
            { id: "format.align.center", label: "Align Center", checked: fmt.align === "center", onSelect: () => ed?.applyParagraphAlign?.("center") },
            { id: "format.align.right", label: "Align Right", checked: fmt.align === "right", onSelect: () => ed?.applyParagraphAlign?.("right") },
            { id: "format.align.justify", label: "Justify", checked: fmt.align === "justify", onSelect: () => ed?.applyParagraphAlign?.("justify") },
          ],
        },
        {
          id: "format.list",
          label: "Lists",
          disabled: noSel,
          children: [
            { id: "format.list.bullet", label: "Bulleted List", checked: fmt.listKind === "bullet", onSelect: () => ed?.applyListKind?.(fmt.listKind === "bullet" ? "" : "bullet") },
            { id: "format.list.number", label: "Numbered List", checked: fmt.listKind === "decimal", onSelect: () => ed?.applyListKind?.(fmt.listKind === "decimal" ? "" : "decimal") },
            { id: "format.list.check", label: "Checklist", checked: fmt.listKind === "check", onSelect: () => ed?.applyListKind?.(fmt.listKind === "check" ? "" : "check") },
          ],
        },
        { kind: "separator" },
        { id: "format.fontAdv", label: "Font Options…", shortcut: "⌘D", disabled: noSel, onSelect: () => modal({ kind: "fontAdvanced" }) },
        { id: "format.paraProps", label: "Paragraph Properties…", disabled: noSel, onSelect: () => openDocsPanel("paragraph", scope) },
        { id: "format.tabStops", label: "Tab Stops…", disabled: noSel, onSelect: () => modal({ kind: "tabStops" }) },
        { id: "format.createStyle", label: "Create Style from Selection…", disabled: noSel, onSelect: () => { void ed?.createStyleFromSelection?.(); } },
        { kind: "separator" },
        { id: "format.clear", label: "Clear Formatting", shortcut: "⌘\\", disabled: noSel, onSelect: () => ed?.clearFormattingCommand?.() },
      ],
    },
    {
      id: "table",
      label: "Table",
      items: [
        { id: "table.insert", label: "Insert Table…", disabled: noDoc, onSelect: () => modal({ kind: "tableInsert" }) },
        { id: "table.textToTable", label: "Convert Text to Table…", disabled: !fmt.hasRange, onSelect: () => modal({ kind: "textToTable" }) },
        { id: "table.tableToText", label: "Convert Table to Text…", disabled: !fmt.inTable, onSelect: () => modal({ kind: "tableToText" }) },
        { kind: "separator" },
        { id: "table.rowAbove", label: "Insert Row Above", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.insertRow(n, false)); } },
        { id: "table.rowBelow", label: "Insert Row Below", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.insertRow(n, true)); } },
        { id: "table.colLeft", label: "Insert Column Left", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.insertColumn(n, false)); } },
        { id: "table.colRight", label: "Insert Column Right", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.insertColumn(n, true)); } },
        { kind: "separator" },
        { id: "table.delRow", label: "Delete Row", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.deleteRow(n)); } },
        { id: "table.delCol", label: "Delete Column", disabled: !fmt.inTable, onSelect: () => { void ed?.runNodeEdit((n) => ed.doc!.deleteColumn(n)); } },
        { id: "table.splitCell", label: "Split Cell…", disabled: !fmt.inTable, onSelect: () => modal({ kind: "splitCell" }) },
        { kind: "separator" },
        { id: "table.borders", label: "Borders & Shading…", disabled: !fmt.inTable, onSelect: () => modal({ kind: "tableBorders" }) },
        { id: "table.props", label: "Table Properties…", disabled: !fmt.inTable, onSelect: () => openDocsPanel("table", scope) },
      ],
    },
    {
      id: "layout",
      label: "Layout",
      items: [
        { id: "layout.pageSetup", label: "Margins & Orientation…", disabled: noDoc, onSelect: () => modal({ kind: "pageSetup" }) },
        { id: "layout.pageBorders", label: "Page Borders…", disabled: noDoc, onSelect: () => modal({ kind: "pageBorders" }) },
        { id: "layout.watermark", label: "Watermark…", disabled: noDoc, onSelect: () => modal({ kind: "watermark" }) },
        { kind: "separator" },
        { id: "layout.objectInspector", label: "Object Size & Position…", disabled: !fmt.hasObject, onSelect: () => openDocsPanel("object", scope) },
        { id: "layout.altText", label: "Alt Text…", disabled: !fmt.hasObject, onSelect: () => modal({ kind: "altText" }) },
        { id: "layout.shapeShadow", label: "Shape Shadow…", disabled: !fmt.hasObject, onSelect: () => modal({ kind: "shapeShadow" }) },
      ],
    },
    {
      id: "references",
      label: "References",
      items: [
        { id: "ref.toc", label: "Table of Contents…", disabled: noDoc, onSelect: () => modal({ kind: "toc" }) },
        { id: "ref.footnote", label: "Insert Footnote", disabled: noSel, onSelect: () => ed?.insertNote?.("footnote") },
        { id: "ref.endnote", label: "Insert Endnote", disabled: noSel, onSelect: () => ed?.insertNote?.("endnote") },
        { id: "ref.noteSettings", label: "Footnote & Endnote Settings…", disabled: noDoc, onSelect: () => modal({ kind: "noteSettings" }) },
        { id: "ref.convertNotes", label: "Convert Notes…", disabled: noDoc, onSelect: () => modal({ kind: "convertNotes" }) },
        { kind: "separator" },
        { id: "ref.caption", label: "Insert Caption…", disabled: noDoc, onSelect: () => modal({ kind: "caption" }) },
        { id: "ref.crossRef", label: "Cross-reference…", disabled: noDoc, onSelect: () => modal({ kind: "crossRef" }) },
      ],
    },
    {
      id: "review",
      label: "Review",
      items: [
        { id: "review.editing", label: "Editing Mode", checked: ed?.reviewMode === "editing", disabled: noDoc, onSelect: () => ed?.setReviewMode?.("editing") },
        { id: "review.suggesting", label: "Suggesting (Track Changes)", checked: ed?.reviewMode === "suggesting", disabled: noDoc, onSelect: () => ed?.setReviewMode?.("suggesting") },
        { id: "review.viewing", label: "Viewing Mode (Read-only)", checked: ed?.reviewMode === "viewing", disabled: noDoc, onSelect: () => ed?.setReviewMode?.("viewing") },
        { kind: "separator" },
        { id: "review.showChanges", label: "Show Tracked Changes", checked: fmt.showingChanges, disabled: noDoc, onSelect: () => { void ed?.toggleShowChanges?.(); } },
        { id: "review.acceptAll", label: "Accept All Changes", disabled: noDoc, onSelect: () => { void ed?.runEdit(() => ed.doc!.decideAllRevisions(true)); } },
        { id: "review.rejectAll", label: "Reject All Changes", disabled: noDoc, onSelect: () => { void ed?.runEdit(() => ed.doc!.decideAllRevisions(false)); } },
        { kind: "separator" },
        { id: "review.wordCount", label: "Word Count…", shortcut: "⇧⌘G", disabled: noDoc, onSelect: () => modal({ kind: "wordCount" }) },
        { id: "review.compare", label: "Compare Documents…", disabled: noDoc, onSelect: () => openDocsPanel("compare", scope) },
        { id: "review.a11y", label: "Check Accessibility…", disabled: noDoc, onSelect: () => modal({ kind: "a11yCheck" }) },
        { id: "review.protect", label: "Restrict Editing…", disabled: noDoc, onSelect: () => modal({ kind: "restrictEditing" }) },
        { kind: "separator" },
        { id: "review.autocorrect", label: "AutoCorrect Options…", onSelect: () => modal({ kind: "autocorrect" }) },
        { id: "review.language", label: "Set Text Language…", disabled: noDoc, onSelect: () => modal({ kind: "textLanguage" }) },
        { id: "review.proofLang", label: "Proofing Languages…", onSelect: () => modal({ kind: "proofLanguages" }) },
      ],
    },
    {
      id: "help",
      label: "Help",
      items: [
        { id: "help.shortcuts", label: "Keyboard Shortcuts…", shortcut: "⌘/", onSelect: () => modal({ kind: "shortcuts" }) },
        { id: "help.about", label: "About Misty Docs", onSelect: () => modal({ kind: "about" }) },
      ],
    },
  ];
}

export function flattenMenusToCommands(menus: OfficeMenuSection[]): OfficeCommandSpec[] {
  const out: OfficeCommandSpec[] = [];
  const walk = (items: readonly OfficeMenuItemSpec[], group: string) => {
    for (const item of items) {
      if (item.kind === "separator") continue;
      if (item.children?.length) {
        walk(item.children, group);
        continue;
      }
      if (!item.onSelect) continue;
      out.push({
        id: item.id,
        label: item.label,
        group,
        shortcut: item.shortcut,
        disabled: item.disabled,
        run: item.onSelect,
      });
    }
  };
  for (const section of menus) walk(section.items, section.label);
  return out;
}
