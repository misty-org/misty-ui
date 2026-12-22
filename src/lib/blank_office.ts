/** The bytes of an empty document, sheet or presentation, made in the webview, for a host with no
 *  native office engine (Misty's phone app). The engines load only when asked for. */
export async function blankOfficeBytes(kind: "docs" | "sheets" | "slides"): Promise<Uint8Array> {
  if (kind === "slides") {
    const engine = await import("../../slides/pkg/misty_slides_wasm");
    await engine.default({
      module_or_path: new URL("../../slides/pkg/misty_slides_wasm_bg.wasm", import.meta.url),
    });
    engine.open_blank();
    return engine.save_deck().slice();
  }
  const { BLANK_DOCX_PARTS, zipStore } = await import("../../docs/src/blank_document");
  return zipStore(kind === "docs" ? BLANK_DOCX_PARTS : BLANK_XLSX_PARTS);
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const SHEET = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const relationship = (type: string, target: string) =>
  `${XML}<Relationships xmlns="${PACKAGE}/relationships">` +
  `<Relationship Id="rId1" Type="${OFFICE}/${type}" Target="${target}"/></Relationships>`;

const BLANK_XLSX_PARTS: [string, string][] = [
  [
    "[Content_Types].xml",
    `${XML}<Types xmlns="${PACKAGE}/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      `<Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/>` +
      "</Types>",
  ],
  ["_rels/.rels", relationship("officeDocument", "xl/workbook.xml")],
  [
    "xl/workbook.xml",
    `${XML}<workbook xmlns="${SHEET}" xmlns:r="${OFFICE}">` +
      '<sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>',
  ],
  ["xl/_rels/workbook.xml.rels", relationship("worksheet", "worksheets/sheet1.xml")],
  ["xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="${SHEET}"><sheetData/></worksheet>`],
];
