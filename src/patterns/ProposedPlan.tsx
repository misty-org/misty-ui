// Adapted from T3 Code apps/web/src/components/chat/ProposedPlanCard.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc.
import { Copy, Download, Ellipsis, Save } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "../controls/Button";
import { Badge } from "../display/Badge";
import { notify } from "../feedback/Notices";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import { MenuItem } from "../overlays/MenuItem";
import { RenameItemDialog } from "./RenameItemDialog";
import { IconButton } from "../controls/IconButton";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";

type PlanExportProps = {
  markdown: string;
  onDownload: () => void;
  filename?: string;
  onSave?: (filename: string) => Promise<void>;
};

export function PlanExportActions({
  markdown,
  onDownload,
  filename,
  onSave,
}: PlanExportProps) {
  const [saving, setSaving] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown.trimEnd() + "\n");
      notify({ message: "Plan copied." });
    } catch {
      notify({ tone: "error", message: "Couldn't copy the plan." });
    }
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label="Plan actions" size="sm" variant="secondary">
            <Ellipsis />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <MenuItem
            label="Copy to clipboard"
            icon={Copy}
            onSelect={() => void copy()}
          />
          <MenuItem
            label="Download as Markdown"
            icon={Download}
            onSelect={onDownload}
          />
          {onSave && (
            <MenuItem
              label="Save to workspace"
              icon={Save}
              onSelect={() => setSaving(true)}
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {saving && onSave && (
        <RenameItemDialog
          title="Save plan to workspace"
          fieldLabel="Markdown filename"
          initialName={filename || "plan.md"}
          onClose={() => setSaving(false)}
          onConfirm={async (name) => {
            await onSave(name);
            notify({ message: "Plan saved to workspace." });
          }}
        />
      )}
    </>
  );
}

/** Keep approval controls outside the clipped preview and the scrolling document. */
export function ProposedPlan({
  title,
  status,
  markdown,
  renderMarkdown,
  buildPreview,
  onDownload,
  filename,
  onSave,
  onQuote,
  children,
}: {
  title: string;
  status?: string;
  renderMarkdown: (markdown: string) => ReactNode;
  buildPreview: (markdown: string, options: { maxLines: number }) => string;
  onQuote?: (quote: string) => void;
  children?: ReactNode;
} & PlanExportProps) {
  const [expanded, setExpanded] = useState(true);
  const [quote, setQuote] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const canCollapse =
    markdown.length > 900 || markdown.split(/\r\n?|\n/).length > 20;
  const collapsed = canCollapse && !expanded;
  const select = () => {
    const node = body.current;
    const selection = node?.ownerDocument.getSelection();
    setQuote(
      node &&
        selection?.rangeCount &&
        node.contains(selection.getRangeAt(0).commonAncestorContainer)
        ? selection.toString().trim()
        : "",
    );
  };
  return (
    <Surface
      as="section"
      tone="faint"
      radius="xl"
      className="grid min-w-0 gap-4 rounded-2xl border border-charcoal-border/80 bg-charcoal-card/70 p-4 sm:p-5"
      aria-label="Plan"
    >
      <header className="flex min-w-0 items-center gap-2">
        {title !== "Plan" && <Badge variant="secondary">Plan</Badge>}
        <Text
          as="h3"
          size="meta"
          weight="medium"
          tone="default"
          className="min-w-0 flex-1 truncate"
        >
          {title}
        </Text>
        {status && (
          <Text bare size="caption" tone="muted" className="shrink-0">
            {status}
          </Text>
        )}
        {markdown.trim() && (
          <PlanExportActions
            markdown={markdown}
            onDownload={onDownload}
            filename={filename}
            onSave={onSave}
          />
        )}
      </header>
      <div
        ref={body}
        className="max-h-105 overflow-auto"
        onMouseUp={onQuote ? select : undefined}
        onKeyUp={onQuote ? select : undefined}
      >
        {renderMarkdown(
          collapsed ? buildPreview(markdown, { maxLines: 10 }) : markdown,
        )}
      </div>
      {(canCollapse || (onQuote && quote)) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {canCollapse && (
            <Button
              size="sm"
              variant="quiet"
              aria-expanded={!collapsed}
              onClick={() => {
                setQuote("");
                setExpanded(!expanded);
                if (body.current) body.current.scrollTop = 0;
              }}
            >
              {expanded ? "Collapse plan" : "Expand plan"}
            </Button>
          )}
          {onQuote && quote && (
            <Button
              size="sm"
              onClick={() => {
                onQuote(quote);
                setQuote("");
              }}
            >
              Comment on selection
            </Button>
          )}
        </div>
      )}
      {children}
    </Surface>
  );
}
