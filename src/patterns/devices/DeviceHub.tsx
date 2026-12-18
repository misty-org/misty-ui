// Adapted from T3 Code apps/web/src/components/device/{DevicePanel,
// DeviceWorkspace,DeviceControlsRail,DeviceToolsPanel}.tsx at 3230a8a3.
// MIT © 2026 T3 Tools Inc.
import {
  ArrowLeft,
  Play,
  RefreshCw,
  Smartphone,
  Square,
  TabletSmartphone,
} from "lucide-react";
import { useState } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { SearchField } from "../../controls/SearchField";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { RowGroupStack } from "../../layout/RowGroup";
import { useConfirmDelete } from "../../overlays/ConfirmDeleteDialog";
import { SettingsRow, SettingsSection } from "../SettingsRow";
import { DeviceHubScreen } from "./DeviceHubScreen";
import { useSimulatorPreview } from "./use_simulator_preview";

export interface HubDevice {
  key: string;
  name: string;
  platform: "ios" | "android";
  physical: boolean;
  booted: boolean;
  detail: string;
  status: string;
  canStart: boolean;
  canNavigate?: boolean;
  touch: "pixels" | "points" | "none";
  touchHint?: string;
}
export type DeviceHubAction =
  | "boot"
  | "shutdown"
  | "home"
  | "rotate"
  | "open_url"
  | "launch_app"
  | "tap"
  | "swipe"
  | "screenshot"
  | "live_screenshot";
export interface DeviceHubProps {
  unavailable?: string;
  devices?: HubDevice[];
  selected?: HubDevice;
  pending?: string;
  orientation?: "portrait" | "landscape_left" | "automatic";
  refreshing?: boolean;
  previewTarget?: boolean;
  onCancelFrame?: () => void;
  /** Explicitly started virtual-device preview. Each frame is borrowed only during the callback. */
  onStream?: (
    frame: (frame: VideoFrame | ImageBitmap) => void,
    fallback: () => void,
  ) => () => void;
  error?: string;
  notice?: string;
  savedPath?: string;
  snapshot?: { source: string; generation: number };
  onDiscover: () => void;
  onOpen: (device: HubDevice) => void;
  onBack: () => void;
  onClear: () => void;
  onAction: (
    device: HubDevice,
    action: DeviceHubAction,
    value?: string,
  ) => void;
  /** Optional installer callback for the macOS iOS simulator helper (serve-sim). */
  onInstallServeSim?: () => void;
}

// Keep platform sections in the same order as T3, with running targets first.
function groupDevices(devices: HubDevice[], filter: string) {
  const groups: Array<{
    platform: HubDevice["platform"];
    devices: HubDevice[];
  }> = [];
  const query = filter.trim().toLowerCase();
  for (const platform of ["ios", "android"] as const) {
    const matches = devices
      .filter(
        (d) =>
          d.platform === platform &&
          [d.name, d.detail, d.status, d.platform].some((s) =>
            s.toLowerCase().includes(query),
          ),
      )
      .sort(
        (a, b) =>
          Number(b.booted) - Number(a.booted) || a.name.localeCompare(b.name),
      );
    if (matches.length) groups.push({ platform, devices: matches });
  }
  return groups;
}

function ActionForm(props: {
  label: string;
  placeholder: string;
  submit: string;
  disabled: boolean;
  onSend: (value: string) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <SettingsRow label={props.label} stacked>
      <form
        className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!props.disabled && value.trim()) props.onSend(value.trim());
        }}
      >
        <Input
          className="min-w-0 flex-1 basis-40"
          aria-label={props.label}
          autoComplete="off"
          spellCheck={false}
          disabled={props.disabled}
          value={value}
          placeholder={props.placeholder}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" disabled={props.disabled || !value.trim()}>
          {props.submit}
        </Button>
      </form>
    </SettingsRow>
  );
}
function Status({ device }: { device: HubDevice }) {
  return (
    <Badge
      tone={device.booted ? "green" : device.canStart ? undefined : "amber"}
    >
      {device.status}
    </Badge>
  );
}
interface WithStop {
  stop: (device: HubDevice) => void;
}

