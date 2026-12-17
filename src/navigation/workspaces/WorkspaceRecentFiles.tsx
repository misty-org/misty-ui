// Adapted from Orca file-actions/quick-open. Copyright (c) 2026 Lovecast Inc. MIT.
import { History } from "lucide-react";
import { useState, useEffect, type ReactElement } from "react";
import { Text } from "../../display/Text";
import { Button } from "../../controls/Button";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../../overlays/Command";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { Popover, PopoverContent } from "../../overlays/Popover";

interface RecentTarget {
  relative: string;
  line?: number;
  column?: number;
}

export interface WorkspaceRecentFilesProps {
  load(): Promise<string[]>;
  match(query: string, files: string[]): RecentTarget[];
  onOpen(target: RecentTarget): void;
  fileIcon(name: string): ReactElement;
  onClear(): void;
}

export function WorkspaceRecentFiles({
  load,
  match,
  onOpen,
  fileIcon,
  onClear,
}: WorkspaceRecentFilesProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [files, setFiles] = useState<string[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void load().then(
      (result) => {
        if (active) setFiles(result);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [load, open]);
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setQuery("");
          setFiles(undefined);
          setFailed(false);
        }
        setOpen(next);
      }}
    >
      <MenuTrigger
        kind="popover"
        iconOnly
        label="Recent files"
        icon={History}
        size="sm"
      />
      <PopoverContent align="end" kind="flush" size="lg">
        <Command label="Recent workspace files" shouldFilter={false}>
          <CommandInput
            aria-label="Search recent files"
            placeholder="Search files or jump to file:line"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {failed ? (
              <div className="p-3">
                <Text size="meta" tone="muted" wrap>
                  Couldn’t verify recent files. Check the linked folder and try
                  again.
                </Text>
              </div>
            ) : !files ? (
              <PaneLoading inline label="Read recent files" />
            ) : (
              <>
                <CommandEmpty>
                  {files.length
                    ? "No matching recent files"
                    : "No recent files in this workspace"}
                </CommandEmpty>
                <CommandGroup>
                  {match(query, files).map((target) => {
                    const name = target.relative.split("/").pop()!;
                    return (
                      <CommandItem
                        key={target.relative}
                        value={target.relative}
                        icon={fileIcon(name)}
                        label={name}
                        description={
                          target.relative === name ? undefined : target.relative
                        }
                        onSelect={() => {
                          setOpen(false);
                          onOpen(target);
                        }}
                      />
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
        <div className="flex justify-end p-1">
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              setOpen(false);
              onClear();
            }}
          >
            Clear recent files
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
