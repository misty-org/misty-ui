// Adapted from Orca components/emulator-pane/EmulatorPane.tsx and devices/
// emulator-{pane-toolbar,device-picker,device-picker-groups}. MIT © 2026 Lovecast Inc.
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Download,
  Home,
  List,
  Pause,
  Play,
  Power,
  RefreshCw,
  RotateCw,
  SmartphoneNfc,
  SlidersHorizontal,
  Smartphone,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { CopyButton } from "../../controls/CopyButton";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Badge } from "../../display/Badge";
import { Text } from "../../display/Text";
import { ActionBar, type ActionBarItem } from "../../layout/ActionBar";
import { RowGroupStack } from "../../layout/RowGroup";
import { useConfirmDelete } from "../../overlays/ConfirmDeleteDialog";
import { SettingsRow, SettingsSection } from "../SettingsRow";
import {
  DeviceCommands,
  type DeviceHubAction,
  type DeviceHubProps,
  type HubDevice,
} from "./DeviceHub";
import { useSimulatorPreview } from "./use_simulator_preview";
import { DeviceSnapshot } from "./DeviceSnapshot";

export interface SimulatorContext {
  workspaceName: string;
  active: boolean;
  /** Draws a way back, for a page of its own. A panel has its own close. */
  onReturn?: () => void;
}
type Props = DeviceHubProps & { simulator: SimulatorContext };

// Orca keeps in-use devices together. Remember recent selections only while
// this pane is open. A saved route must never reattach to a device.
function groupEmulatorDevices(
  devices: HubDevice[],
  usedKeys: ReadonlySet<string>,
  filter: string,
) {
  const used: HubDevice[] = [];
  const other: HubDevice[] = [];
  const unavailable: HubDevice[] = [];
  const query = filter.trim().toLowerCase();
  for (const device of devices) {
    if (
      device.physical ||
      ![device.name, device.platform, device.detail, device.status].some(
        (field) => field.toLowerCase().includes(query),
      )
    )
      continue;
    if (!device.booted && !device.canStart && device.status !== "Starting")
      unavailable.push(device);
    else if (
      device.booted ||
      device.status === "Starting" ||
      usedKeys.has(device.key)
    )
      used.push(device);
    else other.push(device);
  }
  return [
    ["Running and recent", used],
    ["Available", other],
    ["Unavailable", unavailable],
  ] as const;
}

function Picker(props: Props & { usedKeys: ReadonlySet<string> }) {
  const [filter, setFilter] = useState("");
  const groups = groupEmulatorDevices(
    props.devices ?? [],
    props.usedKeys,
    filter,
  );
  if (!props.devices?.length)
    return (
      <div className="m-auto flex max-w-sm flex-col items-center gap-3 p-5 text-center">
        <Smartphone className="size-5 text-cream-muted" aria-hidden />
        <Text weight="medium">
          {props.devices ? "No simulators found" : "Simulator"}
        </Text>
        <Text size="meta" tone="muted" wrap>
          {props.unavailable ??
            (props.devices
              ? "Set up a simulator in Xcode or start a local Android emulator with adb available."
              : "Find iOS simulators and running Android emulators on this computer.")}
        </Text>
        {!props.unavailable && (
          <Button
            variant="primary"
            disabled={!!props.pending}
            onClick={props.onDiscover}
          >
            {props.devices ? "Refresh simulators" : "Find simulators"}
          </Button>
        )}
      </div>
    );
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-2xl p-4">
        <RowGroupStack>
          <SearchField
            aria-label="Search simulators"
            placeholder="Search simulators"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {groups.every(([, devices]) => !devices.length) && (
            <Text tone="muted">No matching simulators</Text>
          )}
          {groups.map(([label, devices]) =>
            devices.length === 0 ? null : (
              <SettingsSection key={label} title={label}>
                {devices.map((device) => (
                  <SettingsRow
                    key={device.key}
                    label={device.name}
                    description={device.detail}
                  >
                    <Badge tone={device.booted ? "green" : undefined}>
                      {device.status}
                    </Badge>
                    {device.booted ? (
                      <Button
                        aria-label={`Open ${device.name}`}
                        disabled={!!props.pending}
                        onClick={() => props.onOpen(device)}
                      >
                        Open
                      </Button>
                    ) : device.canStart ? (
                      <Button
                        aria-label={`Start ${device.name}`}
                        icon={Play}
                        disabled={!!props.pending}
                        onClick={() => props.onAction(device, "boot")}
                      >
                        Start
                      </Button>
                    ) : null}
                  </SettingsRow>
                ))}
              </SettingsSection>
            ),
          )}
        </RowGroupStack>
      </div>
    </div>
  );
}

