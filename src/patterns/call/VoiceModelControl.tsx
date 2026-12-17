// Adapted from T3 Code VoiceSettingsPanel.ModelCard (3230a8a3, MIT © 2026 T3 Tools Inc.).
import { useState } from "react";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { Progress } from "../../feedback/Progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../overlays/AlertDialog";

export interface VoiceModelControlProps {
  name: string;
  size: string;
  state: "available" | "installed" | "selected";
  disabled?: boolean;
  multilingual?: boolean;
  /** null for an ongoing transfer without a reported total. */
  progress?: number | null;
  onDownload: () => void;
  onSelect: () => void;
}

/** The action at the end of a local speech model row. Installation and activation are separate. */
export function VoiceModelControl({
  name,
  size,
  state,
  disabled,
  multilingual,
  progress,
  onDownload,
  onSelect,
}: VoiceModelControlProps) {
  const [review, setReview] = useState(false);
  if (progress !== undefined) {
    return (
      <div className="flex w-36 max-w-full items-center gap-2">
        <Progress value={progress} aria-label={`${name} download progress`} />
        <Text size="meta" tone="muted" className="shrink-0 tabular-nums">
          {progress === null ? "Downloading" : `${progress}%`}
        </Text>
      </div>
    );
  }
  if (state === "selected")
    return (
      <Text size="control" tone="muted">
        Selected
      </Text>
    );
  const download = state === "available";
  const action = download ? "Download" : "Use model";
  return (
    <>
      <Button
        disabled={disabled}
        aria-label={download ? `Download ${name}` : `Use ${name}`}
        onClick={() => setReview(true)}
      >
        {action}
      </Button>
      <AlertDialog open={review} onOpenChange={setReview}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {download ? `Download ${name}?` : `Use ${name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {download
                ? `Misty will download ${size} from Hugging Face to this computer. Desktop Copilot can use installed models as a fallback if its server is unavailable.`
                : multilingual
                  ? "Desktop Copilot and draft dictation will use this local model with automatic language detection. You can enable English translation for drafts. Voice calls stay unchanged."
                  : "Desktop Copilot will switch to local whisper-cli on this computer. This replaces the configured transcription model and sets the language to English. Voice calls stay unchanged."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={disabled}
              onClick={download ? onDownload : onSelect}
            >
              {action}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
