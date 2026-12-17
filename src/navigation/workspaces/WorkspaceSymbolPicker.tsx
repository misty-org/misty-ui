// Adapted from Orca file-actions/quick-open/use-quick-open-workspace-symbols.
// MIT, Copyright (c) 2026 Lovecast Inc.
import { useRef } from "react";
import { CodeXml, Braces, Box, Variable, TextQuote } from "lucide-react";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from "../../overlays/Command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
} from "../../overlays/Dialog";

export type WorkspaceSymbolAction =
  "workspace" | "outline" | "definition" | "references";
interface SymbolTarget {
  relative: string;
  column: number;
  line: number;
  name: string;
  kind: string;
  excerpt: string;
}
const iconForKind = (kind: string) => {
  switch (kind) {
    case "class":
    case "interface":
    case "struct":
      return Box;
    case "method":
    case "function":
      return Braces;
    case "variable":
    case "constant":
      return Variable;
    case "reference":
      return TextQuote;
    default:
      return CodeXml;
  }
};
export interface WorkspaceSymbolPickerProps {
  action: WorkspaceSymbolAction;
  name: string;
  query: string;
  results?: readonly SymbolTarget[];
  error?: string;
  onChange(query: string): void;
  onSelect(target: SymbolTarget): void;
  onClose(): void;
  onFocus(): void;
}
/** Searches the open file or authorized workspace for symbols, definitions and references. */
export function WorkspaceSymbolPicker({
  action,
  name,
  query,
  results,
  error,
  onChange,
  onSelect,
  onClose,
  onFocus,
}: WorkspaceSymbolPickerProps) {
  const field = useRef<HTMLInputElement>(null);
  const title = {
    outline: "Go to symbol in file",
    workspace: "Go to symbol in workspace",
    definition: "Definitions of " + name,
    references: "References to " + name,
  }[action];
  const lookup = action === "workspace";
  const filter = query.trim().toLowerCase();
  const visible = results?.filter(
    (hit) =>
      lookup ||
      !filter ||
      [hit.name, hit.relative, hit.kind, hit.excerpt].some((text) =>
        text.toLowerCase().includes(filter),
      ),
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        tone="page"
        placement="top"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          field.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle className="min-w-0 break-all">{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Command loop shouldFilter={false} label={title}>
            <CommandInput
              ref={field}
              aria-label={
                lookup ? "Search workspace symbols" : "Filter symbols"
              }
              value={query}
              onValueChange={onChange}
              maxLength={256}
              autoComplete="off"
              spellCheck={false}
              placeholder={
                lookup
                  ? "Search symbols by name"
                  : "Filter by name, path or code"
              }
            />
            <CommandList>
              {error ? (
                <Text
                  role="alert"
                  className="block p-3"
                  size="meta"
                  tone="removed"
                  wrap
                >
                  {error}
                </Text>
              ) : lookup && filter.length < 2 ? (
                <Text className="block p-3" size="meta" tone="muted">
                  Enter at least two characters.
                </Text>
              ) : !visible ? (
                <PaneLoading label="Find symbols" inline />
              ) : !visible.length ? (
                <Text
                  className="block p-3"
                  role="status"
                  size="meta"
                  tone="muted"
                >
                  {filter
                    ? "No matching symbols"
                    : action === "references"
                      ? "No references found"
                      : action === "definition"
                        ? "No definition found"
                        : "No symbols in this file"}
                </Text>
              ) : (
                <CommandGroup>
                  {visible.map((hit) => {
                    const location =
                      hit.relative + ":" + hit.line + ":" + hit.column;
                    return (
                      <CommandItem
                        key={location}
                        value={location}
                        label={
                          action === "references"
                            ? hit.excerpt || hit.name
                            : hit.name
                        }
                        description={hit.kind + " in " + location}
                        icon={iconForKind(hit.kind)}
                        onSelect={() => onSelect(hit)}
                      />
                    );
                  })}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
