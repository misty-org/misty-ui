// Adapted from Orca components/skills/catalog/{SkillRow,SkillDetailDialog}.tsx at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
import { ClipboardCopy, Ellipsis, FileText, FolderOpen } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { Checkbox } from "../../controls/Checkbox";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { CopyButton } from "../../controls/CopyButton";
import { Text } from "../../display/Text";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "../../overlays/ContextMenu";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "../../overlays/DropdownMenu";
import { MenuItem } from "../../overlays/MenuItem";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { SkillSourcePreview } from "./SkillManifest";
import { sourceLabels, type DiscoveredSkill } from "./skills_filter";

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const longDate = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
});
export const gutter = "px-(--rail-page-gutter)";
type SkillActions = {
  skill: DiscoveredSkill;
  onReveal: (path: string) => void;
  onCopy: (text: string) => void;
};

export function SkillRow({
  skill,
  onCopy,
  onReveal,
  selecting,
  selected,
  focusable,
  onFocus,
  onKeyDown,
  onOpen,
  onSelect,
}: SkillActions & {
  selecting: boolean;
  selected: boolean;
  focusable: boolean;
  onFocus: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
  onOpen: () => void;
  onSelect: (checked: boolean, range: boolean) => void;
}) {
  const range = useRef(false);
  const actions = (
    <>
      <MenuItem icon={FileText} label="View details" onSelect={onOpen} />
      {skill.skillFilePath && (
        <>
          <MenuItem
            icon={FolderOpen}
            label="Reveal file"
            onSelect={() => onReveal(skill.skillFilePath)}
          />
          <MenuItem
            icon={ClipboardCopy}
            label="Copy path"
            onSelect={() => onCopy(skill.skillFilePath)}
          />
        </>
      )}
      {Array.from(
        new Set(skill.providers.map((provider) => provider.insert)),
      ).map((insert) => (
        <MenuItem
          key={insert}
          icon={ClipboardCopy}
          label={`Copy ${insert}`}
          onSelect={() => onCopy(insert)}
        />
      ))}
    </>
  );
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          data-skill-row={skill.id}
          className={cn(
            "group flex w-full items-start gap-3 border-b border-charcoal-border/50 py-[0.625rem] text-left transition-colors last:border-b-0 hover:bg-row-hover",
            gutter,
            selected && "bg-control-active",
          )}
        >
          {selecting && (
            <Checkbox
              className="mt-0.5 shrink-0"
              checked={selected}
              tabIndex={-1}
              aria-label={`Select ${skill.name}`}
              onPointerDownCapture={(event) => {
                range.current = event.shiftKey;
              }}
              onCheckedChange={(value) =>
                onSelect(value === true, range.current)
              }
            />
          )}
          <Pressable
            role="option"
            aria-selected={selecting && selected}
            aria-label={skill.name}
            tabIndex={focusable ? 0 : -1}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            onClick={(event) =>
              selecting ? onSelect(!selected, event.shiftKey) : onOpen()
            }
            className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 text-left"
          >
            <span
              className="min-w-0 truncate text-meta font-medium text-cream-bright"
              data-skill-name
            >
              {skill.name}
            </span>
            <span className="flex shrink-0 items-center gap-2 text-micro text-cream-muted">
              <span>{sourceLabels[skill.sourceKind]}</span>
              <span className="hidden @min-[40rem]/skills:inline" aria-hidden>
                ·
              </span>
              <span className="hidden @min-[40rem]/skills:inline">
                {skill.providers.map((provider) => provider.label).join(", ")}
              </span>
              <span aria-hidden>·</span>
              <span className="tabular-nums">
                {skill.updatedAt
                  ? shortDate.format(skill.updatedAt)
                  : "No date"}
              </span>
            </span>
            <span className="col-start-1 min-w-0 truncate text-micro leading-[1.25rem] text-cream-muted">
              {skill.description || "No description found."}
            </span>
          </Pressable>
          <div className="hidden shrink-0 group-hover:block group-focus-within:block has-[[data-state=open]]:block [@media(hover:none)]:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton size="sm" label={`Actions for ${skill.name}`}>
                  <Ellipsis />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">{actions}</DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>{actions}</ContextMenuContent>
    </ContextMenu>
  );
}

export function SkillDetailDialog({
  skill,
  onClose,
  onReview,
  onReveal,
  onCopy,
}: SkillActions & { onClose: () => void; onReview?: () => Promise<string> }) {
  const agents = skill.providers
    .map((provider) => provider.label)
    .sort((a, b) => a.localeCompare(b));
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="lg" layout="scroll">
        <DialogHeader>
          <DialogTitle className="min-w-0 break-words">
            {skill.name}
          </DialogTitle>
          <DialogDescription>
            {sourceLabels[skill.sourceKind]} · This computer
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <Text as="p" wrap size="meta" className="whitespace-pre-wrap">
            {skill.description || "No description found."}
          </Text>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-charcoal-border pt-4 text-caption">
            <dt className="text-cream-muted">Agents</dt>
            <dd>{agents.join(", ")}</dd>
            <dt className="text-cream-muted">Updated</dt>
            <dd>
              {skill.updatedAt ? longDate.format(skill.updatedAt) : "No date"}
            </dd>
            {skill.skillFilePath && (
              <>
                <dt className="text-cream-muted">Path</dt>
                <dd className="flex min-w-0 items-start gap-2">
                  <span className="min-w-0 flex-1 break-all font-mono">
                    {skill.skillFilePath}
                  </span>
                  <Button
                    size="sm"
                    variant="quiet"
                    className="-my-1"
                    onClick={() => onCopy(skill.skillFilePath)}
                  >
                    <ClipboardCopy />
                    Copy path
                  </Button>
                </dd>
              </>
            )}
            {skill.providers.map((provider) => (
              <div key={provider.id} className="contents">
                <dt className="text-cream-muted">{provider.label}</dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <code className="min-w-0 break-all">{provider.insert}</code>
                  <CopyButton
                    size="sm"
                    label={`Copy ${provider.label} invocation`}
                    value={provider.insert}
                  />
                </dd>
              </div>
            ))}
          </dl>
          {onReview && <SkillSourcePreview onRead={onReview} />}
        </DialogBody>
        <DialogFooter
          start={
            skill.skillFilePath ? (
              <Button
                variant="quiet"
                onClick={() => onReveal(skill.skillFilePath)}
              >
                <FolderOpen />
                Reveal file
              </Button>
            ) : undefined
          }
        >
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
