// Adapted from Orca's TabBar Open Markdown action and quick-open, MIT © 2026 Lovecast Inc.
import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../overlays/Command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { PaneLoading } from "../../feedback/PaneLoading";
import { Text } from "../../display/Text";
import type { WorkspaceFileSearch } from "./WorkspaceFileSearch";

export function WorkspaceMarkdownDialog({
  source,
  close,
}: {
  source: WorkspaceFileSearch;
  close(): void;
}) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{
    source: WorkspaceFileSearch;
    match?: (query: string) => string[];
  }>();
  useEffect(() => {
    if (!source.markdown) return;
    let live = true;
    void source.markdown().then(
      (match) => {
        if (live) setResult({ source, match });
      },
      () => {
        if (live) setResult({ source });
      },
    );
    return () => {
      live = false;
    };
  }, [source]);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Open Markdown</DialogTitle>
        </DialogHeader>
        <Command label="Markdown files" shouldFilter={false}>
          <CommandInput
            aria-label="Find Markdown"
            placeholder="Search Markdown files"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {result?.source !== source ? (
              <PaneLoading inline label="Read Markdown files" />
            ) : !result.match ? (
              <Text tone="muted">
                Couldn’t read this workspace. Reopen the file picker to try
                again.
              </Text>
            ) : (
              <>
                <CommandEmpty>
                  No matching Markdown files in this workspace
                </CommandEmpty>
                {result.match(query).map((relative) => {
                  const name = relative.split("/").at(-1)!;
                  return (
                    <CommandItem
                      key={relative}
                      value={relative}
                      icon={<FileText />}
                      label={name}
                      description={relative === name ? undefined : relative}
                      onSelect={() => {
                        close();
                        source.onOpen(relative);
                      }}
                    />
                  );
                })}
              </>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
