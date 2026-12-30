import { useMemo, useState } from "react";
import { Minus, Plus, Shield, Zap } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import {
  interactiveHtmlDocument,
  workspaceHtmlDocument,
} from "./workspace_html_document";

const zoomSteps = [
  25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400, 500,
];
const initial = zoomSteps.indexOf(100);

export function WorkspaceHtmlPreview({
  name,
  text,
  reloadKey,
  interactive = false,
  onInteractiveChange,
}: {
  name: string;
  text: string;
  reloadKey: number;
  interactive?: boolean;
  onInteractiveChange?(next: boolean): void;
}) {
  const [index, setIndex] = useState(initial);
  const factor = zoomSteps[index] / 100;
  const source = useMemo(
    () =>
      interactive ? interactiveHtmlDocument(text) : workspaceHtmlDocument(text),
    [interactive, text],
  );
  if (!source) {
    return (
      <Text wrap tone="muted" className="p-3" role="status">
        This document is too large or complex to preview (10 MB max). Open
        Source to continue editing.
      </Text>
    );
  }
  return (
    <>
      <div className="flex min-w-0 flex-none items-center gap-1 border-b px-2 py-1">
        <Text size="caption" tone="muted" className="flex-1" wrap>
          {interactive
            ? "Interactive sandbox. Network requests and host access are blocked."
            : "Static preview. Scripts and linked resources are blocked."}
        </Text>
        {onInteractiveChange ? (
          <Button
            size="sm"
            variant="quiet"
            icon={interactive ? Zap : Shield}
            onClick={() => onInteractiveChange(!interactive)}
          >
            {interactive ? "Interactive" : "Static"}
          </Button>
        ) : null}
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
          key={`${reloadKey}:${interactive ? "live" : "static"}`}
          title={name}
          sandbox={interactive ? "allow-scripts allow-forms" : ""}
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
