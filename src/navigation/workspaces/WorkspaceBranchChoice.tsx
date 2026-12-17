// Adapted from Orca new-workspace/branch-selection/ComposerBaseRefPicker,
// ComposerBranchChoice and repo/CreateFromPicker. MIT, Copyright (c) 2026 Lovecast Inc.
import { GitBranch } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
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
import type { GitBranchCatalog } from "../../patterns/review/GitBranchPicker";
import {
  createBranchOptions,
  type ComposerRefMode,
} from "./composer_branch_refs";

interface RefPickerProps {
  mode: ComposerRefMode;
  disabled?: boolean;
  value: string;
  onChange(value: string): void;
  load(): Promise<GitBranchCatalog>;
  allowed(value: string, mode: ComposerRefMode): boolean;
}

function ComposerBaseRefPicker({
  mode,
  value,
  onChange,
  load,
  disabled,
  allowed,
}: RefPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<GitBranchCatalog>();
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void load().then(
      (next) => {
        if (active) setCatalog(next);
      },
      () => {
        if (active) setError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [load, open]);
  const options = useMemo(
    () => (catalog ? createBranchOptions(catalog, mode) : []),
    [catalog, mode],
  );
  const search = query.trim().toLowerCase();
  const matches = options.filter((row) =>
    row.label.toLowerCase().includes(search),
  );
  const label =
    mode === "base" ? "Choose starting branch" : "Choose existing branch";
  function select(next: string) {
    if (disabled) return;
    onChange(next);
    setOpen(false);
  }
  return (
    <Popover
      open={open}
      onOpenChange={(shown) => {
        if (shown) {
          setQuery("");
          setCatalog(undefined);
          setError(false);
        }
        setOpen(shown);
      }}
    >
      <MenuTrigger
        kind="popover"
        iconOnly
        label={label}
        icon={GitBranch}
        disabled={disabled}
      />
      <PopoverContent
        align="end"
        kind="flush"
        size="lg"
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <Command label={label} shouldFilter={false}>
          <CommandInput
            aria-label="Search repository branches"
            placeholder="Search branches"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {error ? (
              <div className="p-3">
                <Text size="meta" tone="muted" wrap>
                  Couldn’t read branches. Enter a reference by hand or reopen to
                  retry.
                </Text>
              </div>
            ) : !catalog ? (
              <PaneLoading inline label="Read branches" />
            ) : (
              <>
                <CommandEmpty>No matching branches</CommandEmpty>
                <CommandGroup>
                  {mode === "base" && !search && (
                    <CommandItem
                      value="default"
                      label="HEAD"
                      description={catalog.current || "Current commit"}
                      checked={!value || value === "HEAD"}
                      onSelect={() => select("")}
                    />
                  )}
                  {matches.slice(0, 100).map((row) => {
                    const supported = allowed(row.value, mode);
                    return (
                      <CommandItem
                        key={row.ref}
                        value={row.ref}
                        label={row.label}
                        checked={value === row.value}
                        description={
                          supported ? row.detail : "Unsupported reference"
                        }
                        disabled={disabled || row.occupied || !supported}
                        onSelect={() => select(row.value)}
                      />
                    );
                  })}
                </CommandGroup>
                {matches.length > 100 && (
                  <Text size="meta" tone="muted" className="px-2 py-1" wrap>
                    Showing the first 100. Type to narrow the list.
                  </Text>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function WorkspaceBranchChoice(props: RefPickerProps) {
  const base = props.mode === "base";
  return (
    <div className="flex min-w-0 items-end gap-1">
      <Field
        label={base ? "Start from" : "Existing branch name"}
        className="min-w-0 flex-1"
      >
        <Input
          disabled={props.disabled}
          maxLength={base ? 160 : 101}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          placeholder={base ? "HEAD" : "feature-name"}
        />
      </Field>
      <ComposerBaseRefPicker {...props} />
    </div>
  );
}
