// Adapted from Orca's editor navigation and find actions for Misty's CodeMirror surface.
// MIT, Copyright (c) 2026 Lovecast Inc.
import "./workspace_document_links.css";
import {
  ArrowLeft,
  FileSymlink,
  ClipboardCopy,
  FileDiff,
  Link2,
  FolderSearch,
  Braces,
  BookOpen,
  ListTree,
  ScanSearch,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ListChecks,
  MessageSquarePlus,
  LocateFixed,
  MoreHorizontal,
  Replace,
  Search,
  TextSelect,
} from "lucide-react";
import type { WorkspaceSymbolAction } from "./WorkspaceSymbolPicker";
import { useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { Popover, PopoverAnchor, PopoverContent } from "../../overlays/Popover";

export function WorkspaceCursorHistory({
  canBack,
  canForward,
  onNavigate,
}: {
  canBack: boolean;
  canForward: boolean;
  onNavigate(direction: "back" | "forward"): void;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <IconButton
        label="Previous editor location"
        disabled={!canBack}
        onClick={() => onNavigate("back")}
      >
        <ArrowLeft />
      </IconButton>
      <IconButton
        label="Next editor location"
        disabled={!canForward}
        onClick={() => onNavigate("forward")}
      >
        <ArrowRight />
      </IconButton>
    </div>
  );
}

export type WorkspaceEditorCommand =
  | "insert-document"
  | "open-document"
  | "copy-context"
  | "copy-location"
  | "changes"
  | "review-note"
  | "find-workspace"
  | "find"
  | "replace"
  | "select-next"
  | "select-all"
  | "fold"
  | "unfold"
  | "fold-all"
  | "unfold-all";

export interface WorkspaceEditorToolsProps {
  line: number;
  column: number;
  lines: number;
  readOnly: boolean;
  finding: boolean;
  workspace?: {
    copy: boolean;
    search: boolean;
    changed: boolean;
    reviewNote?: boolean;
    documentLinks?: boolean;
    mac: boolean;
  };
  onSymbol?(action: WorkspaceSymbolAction): void;
  onAction(command: WorkspaceEditorCommand): void;
  onJump(line: number, column: number): void;
  onFocus(): void;
}

export function WorkspaceEditorTools({
  line,
  column,
  lines,
  readOnly,
  finding,
  workspace,
  onAction,
  onSymbol,
  onJump,
  onFocus,
}: WorkspaceEditorToolsProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const deferred = useRef<(() => void) | null>(null);
  const match = /^(\d+)(?::(\d+))?$/.exec(query.trim());
  const row = Number(match?.[1]);
  const col = Number(match?.[2] ?? 1);
  const valid =
    Number.isSafeInteger(row) &&
    row >= 1 &&
    row <= lines &&
    Number.isSafeInteger(col) &&
    col >= 1;
  const show = () => {
    setQuery(line + ":" + column);
    setOpen(true);
  };
  const go = () => {
    if (!valid) return;
    setOpen(false);
    onJump(row, col);
  };
  function choose(action: WorkspaceEditorCommand | "location") {
    return () => {
      deferred.current = () =>
        action === "location" ? show() : onAction(action);
    };
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div className="flex shrink-0 items-center gap-1">
          <div className="hidden @[28rem]/file-header:flex">
            <Button
              variant="quiet"
              aria-label="Go to line and column"
              onClick={show}
            >
              {line}:{column}
            </Button>
          </div>
          {onSymbol && (
            <div className="hidden @[36rem]/file-header:flex">
              <IconButton
                label="Go to symbol in file"
                onClick={() => onSymbol("outline")}
              >
                <ListTree />
              </IconButton>
            </div>
          )}
          <div className="hidden @[22rem]/file-header:flex">
            <IconButton
              label="Find in file"
              aria-pressed={finding}
              onClick={() => onAction("find")}
            >
              <Search />
            </IconButton>
          </div>
          {workspace?.reviewNote && !readOnly && (
            <div className="hidden @[42rem]/file-header:flex">
              <IconButton
                label="Add review note"
                onClick={() => onAction("review-note")}
              >
                <MessageSquarePlus />
              </IconButton>
            </div>
          )}
          <DropdownMenu>
            <MenuTrigger
              iconOnly
              label="Editor commands"
              icon={MoreHorizontal}
            />
            <DropdownMenuContent
              align="end"
              onCloseAutoFocus={(event) => {
                const selected = deferred.current;
                deferred.current = null;
                if (!selected) return;
                event.preventDefault();
                selected();
              }}
            >
              <MenuItem
                label="Find in file"
                icon={Search}
                onSelect={choose("find")}
              />
              <MenuItem
                label="Find and replace"
                icon={Replace}
                disabled={readOnly}
                onSelect={choose("replace")}
              />
              {workspace?.search && (
                <MenuItem
                  label="Find in workspace"
                  icon={FolderSearch}
                  onSelect={choose("find-workspace")}
                />
              )}
              <MenuItem
                label="Go to line and column"
                icon={LocateFixed}
                onSelect={choose("location")}
              />
              {onSymbol && (
                <>
                  <MenuSeparator />
                  <MenuItem
                    label="Go to symbol in file"
                    icon={ListTree}
                    onSelect={() => {
                      deferred.current = () => onSymbol("outline");
                    }}
                  />
                  <MenuItem
                    label="Go to symbol in workspace"
                    icon={ScanSearch}
                    onSelect={() => {
                      deferred.current = () => onSymbol("workspace");
                    }}
                  />
                  <MenuItem
                    label="Go to definition"
                    icon={Braces}
                    onSelect={() => {
                      deferred.current = () => onSymbol("definition");
                    }}
                  />
                  <MenuItem
                    label="Find references"
                    icon={BookOpen}
                    onSelect={() => {
                      deferred.current = () => onSymbol("references");
                    }}
                  />
                </>
              )}
              {workspace && (
                <>
                  <MenuSeparator />
                  {workspace.documentLinks && (
                    <>
                      <MenuItem
                        label="Insert document link"
                        icon={Link2}
                        disabled={readOnly}
                        onSelect={choose("insert-document")}
                      />
                      <MenuItem
                        label="Open document link"
                        icon={FileSymlink}
                        onSelect={choose("open-document")}
                      />
                    </>
                  )}
                  {workspace.copy && (
                    <>
                      <MenuItem
                        label="Copy context"
                        aria-label="Copy context"
                        shortcut={workspace.mac ? "⌘⌥C" : "Ctrl+Alt+C"}
                        icon={ClipboardCopy}
                        onSelect={choose("copy-context")}
                      />
                      <MenuItem
                        label="Copy path and line"
                        icon={Link2}
                        onSelect={choose("copy-location")}
                      />
                    </>
                  )}
                  {workspace.reviewNote && !readOnly && (
                    <MenuItem
                      label="Add review note"
                      aria-label="Add review note"
                      shortcut="F8"
                      icon={MessageSquarePlus}
                      onSelect={choose("review-note")}
                    />
                  )}
                  {!readOnly && (
                    <MenuItem
                      label="Review unsaved changes"
                      aria-label="Review unsaved changes"
                      disabled={!workspace.changed}
                      shortcut="F7"
                      icon={FileDiff}
                      onSelect={choose("changes")}
                    />
                  )}
                </>
              )}
              <MenuSeparator />
              <MenuItem
                label="Select next occurrence"
                icon={TextSelect}
                onSelect={choose("select-next")}
              />
              <MenuItem
                label="Select all occurrences"
                icon={ListChecks}
                onSelect={choose("select-all")}
              />
              <MenuSeparator />
              <MenuItem
                label="Fold region"
                icon={ChevronRight}
                onSelect={choose("fold")}
              />
              <MenuItem
                label="Unfold region"
                icon={ChevronDown}
                onSelect={choose("unfold")}
              />
              <MenuItem
                label="Fold all"
                icon={ChevronsDownUp}
                onSelect={choose("fold-all")}
              />
              <MenuItem
                label="Unfold all"
                icon={ChevronsUpDown}
                onSelect={choose("unfold-all")}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="end"
        size="sm"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          field.current?.focus();
          field.current?.select();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onFocus();
        }}
      >
        <div className="flex flex-col gap-2">
          <Text size="control" weight="medium">
            Go to line and column
          </Text>
          <div className="flex min-w-0 items-center gap-2">
            <Input
              ref={field}
              aria-label="Line and optional column"
              value={query}
              className="min-w-0 flex-1"
              placeholder="Line or line:column"
              autoComplete="off"
              aria-invalid={!valid}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.key !== "Enter")
                  return;
                event.stopPropagation();
                event.preventDefault();
                go();
              }}
            />
            <Button disabled={!valid} onClick={go}>
              Go
            </Button>
          </div>
          <Text size="meta" tone={valid ? "muted" : "removed"} wrap>
            {valid
              ? "Choose a line from 1 to " + lines + "."
              : "Enter a line from 1 to " +
                lines +
                " and an optional positive column."}
          </Text>
        </div>
      </PopoverContent>
    </Popover>
  );
}
