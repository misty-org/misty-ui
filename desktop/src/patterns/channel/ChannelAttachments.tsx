import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  File,
  FileText,
  Maximize2,
  Music,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react";

import { cn } from "../../classNames";
import { Button } from "../../controls/Button";
import { Field } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { Pressable } from "../../controls/Pressable";
import { Switch } from "../../controls/Switch";
import { Textarea } from "../../controls/Textarea";
import { Badge } from "../../display/Badge";
import { CodeBlock, normalizeCodeLanguage } from "../../display/CodeBlock";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "../../overlays/Dialog";
import { MenuItem } from "../../overlays/MenuItem";
import { Popover, PopoverContent, PopoverTrigger } from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import { MediaPlayerCard } from "../MediaPlayerCard";
import { SettingsRow } from "../SettingsRow";
import { ZoomControl } from "../ZoomControl";
import { SpoilerOverlay } from "./ChannelMessage";

const ZOOM_LEVELS = [0.5, 1, 1.5, 2, 3, 4];

export interface ChatImageTileProps {
  name: string;
  altText?: string;
  url?: string;
  isGif?: boolean;
  spoiler?: boolean;
  spoilerLabel?: string;
  loading?: boolean;
  error?: string;
  compact?: boolean;
  onOpen(): void;
  onDownload(): void;
  onRetry?(): void;
  actions?: ReactNode;
}

/**
 * One inline picture or animated GIF inside a channel message.
 * Loads through the app's protected blob pipeline and reveals spoilers only on press.
 */
export function ChatImageTile(props: ChatImageTileProps) {
  const alt = props.altText || props.name;
  const body = props.loading ? (
    <Surface
      tone="card"
      radius="lg"
      className={cn(
        "flex items-center justify-center",
        props.compact ? "h-40 w-44" : "h-52 w-72",
      )}
    >
      <PaneLoading label={`Loading ${props.name}`} inline />
    </Surface>
  ) : props.error || !props.url ? (
    <Surface
      tone="card"
      radius="lg"
      className="flex max-w-80 items-center gap-2 px-3 py-2"
    >
      <Text size="meta" tone="muted" className="min-w-0 flex-1">
        {props.name}
      </Text>
      {props.onRetry ? (
        <IconButton label="Try again" size="sm" onClick={props.onRetry}>
          <RefreshCw />
        </IconButton>
      ) : null}
      <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
        <Download />
      </IconButton>
    </Surface>
  ) : (
    <div className="group/tile relative inline-block max-w-full overflow-hidden rounded-lg bg-charcoal-card">
      <Pressable
        type="button"
        aria-label={`View ${alt}`}
        onClick={props.onOpen}
        className="block max-w-full overflow-hidden rounded-lg"
      >
        <img
          src={props.url}
          alt={alt}
          draggable={false}
          className={cn(
            "block bg-charcoal-card",
            props.compact
              ? "h-44 w-48 object-cover"
              : "max-h-80 max-w-md object-contain",
          )}
        />
      </Pressable>
      <div className="pointer-events-none absolute bottom-1.5 left-1.5 flex items-center gap-1">
        {props.isGif ? <Badge>GIF</Badge> : null}
        {props.altText ? (
          <Tooltip content={props.altText}>
            <span className="pointer-events-auto">
              <Badge>ALT</Badge>
            </span>
          </Tooltip>
        ) : null}
      </div>
      <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 transition-opacity group-hover/tile:opacity-100 group-focus-within/tile:opacity-100">
        {props.actions}
        <IconButton
          variant="overlay"
          size="sm"
          label={`Download ${props.name}`}
          onClick={props.onDownload}
        >
          <Download />
        </IconButton>
      </div>
    </div>
  );

  return (
    <SpoilerOverlay active={Boolean(props.spoiler)} label={props.spoilerLabel}>
      {body}
    </SpoilerOverlay>
  );
}

/** Responsive grid for 1 to 10 inline images or GIFs in a message. */
export function ChatImageGrid({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="chat-image-grid"
      className={cn(
        "mt-1.5 flex flex-wrap gap-1.5",
        count > 1 && "max-w-lg",
      )}
    >
      {children}
    </div>
  );
}

