import { FileText } from "lucide-react";
import { BlockDocument, BlockDocumentHeader, PeerBar, blockDocumentTitleClass } from "../../../src";

export const meta = {
  name: "BlockDocument",
  file: "patterns/document/BlockDocument.tsx",
  about: "",
  wide: true,
  order: 60,
};

export default function Example() {
  return (
    <BlockDocument>
      <BlockDocumentHeader icon={<FileText aria-hidden="true" />} meta={<span>Edited just now</span>}>
        <h1 className={blockDocumentTitleClass}>Sprint planning</h1>
      </BlockDocumentHeader>
      <div className="ProseMirror">
        <p>
          Goals for the next two weeks, with <span className="tc tc-blue">owners</span> and <mark>dates</mark>.
        </p>
        <ul data-type="taskList">
          <li data-checked="true">
            <label>
              <input type="checkbox" checked readOnly />
            </label>
            <div>Write the brief</div>
          </li>
          <li data-checked="false">
            <label>
              <input type="checkbox" readOnly />
            </label>
            <div>Review the designs</div>
          </li>
        </ul>
      </div>
      <PeerBar top={150} height={24} color="var(--color-tone-violet)" />
    </BlockDocument>
  );
}
