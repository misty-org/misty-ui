import type * as React from "react";
import { FastForward, Pause, Play, Undo2 } from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Text } from "../../display/Text";

export interface PluginCustomEditorShellProps {
  editorTitle: string;
  view: "custom" | "source";
  onViewChange: (view: "custom" | "source") => void;
  errorBanner?: string;
  presenceSlot?: React.ReactNode;
  sdkRoomControls?: {
    paused: boolean;
    fastMode: boolean;
    canUndo: boolean;
    onTogglePause: () => void;
    onToggleFast: () => void;
    onUndo: () => void;
  };
  children: React.ReactNode;
}

export function PluginCustomEditorShell({
  editorTitle,
  view,
  onViewChange,
  errorBanner,
  presenceSlot,
  sdkRoomControls,
  children,
}: PluginCustomEditorShellProps) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-charcoal-border px-3 py-1.5">
        <ChoiceGroup<"custom" | "source">
          label="Editor view"
          size="sm"
          value={view}
          onChange={onViewChange}
          options={[
            { value: "custom", label: editorTitle },
            { value: "source", label: "Source" },
          ]}
        />
        <div className="flex-1" />
        {presenceSlot}
        {sdkRoomControls && view === "custom" && (
          <div className="flex items-center gap-1">
            <Button size="sm" variant="quiet" onClick={sdkRoomControls.onTogglePause}>
              {sdkRoomControls.paused ? <Play aria-hidden /> : <Pause aria-hidden />}
              {sdkRoomControls.paused ? "Resume" : "Pause"}
            </Button>
            <Button
              size="sm"
              variant={sdkRoomControls.fastMode ? undefined : "quiet"}
              onClick={sdkRoomControls.onToggleFast}
            >
              <FastForward aria-hidden />
              Fast
            </Button>
            <Button
              size="sm"
              variant="quiet"
              disabled={!sdkRoomControls.canUndo}
              onClick={sdkRoomControls.onUndo}
            >
              <Undo2 aria-hidden />
              Undo
            </Button>
          </div>
        )}
      </div>
      {errorBanner && (
        <div role="alert" className="border-b border-charcoal-border bg-charcoal-card px-3 py-1.5">
          <Text size="meta" tone="danger" wrap>
            {errorBanner}
          </Text>
        </div>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