export interface ChatLightboxItem {
  id: string;
  name: string;
  altText?: string;
  url?: string;
  onDownload(): void;
  onCopy?(): void;
}

/**
 * Full-size viewer for chat images with zoom, keyboard navigation between images in the same
 * message, alt text caption, Copy and Save.
 */
export function ChatImageLightbox(props: {
  open: boolean;
  items: readonly ChatLightboxItem[];
  index: number;
  onIndexChange(index: number): void;
  onOpenChange(open: boolean): void;
}) {
  const [zoom, setZoom] = useState(1);
  const current = props.items[props.index];

  useEffect(() => {
    setZoom(1);
  }, [props.index, props.open]);

  useEffect(() => {
    if (!props.open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && props.index > 0) {
        event.preventDefault();
        props.onIndexChange(props.index - 1);
      } else if (event.key === "ArrowRight" && props.index < props.items.length - 1) {
        event.preventDefault();
        props.onIndexChange(props.index + 1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((z) => Math.min(4, Math.round((z + 0.25) * 100) / 100));
      } else if (event.key === "-") {
        event.preventDefault();
        setZoom((z) => Math.max(0.25, Math.round((z - 0.25) * 100) / 100));
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [props.open, props.index, props.items.length, props.onIndexChange]);

  if (!current) return null;
  const hasMultiple = props.items.length > 1;

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent size="xl" layout="scroll">
        <DialogHeader>
          <div className="flex min-w-0 flex-1 items-center gap-2 pr-8">
            <DialogTitle className="min-w-0 flex-1">
              <Text size="control" weight="semibold" tone="bright">
                {current.name}
              </Text>
            </DialogTitle>
            {hasMultiple ? (
              <Text size="meta" tone="muted" className="shrink-0 tabular-nums">
                {props.index + 1} / {props.items.length}
              </Text>
            ) : null}
            <ZoomControl
              value={`${Math.round(zoom * 100)}%`}
              canZoomOut={zoom > 0.25}
              canZoomIn={zoom < 4}
              onZoomOut={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.25) * 100) / 100))}
              onZoomIn={() => setZoom((z) => Math.min(4, Math.round((z + 0.25) * 100) / 100))}
            >
              {ZOOM_LEVELS.map((level) => (
                <MenuItem
                  key={level}
                  label={`${Math.round(level * 100)}%`}
                  onSelect={() => setZoom(level)}
                />
              ))}
            </ZoomControl>
            {current.onCopy ? (
              <IconButton label="Copy image" onClick={current.onCopy}>
                <Copy />
              </IconButton>
            ) : null}
            <IconButton label={`Save ${current.name}`} onClick={current.onDownload}>
              <Download />
            </IconButton>
          </div>
        </DialogHeader>
        <DialogBody>
          <div className="relative flex min-h-80 items-center justify-center overflow-auto">
            {current.url ? (
              <img
                src={current.url}
                alt={current.altText || current.name}
                className="block max-h-[68vh] max-w-full object-contain transition-transform"
                style={{ transform: `scale(${zoom})` }}
              />
            ) : (
              <PaneLoading label={`Loading ${current.name}`} inline />
            )}
            {hasMultiple && props.index > 0 ? (
              <IconButton
                variant="overlay"
                label="Previous image"
                className="absolute left-2"
                onClick={() => props.onIndexChange(props.index - 1)}
              >
                <ChevronLeft />
              </IconButton>
            ) : null}
            {hasMultiple && props.index < props.items.length - 1 ? (
              <IconButton
                variant="overlay"
                label="Next image"
                className="absolute right-2"
                onClick={() => props.onIndexChange(props.index + 1)}
              >
                <ChevronRight />
              </IconButton>
            ) : null}
          </div>
          {current.altText ? (
            <Surface tone="well" radius="md" className="mt-3 px-3 py-2">
              <Text size="meta" tone="muted" wrap>
                {current.altText}
              </Text>
            </Surface>
          ) : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/** Inline video player inside a channel message, framed in a neutral card. */
export function ChatVideoCard(props: {
  name: string;
  sizeLabel?: string;
  url?: string;
  spoiler?: boolean;
  loading?: boolean;
  error?: string;
  onDownload(): void;
  onRetry?(): void;
  actions?: ReactNode;
}) {
  const card = (
    <Surface tone="card" radius="lg" className="mt-1.5 max-w-md overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button variant="quiet" size="sm" type="button" onClick={props.onDownload}>
            {props.name}
          </Button>
          {props.sizeLabel ? (
            <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
              {props.sizeLabel}
            </Text>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {props.actions}
          <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
            <Download />
          </IconButton>
        </div>
      </div>
      {props.loading ? (
        <div className="flex h-44 items-center justify-center">
          <PaneLoading label={`Loading ${props.name}`} inline />
        </div>
      ) : props.error || !props.url ? (
        <div className="flex items-center justify-between gap-2 border-t border-charcoal-border px-3 py-2">
          <Text size="meta" tone="muted">
            {props.error || "Video preview unavailable."}
          </Text>
          {props.onRetry ? (
            <Button variant="quiet" size="sm" type="button" onClick={props.onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : (
        <video
          src={props.url}
          controls
          playsInline
          preload="metadata"
          className="block max-h-80 w-full bg-charcoal-bg"
        />
      )}
    </Surface>
  );
  return <SpoilerOverlay active={Boolean(props.spoiler)}>{card}</SpoilerOverlay>;
}

/** Inline audio player built directly on `@misty-ui/desktop`'s `MediaPlayerCard`. */
export function ChatAudioCard(props: {
  name: string;
  sizeLabel?: string;
  url?: string;
  spoiler?: boolean;
  loading?: boolean;
  error?: string;
  onDownload(): void;
  onRetry?(): void;
  actions?: ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState<number | null>(0);
  const [length, setLength] = useState<number | null>(null);

  useEffect(() => {
    setPlaying(false);
    setPosition(0);
    setLength(null);
  }, [props.url]);

  const card = (
    <Surface tone="card" radius="lg" className="mt-1.5 w-80 max-w-full overflow-hidden">
      {props.url ? (
        <audio
          ref={audioRef}
          src={props.url}
          preload="metadata"
          muted={muted}
          onLoadedMetadata={(event) => {
            const dur = event.currentTarget.duration;
            if (Number.isFinite(dur) && dur > 0) setLength(dur);
          }}
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setPosition(0);
          }}
        />
      ) : null}
      {props.loading ? (
        <div className="flex items-center gap-2 px-3 py-2">
          <PaneLoading label={`Loading ${props.name}`} inline />
        </div>
      ) : props.error || !props.url ? (
        <div className="flex items-center gap-2 px-2.5 py-2">
          <Music aria-hidden="true" className="shrink-0 text-cream-muted" />
          <Button variant="quiet" size="sm" type="button" onClick={props.onDownload}>
            {props.name}
          </Button>
          {props.onRetry ? (
            <IconButton label="Try again" size="sm" onClick={props.onRetry}>
              <RefreshCw />
            </IconButton>
          ) : null}
        </div>
      ) : (
        <MediaPlayerCard
          title={props.name}
          detail={props.sizeLabel || "Audio"}
          source={<Music aria-hidden="true" className="text-cream-muted" />}
          playing={playing}
          position={position}
          length={length}
          muted={muted}
          onPlay={() => void audioRef.current?.play().catch(() => undefined)}
          onPause={() => audioRef.current?.pause()}
          onSeek={(seconds) => {
            if (!audioRef.current) return;
            audioRef.current.currentTime = seconds;
            setPosition(seconds);
          }}
          onToggleMute={() => setMuted((current) => !current)}
          actions={
            <>
              {props.actions}
              <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
                <Download />
              </IconButton>
            </>
          }
        />
      )}
    </Surface>
  );
  return <SpoilerOverlay active={Boolean(props.spoiler)}>{card}</SpoilerOverlay>;
}

/** Inline snippet preview for text and code files, with expand dialog and download. */
export function ChatTextPreviewCard(props: {
  name: string;
  sizeLabel?: string;
  extension?: string;
  icon?: ReactNode;
  snippet?: string;
  fullText?: string;
  truncated?: boolean;
  spoiler?: boolean;
  loading?: boolean;
  onDownload(): void;
  actions?: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const lang = normalizeCodeLanguage(props.extension);
  const card = (
    <Surface tone="card" radius="lg" className="mt-1.5 w-full max-w-lg overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {props.icon}
          <Button variant="quiet" size="sm" type="button" onClick={props.onDownload}>
            {props.name}
          </Button>
          {props.sizeLabel ? (
            <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
              {props.sizeLabel}
            </Text>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {props.actions}
          {props.fullText !== undefined ? (
            <IconButton label={`Expand ${props.name}`} size="sm" onClick={() => setExpanded(true)}>
              <Maximize2 />
            </IconButton>
          ) : null}
          <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
            <Download />
          </IconButton>
        </div>
      </div>
      {props.loading ? (
        <div className="border-t border-charcoal-border px-3 py-2">
          <PaneLoading label={`Loading ${props.name}`} inline />
        </div>
      ) : props.snippet !== undefined ? (
        <div className="border-t border-charcoal-border">
          <CodeBlock code={props.snippet} language={lang} copy={false} />
          {props.truncated ? (
            <div className="flex items-center justify-between border-t border-charcoal-border px-3 py-1">
              <Text size="caption" tone="muted">
                Showing first lines
              </Text>
              <Button variant="quiet" size="sm" type="button" onClick={() => setExpanded(true)}>
                View full preview
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent size="xl" layout="scroll">
          <DialogHeader>
            <DialogTitle>{props.name}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <CodeBlock code={props.fullText ?? props.snippet ?? ""} language={lang} />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Surface>
  );
  return <SpoilerOverlay active={Boolean(props.spoiler)}>{card}</SpoilerOverlay>;
}

/** Inline card for PDF attachments with on-demand protected preview dialog and download. */
export function ChatPdfPreviewCard(props: {
  name: string;
  sizeLabel?: string;
  url?: string;
  spoiler?: boolean;
  loading?: boolean;
  error?: string;
  onRequestPreview(): void;
  onDownload(): void;
  actions?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const openPreview = () => {
    props.onRequestPreview();
    setOpen(true);
  };
  const card = (
    <Surface tone="card" radius="lg" className="mt-1.5 inline-flex max-w-md items-center gap-1.5 px-2.5 py-1.5">
      <FileText aria-hidden="true" className="shrink-0 text-cream-muted" />
      <Button variant="quiet" size="sm" type="button" onClick={props.onDownload}>
        {props.name}
      </Button>
      {props.sizeLabel ? (
        <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
          {props.sizeLabel}
        </Text>
      ) : null}
      {props.actions}
      <IconButton label={`Preview ${props.name}`} size="sm" onClick={openPreview}>
        <Eye />
      </IconButton>
      <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
        <Download />
      </IconButton>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="xl" layout="scroll">
          <DialogHeader>
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 pr-8">
              <DialogTitle>{props.name}</DialogTitle>
              <IconButton label={`Download ${props.name}`} onClick={props.onDownload}>
                <Download />
              </IconButton>
            </div>
          </DialogHeader>
          <DialogBody>
            {props.loading ? (
              <div className="flex h-96 items-center justify-center">
                <PaneLoading label={`Loading ${props.name}`} inline />
              </div>
            ) : props.error || !props.url ? (
              <div className="flex flex-col items-start gap-2 py-6">
                <Text size="control" tone="muted">
                  {props.error || "PDF preview could not be opened."}
                </Text>
                <Button variant="secondary" type="button" onClick={props.onDownload}>
                  Download PDF
                </Button>
              </div>
            ) : (
              <iframe
                title={props.name}
                src={props.url}
                className="h-[72vh] w-full rounded-md border-0 bg-charcoal-bg"
              />
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Surface>
  );
  return <SpoilerOverlay active={Boolean(props.spoiler)}>{card}</SpoilerOverlay>;
}

/** Generic downloadable file attachment card. */
export function ChatFileCard(props: {
  name: string;
  sizeLabel?: string;
  icon?: ReactNode;
  spoiler?: boolean;
  onDownload(): void;
  actions?: ReactNode;
}) {
  const card = (
    <Surface tone="card" radius="md" className="inline-flex max-w-md items-center gap-1.5 p-1 pl-2">
      {props.icon}
      <Button variant="quiet" size="sm" type="button" onClick={props.onDownload}>
        {props.name}
      </Button>
      {props.sizeLabel ? (
        <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
          {props.sizeLabel}
        </Text>
      ) : null}
      {props.actions}
      <IconButton label={`Download ${props.name}`} size="sm" onClick={props.onDownload}>
        <Download />
      </IconButton>
    </Surface>
  );
  return <SpoilerOverlay active={Boolean(props.spoiler)}>{card}</SpoilerOverlay>;
}

/**
 * Auto-saving popover for editing an attachment's filename (before send), alt text and spoiler
 * flag. Changes persist immediately with no Cancel or Save buttons.
 */
export function AttachmentDetailsPopover(props: {
  name: string;
  altText?: string;
  spoiler?: boolean;
  canRename?: boolean;
  triggerVariant?: "quiet" | "overlay";
  onChange(patch: { display_name?: string; alt_text?: string; spoiler?: boolean }): void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(props.name);
  const [altText, setAltText] = useState(props.altText ?? "");
  const [spoiler, setSpoiler] = useState(Boolean(props.spoiler));

  useEffect(() => {
    setName(props.name);
  }, [props.name]);
  useEffect(() => {
    setAltText(props.altText ?? "");
  }, [props.altText]);
  useEffect(() => {
    setSpoiler(Boolean(props.spoiler));
  }, [props.spoiler]);

  const commitName = (next: string) => {
    const trimmed = next.trim();
    if (!props.canRename || !trimmed || trimmed === props.name) return;
    props.onChange({ display_name: trimmed });
  };

  const commitAlt = (next: string) => {
    const trimmed = next.trim();
    if (trimmed === (props.altText ?? "").trim()) return;
    props.onChange({ alt_text: trimmed });
  };

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          commitName(name);
          commitAlt(altText);
        }
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger asChild>
        <IconButton
          variant={props.triggerVariant ?? "quiet"}
          size="sm"
          label="Edit attachment details"
          aria-pressed={open}
        >
          <Pencil />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent kind="panel" size="sm" align="end">
        <div className="grid gap-3">
          {props.canRename ? (
            <Field label="Filename">
              <Input
                value={name}
                maxLength={255}
                onChange={(event) => setName(event.target.value)}
                onBlur={() => commitName(name)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitName(name);
                  }
                }}
              />
            </Field>
          ) : null}
          <Field label="Alt text">
            <Textarea
              rows={2}
              maxLength={1000}
              placeholder="Describe this file for screen readers"
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              onBlur={() => commitAlt(altText)}
            />
          </Field>
          <SettingsRow label="Mark as spoiler">
            <Switch
              checked={spoiler}
              onCheckedChange={(checked) => {
                setSpoiler(checked);
                props.onChange({ spoiler: checked });
              }}
            />
          </SettingsRow>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Pending attachment preview shown above the message composer before sending.
 * Images and GIFs show a thumbnail; every file supports rename, alt text, spoiler and remove.
 */
export function ComposerAttachmentPreview(props: {
  name: string;
  previewUrl?: string;
  altText?: string;
  spoiler?: boolean;
  onUpdate(patch: { display_name?: string; alt_text?: string; spoiler?: boolean }): void;
  onRemove(): void;
}) {
  return (
    <Surface
      tone="card"
      radius="md"
      className="inline-flex max-w-60 items-center gap-2 p-1.5"
    >
      {props.previewUrl ? (
        <img
          src={props.previewUrl}
          alt={props.altText || props.name}
          className={cn(
            "size-11 shrink-0 rounded-md bg-charcoal-bg object-cover",
            props.spoiler && "blur-sm opacity-60",
          )}
        />
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-row-hover text-cream-muted">
          <File aria-hidden="true" />
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-0.5">
        <Text size="caption" weight="medium" tone="bright">
          {props.name}
        </Text>
        <div className="flex items-center gap-1">
          {props.altText ? <Badge>ALT</Badge> : null}
          {props.spoiler ? <Badge>Spoiler</Badge> : null}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <AttachmentDetailsPopover
          name={props.name}
          altText={props.altText}
          spoiler={props.spoiler}
          canRename
          onChange={props.onUpdate}
        />
        <IconButton label={`Remove ${props.name}`} size="sm" onClick={props.onRemove}>
          <X />
        </IconButton>
      </div>
    </Surface>
  );
}
