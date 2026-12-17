// Adapted from T3 Code apps/web/src/components/chat/{ExpandedImageDialog,ExpandedImagePreview}.tsx
// at 3230a8a3. MIT © 2026 T3 Tools Inc. See NOTICE.
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Pencil,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useRef, useState } from "react";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { ErrorState } from "../../feedback/StateView";
import { useConfirmDelete } from "../../overlays/ConfirmDeleteDialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  ImageAnnotationOverlay,
  type AnnotationHandle,
  type ImageAnnotationStatus,
} from "./ImageAnnotationOverlay";
import { ZoomableImage, type ZoomableImageHandle } from "./ZoomableImage";

export interface ComposerImageItem {
  id: string;
  name: string;
  details: string;
  src: string;
  mimeType?: string;
  /** Only an unsent local draft can supply a save action. */
  save?(file: File): Promise<void>;
}

const clean = { dirty: false, saving: false };

/** Preview local images in a composer draft or read-only message. The caller owns the URLs. */
export function ComposerImageGallery({
  images,
  selectedId,
  onSelect,
  onClose,
}: {
  images: readonly ComposerImageItem[];
  selectedId: string;
  onSelect(id: string): void;
  onClose(): void;
}) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<ImageAnnotationStatus>(clean);
  const [failed, setFailed] = useState("");
  const [ready, setReady] = useState("");
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);
  const viewer = useRef<ZoomableImageHandle>(null);
  const drawing = useRef<AnnotationHandle>(null);
  const { confirm, dialog } = useConfirmDelete();
  const index = images.findIndex((item) => item.id === selectedId);
  const item = images[index];
  if (!item) return null;

  const navigate = (offset: number) => {
    if (editing || images.length < 2) return;
    onSelect(images[(index + offset + images.length) % images.length]!.id);
  };
  const exit = async () => {
    if (status.saving) return;
    if (!editing) {
      onClose();
      return;
    }
    if (
      status.dirty &&
      !(await confirm({
        title: "Discard your annotations?",
        what: "The image in your draft will stay unchanged.",
        confirmLabel: "Discard",
      }))
    )
      return;
    setEditing(false);
    setStatus(clean);
  };
  const editable =
    item.save &&
    item.src.startsWith("blob:") &&
    item.mimeType?.startsWith("image/") &&
    ready === item.src;
  const overlay =
    editing && editable && item.save && toolbar ? (
      <ImageAnnotationOverlay
        ref={drawing}
        toolbar={toolbar}
        target={{
          name: item.name,
          src: item.src,
          mimeType: item.mimeType!,
          save: item.save,
        }}
        onStatusChange={setStatus}
        onSaved={onClose}
        onExit={() => void exit()}
      />
    ) : null;
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) void exit();
        }}
      >
        <DialogContent
          size="media"
          hideClose={status.saving}
          onEscapeKeyDown={(event) => {
            if (status.saving || drawing.current?.dismissLabel())
              event.preventDefault();
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            if (editing) {
              drawing.current?.key(event);
              return;
            }
            if (event.altKey || event.metaKey || event.ctrlKey) return;
            if (viewer.current?.pan(event.key)) {
              event.preventDefault();
              return;
            }
            if (
              images.length > 1 &&
              (event.key === "ArrowRight" || event.key === "ArrowLeft")
            ) {
              event.preventDefault();
              navigate(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="min-w-0 flex-1">
              <Text full size="control">
                {item.name}
              </Text>
            </DialogTitle>
            <DialogDescription className="sr-only">
              {item.details}
            </DialogDescription>
            {images.length > 1 && !editing && (
              <div className="flex shrink-0 items-center gap-1">
                <IconButton label="Previous image" onClick={() => navigate(-1)}>
                  <ChevronLeft />
                </IconButton>
                <Text size="meta" tone="muted" aria-live="polite">
                  {index + 1} of {images.length}
                </Text>
                <IconButton label="Next image" onClick={() => navigate(1)}>
                  <ChevronRight />
                </IconButton>
              </div>
            )}
          </DialogHeader>
          <DialogBody className="flex min-h-0 flex-col">
            {failed === item.src ||
            !/^(?:blob:|data:image\/(?:png|jpeg|webp);base64,)/i.test(
              item.src,
            ) ? (
              <ErrorState
                title="Image unavailable"
                line="The attachment could not be opened on this device."
              />
            ) : (
              <ZoomableImage
                key={item.id}
                ref={viewer}
                src={item.src}
                name={item.name}
                onError={() => setFailed(item.src)}
                onReady={() => setReady(item.src)}
                overlay={overlay}
              />
            )}
            <div
              ref={setToolbar}
              className="flex shrink-0 flex-wrap items-center justify-center gap-1 border-t border-charcoal-border p-2"
            >
              {!editing && ready === item.src && (
                <>
                  <IconButton
                    label="Zoom out"
                    onClick={() => viewer.current?.zoom(1 / 1.5)}
                  >
                    <ZoomOut />
                  </IconButton>
                  <IconButton
                    label="Fit image"
                    onClick={() => viewer.current?.zoom(0)}
                  >
                    <Maximize />
                  </IconButton>
                  <IconButton
                    label="Zoom in"
                    onClick={() => viewer.current?.zoom(1.5)}
                  >
                    <ZoomIn />
                  </IconButton>
                  {editable && (
                    <IconButton
                      label="Annotate image"
                      onClick={() => setEditing(true)}
                    >
                      <Pencil />
                    </IconButton>
                  )}
                </>
              )}
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
      {dialog}
    </>
  );
}
