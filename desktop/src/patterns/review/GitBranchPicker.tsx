import { useEffect, useMemo, useState } from "react";
import { GitBranch } from "lucide-react";
import { CopyButton } from "../../controls/CopyButton";
import { Text } from "../../display/Text";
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
import {
  branchChange,
  branchIndex,
  branchRowText,
  branchRows,
  type GitBranchCatalog,
  type GitBranchChange,
} from "@misty-ui/shared/patterns/review/branchCatalog";
import type { BranchPickerRow } from "@misty-ui/shared/patterns/review/source-control/branches/branch-picker-rows";

export type { GitBranchCatalog, GitBranchChange };

/** A lazy, searchable list of local and already fetched remote refs. */
export function GitBranchPicker({
  branch,
  disabled,
  load,
  onPick,
}: {
  branch: string;
  disabled?: boolean;
  load(): Promise<GitBranchCatalog>;
  onPick(target: GitBranchChange): void;
}) {
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState<GitBranchCatalog>();
  const [error, setError] = useState<string>();
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (!open) return;
    let alive = true;
    void load()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((cause) => {
        if (alive)
          setError(
            (cause instanceof Error
              ? cause.message
              : typeof cause === "string"
                ? cause
                : "") || "Couldn’t read branches.",
          );
      });
    return () => {
      alive = false;
    };
  }, [open, load]);
  const index = useMemo(() => branchIndex(catalog), [catalog]);
  const rows = branchRows(index, query);
  const pick = (row: BranchPickerRow) => {
    const change = open && !disabled && catalog && branchChange(catalog, row);
    if (!change) return;
    setOpen(false);
    onPick(change);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        if (value) {
          setQuery("");
          setCatalog(undefined);
          setError(undefined);
        }
        setOpen(value);
      }}
    >
      <MenuTrigger
        kind="popover"
        shrink
        label="Switch branch"
        icon={GitBranch}
        value={branch}
        disabled={disabled}
        className="min-w-0"
      />
      <PopoverContent align="start" kind="flush" size="lg">
        <Command label="Branches" shouldFilter={false}>
          <div className="flex min-w-0 items-center gap-1 pr-1">
            <div className="min-w-0 flex-1">
              <CommandInput
                aria-label="Find or create branch"
                placeholder="Find or create branch"
                value={query}
                onValueChange={setQuery}
              />
            </div>
            {catalog?.current && (
              <CopyButton
                size="sm"
                label="Copy branch name"
                value={catalog.current}
              />
            )}
          </div>
          <CommandList>
            {error ? (
              <div className="p-3">
                <Text tone="danger" size="meta" wrap>
                  {error}
                </Text>
              </div>
            ) : !catalog ? (
              <PaneLoading inline label="Reading branches" />
            ) : (
              <>
                <CommandEmpty>No matching branches</CommandEmpty>
                <CommandGroup>
                  {rows.map((row) => (
                    <CommandItem
                      key={row.target.kind + ":" + row.label}
                      value={row.target.kind + ":" + row.label}
                      {...branchRowText(row)}
                      checked={!!row.current}
                      disabled={disabled || row.occupied || row.current}
                      onSelect={() => pick(row)}
                    />
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
