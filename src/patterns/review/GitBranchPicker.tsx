// Adapted from Orca's source-control/branches/BranchPicker.tsx. MIT, see NOTICE.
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
  branchPickerRows,
  type BranchPickerRow,
} from "./source-control/branches/branch-picker-rows";
import type { BranchSwitchTarget } from "./source-control/branches/branch-switch-target";

export interface GitBranchCatalog {
  current: string | null;
  /** Full remote-tracking ref of the current local branch, when configured. */
  upstream?: string | null;
  head: string;
  branches: {
    name: string;
    localName: string;
    remote: boolean;
    occupied: boolean;
    oid: string;
    committedAt?: number | null;
  }[];
}
export type GitBranchChange = BranchSwitchTarget & {
  current: string | null;
  head: string;
  targetOid?: string;
};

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
  const index = useMemo(() => {
    const local: BranchPickerRow[] = [];
    const names = new Set<string>();
    const refDetails: { refName: string; localBranchName: string }[] = [];
    for (const item of catalog?.branches ?? []) {
      if (item.remote) {
        refDetails.push({
          refName: "refs/remotes/" + item.name,
          localBranchName: item.localName,
        });
      } else {
        names.add(item.name);
        const row: BranchPickerRow = {
          label: item.name,
          target: { kind: "local", name: item.name },
          current: item.name === catalog?.current,
          occupied: item.occupied,
        };
        if (row.current) local.unshift(row);
        else local.push(row);
      }
    }
    return { local, names, refDetails };
  }, [catalog]);
  const rows = branchPickerRows(
    index.local,
    index.names,
    { refDetails: index.refDetails },
    query,
  );
  const pick = (row: BranchPickerRow) => {
    if (!open || disabled || !catalog || row.occupied || row.current) return;
    const { kind, name } = row.target;
    const found = catalog.branches.find(
      (item) => item.name === name && item.remote === (kind === "remote"),
    );
    if (kind !== "new" && !found) return;
    setOpen(false);
    onPick({
      ...row.target,
      current: catalog.current,
      head: catalog.head,
      targetOid: kind === "new" ? undefined : found?.oid,
    });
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
                      label={
                        row.target.kind === "new"
                          ? "Create and switch to " + row.label
                          : row.label
                      }
                      checked={!!row.current}
                      disabled={disabled || row.occupied || row.current}
                      description={
                        row.occupied
                          ? "In another worktree"
                          : row.target.kind === "remote"
                            ? "Track remote branch"
                            : row.current
                              ? "Current branch"
                              : undefined
                      }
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
