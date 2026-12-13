// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { fileDetailSlice, templatePreview, type TemplateThumbnail } from "../src/command_menu";
import { useSlice } from "../src/scope";

/** A miniature of the template's own first page: its real paragraphs at their
 *  real point sizes on a real Letter sheet, scaled down as one block. */
function TemplatePreview({ thumbnail }: { thumbnail: TemplateThumbnail }) {
  const { width, height, scale } = templatePreview(thumbnail);
  return (
    <span className="file-template-page" aria-hidden="true" style={{ width: `${width}px`, height: `${height}px` }}>
      <span
        className="file-template-sheet"
        style={{
          width: `${thumbnail.widthPt}px`,
          height: `${thumbnail.heightPt}px`,
          padding: `${thumbnail.marginPt}px`,
          transform: `scale(${scale})`,
        }}
      >
        {thumbnail.blocks.map((block, index) => (
          <span
            key={index}
            className="file-template-line"
            style={{
              fontSize: `${block.sizePt}px`,
              marginTop: `${block.beforePt}px`,
              marginBottom: `${block.afterPt}px`,
              fontWeight: block.bold ? "700" : undefined,
              fontStyle: block.italic ? "italic" : undefined,
            }}
          >
            {/* An empty paragraph still occupies a line on the page, and the preview is
                wrong if the blank lines of a letter collapse away. */}
            {block.text || " "}
          </span>
        ))}
      </span>
    </span>
  );
}

/** `#filePageDetail`'s own content while the File page shows the document's information, Export or New, from
 *  `fileDetailSlice` (`command_menu.ts`). A borrowed panel's pane is `FilePanelPane`. */
export function FileDetail() {
  const content = useSlice(fileDetailSlice, (state) => state.content);
  if (!content) return null;
  if (content.kind === "info") {
    return (
      <>
        <h2>{content.title}</h2>
        <p className="file-detail-sub">{content.sub}</p>
        <dl>
          {content.rows.map(([label, value], index) => [<dt key={`t${index}`}>{label}</dt>, <dd key={`d${index}`}>{value}</dd>])}
        </dl>
      </>
    );
  }
  if (content.kind === "export") {
    return (
      <>
        <h2>{content.title}</h2>
        <p className="file-detail-sub">{content.sub}</p>
        <div className="file-format-grid">
          {content.formats.map((format) => (
            <button key={format.key} type="button" className="file-format-tile" disabled={format.disabled} title={format.title} onClick={format.run}>
              <span className="ms file-format-icon" aria-hidden="true">
                {format.icon}
              </span>
              <span className="file-format-name">{format.label}</span>
            </button>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      <h2>{content.title}</h2>
      <p className="file-detail-sub">{content.sub}</p>
      <div className="file-template-grid">
        {content.templates.map((template) => (
          <button key={template.id} type="button" className="file-format-tile file-template-tile" data-template-id={template.id} onClick={template.pick}>
            {template.thumbnail ? <TemplatePreview thumbnail={template.thumbnail} /> : null}
            <span className="file-template-text">
              <span className="file-format-name">{template.label}</span>
              <span className="file-template-description">{template.description}</span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