function DeviceWorkspace(
  props: DeviceHubProps & WithStop & { device: HubDevice },
) {
  const { device, onAction, pending } = props;
  const busy = !!pending;
  const preview = useSimulatorPreview(props, device);
  const send = (kind: DeviceHubAction, value?: string) => {
    if (!preview.running && kind !== "screenshot") preview.clearVideo();
    onAction(device, kind, value);
  };
  return (
    <>
      <SettingsSection title="Device hub">
        <SettingsRow
          label={device.name}
          description={device.detail}
          leading={
            <IconButton
              label="Back to devices"
              onClick={props.onBack}
              disabled={busy}
            >
              <ArrowLeft />
            </IconButton>
          }
        >
          <Status device={device} />
          {!device.physical && (
            <IconButton
              label={`Stop ${device.name}`}
              variant="danger"
              onClick={() => {
                preview.pause();
                props.stop(device);
              }}
              disabled={busy}
            >
              <Square />
            </IconButton>
          )}
        </SettingsRow>
      </SettingsSection>
      <DeviceHubScreen {...props} preview={preview} send={send} />
      <DeviceCommands
        device={device}
        busy={busy}
        send={send}
        onInstallServeSim={props.onInstallServeSim}
      />
    </>
  );
}

export function DeviceCommands({
  device,
  busy,
  send,
  onInstallServeSim,
}: {
  device: HubDevice;
  busy: boolean;
  send: (kind: DeviceHubAction, value?: string) => void;
  onInstallServeSim?: () => void;
}) {
  const pixelInput = device.touch === "pixels";
  return (
    <>
      <SettingsSection title="Open on device">
        <ActionForm
          label="Web address"
          placeholder="https://example.com"
          submit="Open URL"
          disabled={busy}
          onSend={(value) => send("open_url", value)}
        />
        <ActionForm
          label={
            device.platform === "ios" ? "Bundle identifier" : "Package name"
          }
          placeholder="com.example.app"
          submit="Launch app"
          disabled={busy}
          onSend={(value) => send("launch_app", value)}
        />
      </SettingsSection>
      <SettingsSection
        title="Touch controls"
        description={
          device.touch === "points"
            ? "Enter iOS display points. The host does not report display scale."
            : pixelInput
              ? "Enter screen coordinates in pixels, measured from the upper left."
              : undefined
        }
      >
        {device.touch === "none" ? (
          <SettingsRow
            label="Touch input unavailable"
            description={device.touchHint}
          >
            {device.platform === "ios" &&
              !device.physical &&
              onInstallServeSim && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={onInstallServeSim}
                >
                  Install serve-sim
                </Button>
              )}
          </SettingsRow>
        ) : (
          <>
            <ActionForm
              label="Tap coordinates"
              placeholder="x, y"
              submit="Tap"
              disabled={busy}
              onSend={(value) => send("tap", value)}
            />
            <ActionForm
              label="Swipe coordinates"
              placeholder="x1, y1, x2, y2"
              submit="Swipe"
              disabled={busy}
              onSend={(value) => send("swipe", value)}
            />
          </>
        )}
      </SettingsSection>
    </>
  );
}
function Discovery(
  props: DeviceHubProps &
    WithStop & { filter: string; onFilter: (text: string) => void },
) {
  const { devices, pending, filter } = props;
  const groups = groupDevices(devices ?? [], filter);
  return (
    <>
      <SettingsSection title="Device hub">
        <SettingsRow
          label="This computer"
          leading={
            <span className="grid size-8 shrink-0 place-items-center text-cream-muted">
              <TabletSmartphone className="size-4" aria-hidden />
            </span>
          }
          description={
            devices
              ? `${devices.length} ${devices.length === 1 ? "device" : "devices"} found`
              : "Find iOS simulators, running Android emulators and connected phones."
          }
        >
          {devices ? (
            <IconButton
              label="Refresh devices"
              disabled={!!pending}
              onClick={props.onDiscover}
            >
              <RefreshCw />
            </IconButton>
          ) : (
            <Button
              variant="primary"
              disabled={!!pending}
              onClick={props.onDiscover}
            >
              Find devices
            </Button>
          )}
        </SettingsRow>
        {!!devices?.length && (
          <div className="px-2 pb-2">
            <SearchField
              aria-label="Search devices"
              placeholder="Search devices"
              value={filter}
              onChange={(event) => props.onFilter(event.target.value)}
            />
          </div>
        )}
      </SettingsSection>
      {groups.map((group) => (
        <SettingsSection
          key={group.platform}
          title={group.platform === "ios" ? "iOS" : "Android"}
        >
          {group.devices.map((device) => (
            <SettingsRow
              key={device.key}
              label={device.name}
              description={device.detail}
              leading={
                <span className="grid size-8 shrink-0 place-items-center text-cream-muted">
                  <Smartphone className="size-4" aria-hidden />
                </span>
              }
            >
              <Status device={device} />
              {device.booted && !device.physical && (
                <IconButton
                  label={`Stop ${device.name}`}
                  variant="danger"
                  disabled={!!pending}
                  onClick={() => props.stop(device)}
                >
                  <Square />
                </IconButton>
              )}
              {device.booted ? (
                <Button
                  aria-label={`Open ${device.name}`}
                  disabled={!!pending}
                  onClick={() => props.onOpen(device)}
                >
                  Open
                </Button>
              ) : device.canStart ? (
                <Button
                  aria-label={`Start ${device.name}`}
                  icon={Play}
                  disabled={!!pending}
                  onClick={() => props.onAction(device, "boot")}
                >
                  Start
                </Button>
              ) : null}
            </SettingsRow>
          ))}
        </SettingsSection>
      ))}
      {devices && !groups.length && !props.error && (
        <Text as="p" size="meta" tone="muted" wrap>
          {devices.length
            ? "No devices match this search."
            : "No devices found. Set up a simulator in Xcode, start an Android emulator, or connect and authorize a phone. Android discovery requires adb."}
        </Text>
      )}
    </>
  );
}

