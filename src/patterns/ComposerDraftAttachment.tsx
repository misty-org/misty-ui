// Adapted from T3 Code apps/web/src/components/chat/{ComposerAttachmentStrip,ComposerImageThumbnail}.tsx
// at 3230a8a3. MIT © 2026 T3 Tools Inc.
import { FileText, Image, RotateCw, X } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { Text } from "../display/Text";
import { Progress } from "../feedback/Progress";
import { Spinner } from "../feedback/Spinner";
import { ComposerImageGallery } from "./attachments/ComposerImageGallery";
/** A staged file in MessageComposer. The owner retains and revokes its local preview URL. */
export function ComposerDraftAttachment({
  name,
  details,
  preview,
  state,
  progress,
  error,
  onRetry,
  onPreview,
  onRemove,
}: {
  name: string;
  details: string;
  preview?: string;
  state: "preparing" | "uploading" | "ready" | "failed";
  progress?: number;
  error?: string;
  onRetry?(): void;
  onPreview?(): void;
  onRemove(): void;
}) {
  const [failed, setFailed] = useState<string>();
  const [expanded, setExpanded] = useState(false);
  const image = preview && preview !== failed && state === "ready";
  const pending = state === "preparing" || state === "uploading";
  const remove = (
    <IconButton
      size="sm"
      variant={image ? "overlay" : "quiet"}
      className={image ? "absolute top-0.5 right-0.5" : undefined}
      label={`Remove ${name}`}
      onClick={onRemove}
    >
      <X />
    </IconButton>
  );
  if (image) {
    return (
      <div className="relative size-16 shrink-0">
        <Pressable
          aria-label={`Preview ${name}`}
          aria-haspopup="dialog"
          className="size-full overflow-hidden rounded-lg bg-control-hover hover:opacity-85 focus-visible:opacity-75"
          onClick={onPreview ?? (() => setExpanded(true))}
        >
          <img
            src={preview}
            alt={name}
            onError={() => setFailed(preview)}
            className="size-full object-cover"
          />
        </Pressable>
        {remove}
        {expanded && (
          <ComposerImageGallery
            images={[{ id: name, name, details, src: preview! }]}
            selectedId={name}
            onSelect={() => {}}
            onClose={() => setExpanded(false)}
          />
        )}
      </div>
    );
  }
  const Icon = preview ? Image : FileText;
  return (
    <div className="relative flex max-w-48 min-w-0 shrink-0 items-center gap-1.5 overflow-hidden rounded-lg bg-control-hover py-1 pr-1 pl-2">
      {pending ? (
        <Spinner label={`Preparing ${name}`} />
      ) : (
        <Icon aria-hidden className="size-4 shrink-0 text-cream-muted" />
      )}
      <div className="min-w-0">
        <Text full size="meta">
          {name}
        </Text>
        {state === "failed" ? (
          <Text full size="caption" tone="failed" role="alert">
            {error || "Failed"}
          </Text>
        ) : (
          <Text size="caption" tone="muted">
            {details}
          </Text>
        )}
      </div>
      {state === "failed" && onRetry && (
        <IconButton label={`Retry ${name}`} size="sm" onClick={onRetry}>
          <RotateCw />
        </IconButton>
      )}
      {remove}
      {state === "uploading" && (
        <Progress
          variant="media"
          aria-label="Uploading"
          value={Math.round((progress ?? 0) * 100)}
          className="absolute inset-x-0 bottom-0"
        />
      )}
    </div>
  );
}

/** A readable prompt reference. It never opens an attachment or grants access. */
export function ComposerReferenceChip({
  kind,
  label,
  onRemove,
  disabled,
}: {
  kind: string;
  label: string;
  onRemove(): void;
  disabled?: boolean;
}) {
  return (
    <div className="inline-flex h-7 max-w-56 min-w-0 shrink-0 items-center gap-1.5 rounded-md bg-control-hover pr-1 pl-2.5">
      <Text bare size="meta" tone="muted">
        {kind}
      </Text>
      <Text full size="meta" className="min-w-0 flex-1">
        {label}
      </Text>
      <IconButton
        size="sm"
        disabled={disabled}
        label={`Remove ${kind} reference ${label}`}
        onClick={onRemove}
      >
        <X />
      </IconButton>
    </div>
  );
}