function Viewer(props: Props & { device: HubDevice }) {
  const { device, snapshot, pending } = props;
  const { confirm, dialog } = useConfirmDelete();
  const [tools, setTools] = useState(false);
  const preview = useSimulatorPreview(props, device);
  const [wide, setWide] = useState(false);
  // Orca use-emulator-pane-controls toggles direction after success only.
  const landscape =
    props.orientation === "landscape_left" ||
    ((!props.orientation || props.orientation === "automatic") && wide);
  const busy = !!pending;
  const send = (action: DeviceHubAction, value?: string) => {
    if (
      (action === "rotate" && device.platform !== "ios") ||
      action === "live_screenshot" ||
      (!preview.running && action !== "screenshot")
    )
      preview.clearVideo();
    props.onAction(device, action, value);
  };
  const stop = () => {
    preview.pause();
    void confirm({
      title: `Stop ${device.name}?`,
      what: "This shuts down the virtual device. Unsaved app changes may be lost.",
      confirmLabel: "Stop",
      onConfirm: () => send("shutdown"),
    });
  };
  const actions: ActionBarItem[] = [];
  const action = (
    id: string,
    label: string,
    icon: React.ReactElement,
    priority: number,
    onSelect: () => void,
    disabled = busy,
    pressed?: boolean,
  ) => {
    const variant = id === "stop" ? "danger" : "quiet";
    actions.push({
      id,
      label,
      icon,
      priority,
      onSelect,
      disabled,
      pressed,
      variant,
      render: () => (
        <IconButton
          label={label}
          variant={variant}
          aria-pressed={pressed}
          disabled={disabled}
          onClick={onSelect}
        >
          {icon}
        </IconButton>
      ),
    });
  };
  action("picker", "Change simulator", <List />, 4, props.onBack);
  action(
    "preview",
    preview.running ? "Pause preview" : "Start preview",
    preview.running ? <Pause /> : <Play />,
    6,
    preview.running ? preview.pause : preview.start,
    !preview.running && (busy || !!props.refreshing || !props.simulator.active),
  );
  action(
    "frame",
    "Capture one frame",
    <Camera />,
    3,
    () => send("live_screenshot"),
    busy || !!props.refreshing || preview.running,
  );
  action("save", "Save screenshot on this computer", <Download />, 2, () =>
    send("screenshot"),
  );
  if (snapshot || preview.video)
    action("clear", "Clear preview", <X />, 1, () => {
      preview.pause();
      preview.clearVideo();
      props.onClear();
    });
  action(
    "controls",
    "Device controls",
    <SlidersHorizontal />,
    5,
    () => {
      preview.pause();
      setTools(!tools);
    },
    false,
    tools,
  );
  if (device.canNavigate) {
    action("home", "Home", <Home />, 7, () => send("home"));
    action(
      "rotate",
      landscape ? "Rotate to portrait" : "Rotate to landscape",
      <RotateCw />,
      7,
      () => send("rotate", landscape ? "portrait" : "landscape_left"),
    );
    if (device.platform === "android")
      action("automatic", "Enable auto-rotate", <SmartphoneNfc />, 1, () =>
        send("rotate", "automatic"),
      );
  }
  action("stop", `Stop ${device.name}`, <Power />, 0, stop);
  return (
    <>
      <div className="flex min-w-0 items-center gap-1 bg-row-hover px-2 py-1">
        <Text className="min-w-0 flex-1" weight="medium">
          {device.name}
        </Text>
        <Badge
          tone={
            preview.running && (snapshot || preview.video) ? "green" : undefined
          }
        >
          {preview.running
            ? preview.video
              ? "Live"
              : snapshot
                ? "Auto-refresh"
                : "Connecting"
            : snapshot || preview.video
              ? "Paused"
              : "No preview"}
        </Badge>
        <ActionBar
          label="Simulator actions"
          size="sm"
          width="content"
          items={actions}
        />
      </div>
      <div className="@container min-h-0 flex-1">
        <div className="flex h-full min-h-0 flex-col overflow-y-auto @2xl:flex-row">
          <div className="flex min-h-48 min-w-0 flex-1 flex-col p-3">
            {snapshot || preview.video ? (
              <DeviceSnapshot
                video={preview.video}
                wheel={preview.running && props.simulator.active}
                framed
                onFrameError={preview.pause}
                revision={snapshot?.generation}
                onOrientation={setWide}
                onGestureActivity={preview.gestureActivity}
                name={device.name}
                source={snapshot?.source}
                onGesture={
                  !busy && props.simulator.active && device.touch === "pixels"
                    ? send
                    : undefined
                }
              />
            ) : (
              <div className="m-auto flex max-w-sm flex-col items-center gap-3 text-center">
                <Text size="meta" tone="muted" wrap>
                  {props.onStream
                    ? device.platform === "ios"
                      ? device.canNavigate
                        ? "Live preview runs locally via serve-sim. Leaving this pane pauses the preview."
                        : "Preview this simulator locally for up to two minutes. Leaving this pane pauses the preview."
                      : "Live preview runs locally for up to two minutes. Scroll, drag, tap or hold to control the emulator. Leaving this pane pauses the preview."
                    : "Preview refreshes still frames on this computer while this pane has focus."}
                </Text>
                <Button
                  variant="primary"
                  icon={Play}
                  disabled={
                    busy ||
                    !!props.refreshing ||
                    !props.simulator.active ||
                    preview.running
                  }
                  onClick={preview.start}
                >
                  Preview simulator
                </Button>
                {device.platform === "ios" && props.onInstallServeSim && (
                  <Button
                    variant="secondary"
                    disabled={busy || !!props.refreshing || preview.running}
                    onClick={props.onInstallServeSim}
                  >
                    Install serve-sim
                  </Button>
                )}
              </div>
            )}
          </div>
          {tools && (
            <div className="min-w-0 shrink-0 p-3 @2xl:w-80 @2xl:overflow-y-auto">
              <RowGroupStack>
                {!device.canNavigate && (
                  <>
                    <Text size="meta" tone="muted" wrap>
                      {device.platform === "ios"
                        ? "Home and rotation require serve-sim on this Mac. Refresh simulators after installing it."
                        : "Update Misty and refresh simulators for Home and rotation."}
                    </Text>
                    {device.platform === "ios" && props.onInstallServeSim && (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={props.onInstallServeSim}
                      >
                        Install serve-sim
                      </Button>
                    )}
                  </>
                )}
                <DeviceCommands device={device} busy={busy} send={send} />
              </RowGroupStack>
            </div>
          )}
        </div>
      </div>
      {props.savedPath && (
        <SettingsRow label="Temporary screenshot" description={props.savedPath}>
          <CopyButton label="Copy screenshot path" value={props.savedPath} />
        </SettingsRow>
      )}
      {dialog}
    </>
  );
}

