// Adapted from Orca browser-pane/workspace-doc/{HtmlDocPreview,use-doc-preview-zoom}
// and shared/browser/site-settings/browser-page-zoom. MIT, Copyright (c) 2026 Lovecast Inc.
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { workspaceHtmlDocument } from "./workspace_html_document";

const zoomSteps = [
  25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400, 500,
];
const initial = zoomSteps.indexOf(100);

export function WorkspaceHtmlPreview({
  name,
  text,
  reloadKey,
}: {
  name: string;
  text: string;
  reloadKey: number;
}) {
  const [index, setIndex] = useState(initial);
  const factor = zoomSteps[index] / 100;
  const source = useMemo(() => workspaceHtmlDocument(text), [text]);
  if (!source) {
    return (
      <Text wrap tone="muted" className="p-3" role="status">
        This document is too large or complex to preview. Open Source to
        continue editing.
      </Text>
    );
  }
  return (
    <>
      <div className="flex min-w-0 flex-none items-center gap-1 border-b px-2 py-1">
        <Text size="caption" tone="muted" className="flex-1" wrap>
          Static preview. Scripts and linked resources are blocked.
        </Text>
        <IconButton
          size="sm"
          label="Zoom out of preview"
          disabled={index === 0}
          onClick={() => setIndex((old) => Math.max(0, old - 1))}
        >
          <Minus />
        </IconButton>
        <Button
          size="sm"
          variant="quiet"
          aria-label="Reset preview zoom"
          onClick={() => setIndex(initial)}
        >
          {zoomSteps[index]}%
        </Button>
        <IconButton
          size="sm"
          label="Zoom in on preview"
          disabled={index === zoomSteps.length - 1}
          onClick={() =>
            setIndex((old) => Math.min(zoomSteps.length - 1, old + 1))
          }
        >
          <Plus />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-clip">
        <iframe
          key={reloadKey}
          title={name}
          sandbox=""
          referrerPolicy="no-referrer"
          className="block origin-top-left border-0"
          style={{
            width: 100 / factor + "%",
            height: 100 / factor + "%",
            transform: "scale(" + factor + ")",
          }}
          srcDoc={source}
        />
      </div>
    </>
  );
}
