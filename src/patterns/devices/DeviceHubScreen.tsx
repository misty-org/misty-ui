// T3 device/DeviceStreamView.tsx and DeviceWorkspace.tsx. MIT © 2026 T3 Tools Inc.
import { Camera, Download, Pause, Play, RefreshCw, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { IconButton } from "../../controls/IconButton";
import { SettingsRow, SettingsSection } from "../SettingsRow";
import type { DeviceHubProps, HubDevice, DeviceHubAction } from "./DeviceHub";
import type { useSimulatorPreview } from "./use_simulator_preview";
import { DeviceSnapshot } from "./DeviceSnapshot";

export function DeviceHubScreen(
  props: DeviceHubProps & {
    device: HubDevice;
    send: (action: DeviceHubAction, value?: string) => void;
    preview: ReturnType<typeof useSimulatorPreview>;
  },
) {
  const { device, preview, snapshot, send } = props;
  const interactive = props.previewTarget && !device.physical;
  const busy = !!props.pending;
  const pixelInput = device.touch === "pixels";
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !preview.running ||
      !host.current ||
      typeof IntersectionObserver !== "function"
    )
      return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) preview.pause();
    });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [preview.running, preview.pause]);
  return (
    <div ref={host}>
      <SettingsSection
        title="Screen"
        description={
          interactive
            ? undefined
            : "Each capture is a still image. This host has no live video stream."
        }
      >
        {interactive && (
          <SettingsRow
            label={
              preview.running
                ? preview.video
                  ? "Live"
                  : snapshot
                    ? "Auto-refresh"
                    : "Connecting"
                : preview.video
                  ? "Paused"
                  : "Interactive preview"
            }
            description={
              props.onStream
                ? device.platform === "ios"
                  ? device.canNavigate
                    ? "Live preview runs locally via serve-sim. Leaving this view pauses the preview."
                    : "Preview this simulator for up to two minutes. Leaving this view pauses the preview."
                  : "Scroll, tap, hold or drag to control the local emulator. Preview pauses after two minutes or when you leave."
                : "Refresh still frames automatically while this pane has focus."
            }
          >
            <Button
              icon={preview.running ? Pause : Play}
              disabled={!preview.running && (busy || !!props.refreshing)}
              onClick={preview.running ? preview.pause : preview.start}
            >
              {preview.running ? "Pause preview" : "Start preview"}
            </Button>
          </SettingsRow>
        )}
        <SettingsRow
          label={snapshot ? "Snapshot" : "Preview"}
          description={
            !preview.running && snapshot && pixelInput
              ? "Click the image to tap or drag to swipe. Capture again after each action."
              : undefined
          }
        >
          {snapshot ? (
            <IconButton
              label="Refresh snapshot"
              disabled={busy || preview.running || !!props.refreshing}
              onClick={() => send("live_screenshot")}
            >
              <RefreshCw />
            </IconButton>
          ) : (
            <Button
              icon={Camera}
              disabled={busy || preview.running || !!props.refreshing}
              onClick={() => send("live_screenshot")}
            >
              Show snapshot
            </Button>
          )}
          <IconButton
            label="Save screenshot on this computer"
            disabled={busy}
            onClick={() => send("screenshot")}
          >
            <Download />
          </IconButton>
          {(snapshot || preview.video) && (
            <IconButton
              label={preview.video ? "Clear preview" : "Clear snapshot"}
              disabled={busy}
              onClick={() => {
                preview.pause();
                preview.clearVideo();
                props.onClear();
              }}
            >
              <X />
            </IconButton>
          )}
        </SettingsRow>
        {(snapshot || preview.video) && (
          <DeviceSnapshot
            revision={snapshot?.generation}
            name={device.name}
            source={snapshot?.source}
            video={preview.video}
            wheel={preview.running}
            onGestureActivity={preview.gestureActivity}
            onFrameError={preview.pause}
            onGesture={!busy && pixelInput ? send : undefined}
          />
        )}
        {props.savedPath && (
          <SettingsRow
            label="Temporary screenshot"
            description={props.savedPath}
          >
            <CopyButton label="Copy screenshot path" value={props.savedPath} />
          </SettingsRow>
        )}
      </SettingsSection>
    </div>
  );
}
