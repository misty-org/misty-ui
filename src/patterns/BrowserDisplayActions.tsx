// Adapted from Orca browser-pane/assemble-chrome and BrowserDefaultZoomSetting.
// MIT, Copyright (c) 2026 Lovecast Inc., see NOTICE.
import {
  MonitorSmartphone,
  Minus,
  Plus,
  RotateCw,
  Palette,
  RotateCcw,
  Settings,
  UserRound,
  ZoomIn,
} from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Spinner } from "../feedback/Spinner";
import { Text } from "../display/Text";
import { DropdownMenuItem } from "../overlays/DropdownMenu";
import {
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from "../overlays/MenuItem";

// Orca browser-toolbar-profile-sub, constrained to the session the native
// window owns. These pages have isolated site data even in a named profile.
export function BrowserPageIdentity({
  profile,
  local,
  privateName,
}: {
  profile?: string;
  local?: boolean;
  privateName?: string;
}) {
  return (
    <>
      <div className="flex min-w-0 items-center gap-2 px-2 py-1.5 text-cream-muted">
        <UserRound aria-hidden className="size-4 shrink-0" />
        <div className="flex min-w-0 flex-col">
          <Text size="control">
            {local
              ? "Private local preview"
              : privateName
                ? "Private browser profile"
                : "Isolated browser"}
          </Text>
          <Text size="caption" tone="muted" className="max-w-48 truncate">
            {local
              ? "This server only"
              : (privateName ??
                (profile ? profile + " profile" : "Private site data"))}
          </Text>
        </div>
      </div>
      <MenuSeparator />
    </>
  );
}

/** Orca’s delayed load hint. Only a host name may be displayed here. */
export function BrowserLoadStatus({
  host,
  onReload,
}: {
  host: string;
  onReload(): void;
}) {
  return (
    <div className="flex min-w-0 shrink-0 items-center gap-2 px-2 py-1">
      <Spinner size="sm" label={false} />
      <div role="status" className="min-w-0 flex-1">
        <Text size="meta" tone="muted" full>
          Waiting for {host}
        </Text>
      </div>
      <Button size="sm" variant="quiet" icon={RotateCw} onClick={onReload}>
        Reload
      </Button>
    </div>
  );
}

interface DisplayChoice {
  value: string;
  options: readonly { value: string; label: string }[];
  onChange(value: string): void;
}

export interface BrowserDisplayActionsProps {
  zoom: DisplayChoice;
  viewport: DisplayChoice;
  appearance: DisplayChoice;
  onRotate?: () => void;
  onResetZoom(): void;
  onReset?: () => void;
  onSettings(): void;
}

function DisplayOptions({ value, options, onChange }: DisplayChoice) {
  return (
    <MenuRadioGroup value={value} onValueChange={onChange}>
      {options.map((option) => (
        <MenuRadioItem
          key={option.value}
          value={option.value}
          label={option.label}
        />
      ))}
    </MenuRadioGroup>
  );
}

// BrowserToolbarZoomRow from browser-toolbar-page-display-items.tsx.
// Keep the menu open for successive steps and leave app zoom chords alone.
function BrowserToolbarZoomRow({
  zoom,
  onResetZoom,
}: Pick<BrowserDisplayActionsProps, "zoom" | "onResetZoom">) {
  const index = zoom.options.findIndex((step) => step.value === zoom.value);
  const step = (offset: number) => {
    const next = zoom.options[index + offset];
    if (next) zoom.onChange(next.value);
  };
  return (
    <DropdownMenuItem
      aria-label={"Site zoom (" + zoom.value + "%)"}
      textValue="Site zoom"
      onSelect={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.nativeEvent.isComposing
        )
          return;
        if (event.key === "-") step(-1);
        else if (event.key === "=" || event.key === "+") step(1);
        else if (event.key === "0") onResetZoom();
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <ZoomIn aria-hidden />
      Site zoom
      <span className="ms-auto flex shrink-0 items-center">
        <IconButton
          size="sm"
          tabIndex={-1}
          label="Zoom out"
          disabled={index <= 0}
          onClick={() => step(-1)}
        >
          <Minus />
        </IconButton>
        <Button
          size="sm"
          tabIndex={-1}
          aria-label="Reset site zoom"
          variant="quiet"
          className="tabular-nums"
          onClick={onResetZoom}
        >
          {zoom.value}%
        </Button>
        <IconButton
          size="sm"
          tabIndex={-1}
          label="Zoom in"
          disabled={index >= zoom.options.length - 1}
          onClick={() => step(1)}
        >
          <Plus />
        </IconButton>
      </span>
    </DropdownMenuItem>
  );
}

export function BrowserDisplayActions({
  zoom,
  viewport,
  appearance,
  onRotate,
  onResetZoom,
  onReset,
  onSettings,
}: BrowserDisplayActionsProps) {
  return (
    <>
      <MenuSeparator />
      <BrowserToolbarZoomRow zoom={zoom} onResetZoom={onResetZoom} />
      <MenuSubmenu icon={MonitorSmartphone} label="Simulate viewport">
        <DisplayOptions {...viewport} />
      </MenuSubmenu>
      {onRotate && (
        <MenuItem label="Rotate viewport" icon={RotateCw} onSelect={onRotate} />
      )}
      <MenuSubmenu icon={Palette} label="Website appearance">
        <DisplayOptions {...appearance} />
      </MenuSubmenu>
      {onReset && (
        <MenuItem
          label="Reset page settings"
          icon={RotateCcw}
          onSelect={onReset}
        />
      )}
      <MenuItem
        label="Browser settings"
        icon={Settings}
        onSelect={onSettings}
      />
      <MenuSeparator />
    </>
  );
}
