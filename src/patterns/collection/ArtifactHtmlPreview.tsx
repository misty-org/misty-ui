// Orca 298e0587 components/artifacts/ArtifactPreview and ArtifactDetailDrawer,
// adapted to the existing static Workbench document. MIT © 2026 Lovecast Inc.
import { Maximize2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { CodeText } from "../../display/CodeBlock";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../overlays/Dialog";
import { WorkspaceHtmlPreview } from "../../navigation/workspaces/WorkspaceHtmlPreview";

type Mode = "preview" | "source";
const options = [
  { value: "preview", label: "Preview" },
  { value: "source", label: "Source" },
] as const;
const timeout = 20_000;

function StaticFrame({ name, text }: { name: string; text: string }) {
  const [state, setState] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );
  useEffect(() => {
    if (state !== "loading") return;
    const id = setTimeout(() => setState("unavailable"), timeout);
    return () => clearTimeout(id);
  }, [state]);
  if (state === "unavailable")
    return (
      <Text wrap tone="muted" role="status" className="p-3">
        The preview couldn’t open. Choose Source to read the file.
      </Text>
    );
  // Only sanitized srcdoc crosses this boundary. Never supply a blob URL,
  // a share URL, frame privileges, a bridge, or a native browser partition.
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onLoadCapture={(event) => {
        if (event.target instanceof HTMLIFrameElement) setState("ready");
      }}
      onErrorCapture={() => setState("unavailable")}
    >
      <WorkspaceHtmlPreview name={name} text={text} reloadKey={0} />
    </div>
  );
}

export function ArtifactHtmlPreview({
  name,
  text,
}: {
  name: string;
  text: string;
}) {
  const [mode, setMode] = useState<Mode>("preview");
  const [large, expand] = useState(false);
  const body = (
    <>
      <div className="flex min-w-0 shrink-0 items-center gap-2">
        <ChoiceGroup
          label="Artifact view"
          options={options}
          value={mode}
          onChange={setMode}
          fill
          size="sm"
        />
        {!large && (
          <IconButton
            size="sm"
            label="Expand artifact"
            onClick={() => expand(true)}
          >
            <Maximize2 />
          </IconButton>
        )}
      </div>
      {mode === "source" ? (
        <CodeText className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words">
          {text}
        </CodeText>
      ) : (
        <StaticFrame name={name} text={text} />
      )}
    </>
  );
  if (!large)
    return (
      <div className="flex h-80 min-w-0 shrink-0 flex-col gap-2">{body}</div>
    );
  return (
    <Dialog open onOpenChange={expand}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>Read-only HTML artifact</DialogDescription>
        </DialogHeader>
        <div className="flex h-[65dvh] min-h-0 min-w-0 flex-col gap-2">
          {body}
        </div>
      </DialogContent>
    </Dialog>
  );
}
