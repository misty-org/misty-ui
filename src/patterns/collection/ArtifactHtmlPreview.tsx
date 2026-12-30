import { Download, History, Maximize2, RotateCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
} from "../../overlays/DropdownMenu";
import { MenuCheckItem } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { notify } from "../../feedback/Notices";
import { WorkspaceHtmlPreview } from "../../navigation/workspaces/WorkspaceHtmlPreview";
import { resolveHtmlEntry } from "../../navigation/workspaces/workspace_html_document";

type Mode = "preview" | "source";
const options = [
  { value: "preview", label: "Preview" },
  { value: "source", label: "Source" },
] as const;
const timeout = 20_000;

function SandboxFrame({
  name,
  text,
  interactive,
  onInteractiveChange,
  reloadKey,
}: {
  name: string;
  text: string;
  interactive: boolean;
  onInteractiveChange(next: boolean): void;
  reloadKey: number;
}) {
  const [state, setState] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );
  useEffect(() => {
    setState("loading");
  }, [interactive, reloadKey, text]);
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
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onLoadCapture={(event) => {
        if (event.target instanceof HTMLIFrameElement) setState("ready");
      }}
      onErrorCapture={() => setState("unavailable")}
    >
      <WorkspaceHtmlPreview
        name={name}
        text={text}
        reloadKey={reloadKey}
        interactive={interactive}
        onInteractiveChange={onInteractiveChange}
      />
    </div>
  );
}

export interface ArtifactHtmlVersionOption {
  version: number;
  label?: string;
}

export function ArtifactHtmlPreview({
  name,
  text,
  defaultInteractive = true,
  versions,
  selectedVersion,
  onSelectVersion,
  onExportZip,
  tall = false,
}: {
  name: string;
  text: string;
  defaultInteractive?: boolean;
  versions?: readonly ArtifactHtmlVersionOption[];
  selectedVersion?: number;
  onSelectVersion?(version: number): void;
  onExportZip?(files: Record<string, string>, baseName: string): void | Promise<void>;
  tall?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("preview");
  const [interactive, setInteractive] = useState(defaultInteractive);
  const [reloadKey, setReloadKey] = useState(0);
  const [large, expand] = useState(false);
  const resolved = useMemo(() => resolveHtmlEntry(text), [text]);
  const fileNames = useMemo(() => Object.keys(resolved.files), [resolved.files]);
  const [sourceFile, setSourceFile] = useState(resolved.entry);
  const shownSource = resolved.files[sourceFile] ?? resolved.files[resolved.entry] ?? text;

  const handleDownload = async () => {
    const base = name.replace(/\.(html?|json)$/i, "") || "artifact";
    if (onExportZip) {
      await onExportZip(resolved.files, base);
      return;
    }
    try {
      const blob = new Blob([resolved.html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.html`;
      a.rel = "noopener";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
    } catch {
      notify({ message: "Could not download HTML artifact.", tone: "error" });
    }
  };

  const body = (
    <>
      <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-1.5">
        <ChoiceGroup
          label="Artifact view"
          options={options}
          value={mode}
          onChange={setMode}
          fill
          size="sm"
        />
        {versions && versions.length > 1 && onSelectVersion ? (
          <DropdownMenu>
            <MenuTrigger
              icon={History}
              label="Artifact version"
              value={`v${selectedVersion ?? versions[0]!.version}`}
            />
            <DropdownMenuContent align="end" className="max-h-60 overflow-y-auto">
              {versions.map((item) => (
                <MenuCheckItem
                  key={item.version}
                  label={item.label ?? `Version ${item.version}`}
                  checked={item.version === selectedVersion}
                  closeOnSelect
                  onCheckedChange={() => onSelectVersion(item.version)}
                />
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {mode === "source" && fileNames.length > 1 ? (
          <DropdownMenu>
            <MenuTrigger label="Bundle file" value={sourceFile} />
            <DropdownMenuContent align="end">
              {fileNames.map((file) => (
                <MenuCheckItem
                  key={file}
                  label={file}
                  checked={file === sourceFile}
                  closeOnSelect
                  onCheckedChange={() => setSourceFile(file)}
                />
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {mode === "preview" ? (
          <IconButton
            size="sm"
            label="Reload preview"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RotateCw />
          </IconButton>
        ) : null}
        <IconButton
          size="sm"
          label={onExportZip ? "Export ZIP bundle" : "Download HTML"}
          onClick={() => void handleDownload()}
        >
          <Download />
        </IconButton>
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
          {shownSource}
        </CodeText>
      ) : (
        <SandboxFrame
          name={name}
          text={text}
          interactive={interactive}
          onInteractiveChange={setInteractive}
          reloadKey={reloadKey}
        />
      )}
    </>
  );
  if (!large)
    return (
      <div
        className={`flex ${tall ? "h-[62vh] min-h-96" : "h-80"} min-w-0 shrink-0 flex-col gap-2`}
      >
        {body}
      </div>
    );
  return (
    <Dialog open onOpenChange={expand}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>{name}</DialogTitle>
          <DialogDescription>
            {interactive
              ? "Interactive sandboxed HTML artifact"
              : "Static read-only HTML artifact"}
          </DialogDescription>
        </DialogHeader>
        <div className="flex h-[70dvh] min-h-0 min-w-0 flex-col gap-2">
          {body}
        </div>
      </DialogContent>
    </Dialog>
  );
}