export function SimulatorPane(props: Props) {
  const [usedKeys, setUsedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const device = props.selected;
  useEffect(() => {
    if (device && !device.physical && !usedKeys.has(device.key))
      setUsedKeys(new Set([...usedKeys, device.key]));
  }, [device, usedKeys]);
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="flex min-w-0 items-center gap-2 px-2 py-1">
        {props.simulator.onReturn && (
          <IconButton
            label="Return to workspace"
            onClick={props.simulator.onReturn}
          >
            <ArrowLeft />
          </IconButton>
        )}
        <Text className="min-w-0 flex-1" tone="muted" size="meta">
          Simulator in {props.simulator.workspaceName}
        </Text>
        {!device && !!props.devices?.length && (
          <IconButton
            label="Refresh simulators"
            disabled={!!props.pending}
            onClick={props.onDiscover}
          >
            <RefreshCw />
          </IconButton>
        )}
      </div>
      {props.error ? (
        <Text className="px-3 py-1" role="alert" tone="danger" size="meta" wrap>
          {props.error}
        </Text>
      ) : (
        (props.pending || props.notice) && (
          <Text
            className="px-3 py-1"
            role="status"
            tone="muted"
            size="meta"
            wrap
          >
            {props.pending ?? props.notice}
          </Text>
        )
      )}
      {device && !device.physical && device.booted ? (
        <Viewer key={device.key} {...props} device={device} />
      ) : (
        <Picker {...props} usedKeys={usedKeys} />
      )}
    </div>
  );
}