/** Local discovery and one explicitly opened device. No implicit boot or capture. */
export function DeviceHub(props: DeviceHubProps) {
  const [filter, setFilter] = useState("");
  const { confirm, dialog } = useConfirmDelete();
  const stop = (device: HubDevice) =>
    void confirm({
      title: `Stop ${device.name}?`,
      what: "This shuts down the virtual device. Unsaved app changes may be lost.",
      confirmLabel: "Stop",
      onConfirm: () => props.onAction(device, "shutdown"),
    });
  if (props.unavailable)
    return (
      <SettingsSection title="Device hub">
        <SettingsRow
          label="Local devices unavailable"
          description={props.unavailable}
        />
      </SettingsSection>
    );
  return (
    <RowGroupStack>
      {props.pending ? (
        <Text role="status" size="meta" tone="muted" wrap>
          {props.pending}
        </Text>
      ) : props.error ? (
        <Text role="alert" size="meta" tone="danger" wrap>
          {props.error}
        </Text>
      ) : props.notice ? (
        <Text role="status" size="meta" tone="muted" wrap>
          {props.notice}
        </Text>
      ) : null}
      {props.selected ? (
        <DeviceWorkspace
          key={props.selected.key}
          {...props}
          device={props.selected}
          stop={stop}
        />
      ) : (
        <Discovery
          {...props}
          filter={filter}
          onFilter={setFilter}
          stop={stop}
        />
      )}
      {dialog}
    </RowGroupStack>
  );
}
