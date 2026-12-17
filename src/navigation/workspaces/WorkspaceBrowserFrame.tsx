// Ported from Orca browser-pane/assemble-chrome/toolbar/browser-chrome-toolbar
// and shared/browser/guest-lifecycle/browser-viewport-presets.
// MIT, Copyright (c) 2026 Lovecast Inc.
import {
  Copy,
  Ellipsis,
  Globe,
  History,
  House,
  Laptop,
  PanelRight,
  Search,
  Plus,
  X,
} from "lucide-react";
import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { IconButton } from "../../controls/IconButton";
import {
  BrowserAddressField,
  type BrowserAddressHandle,
} from "../../patterns/BrowserAddressField";
import { BrowserFind, type BrowserFindProps } from "../../patterns/BrowserFind";
import {
  BrowserLoadStatus,
  BrowserPageIdentity,
} from "../../patterns/BrowserDisplayActions";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import {
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { TabStrip } from "../TabStrip";

// The native page follows its measured container. These are viewport bounds,
// without changing user agent, device scale factor or touch behavior.
const presets = [
  { id: "mobile-s", label: "Mobile S", width: 320, height: 568 },
  { id: "mobile-m", label: "Mobile M", width: 375, height: 667 },
  { id: "mobile-l", label: "Mobile L", width: 425, height: 812 },
  { id: "tablet", label: "Tablet", width: 768, height: 1024 },
  { id: "laptop", label: "Laptop", width: 1024, height: 768 },
  { id: "laptop-l", label: "Laptop L", width: 1440, height: 900 },
  { id: "desktop", label: "Desktop", width: 1920, height: 1080 },
] as const;

export interface WorkspaceBrowserTabsProps {
  tabs: readonly { id: string; origin: string }[];
  selected: string;
  onOpenInspector?(): void;
  onSelect(id: string): void;
  onClose(id: string): void;
  onReorder(id: string, index: number): void;
}

export function WorkspaceBrowserTabs({
  tabs,
  selected,
  onOpenInspector,
  onSelect,
  onClose,
  onReorder,
}: WorkspaceBrowserTabsProps) {
  if (tabs.length < 2) return null;
  return (
    <TabStrip
      compact
      label="Local previews"
      active={selected}
      onSelect={onSelect}
      onClose={onClose}
      onReorder={onReorder}
      tabs={tabs.map(({ id, origin }) => ({
        id,
        label: origin.replace(/^https?:\/\//, ""),
        full: origin,
        icon: <Globe aria-hidden />,
        closeLabel: "Close " + origin,
      }))}
      after={
        onOpenInspector && (
          <IconButton
            label="Open another port"
            onClick={onOpenInspector}
            size="sm"
          >
            <Plus />
          </IconButton>
        )
      }
    />
  );
}

export interface WorkspaceBrowserFrameProps {
  address?: Ref<BrowserAddressHandle>;
  active?: boolean;
  origin: string;
  navigation: ReactNode;
  displayActions?: ReactNode;
  waiting?: { host: string; onReload(): void };
  find?: { open?: () => void; panel?: BrowserFindProps };
  host: Ref<HTMLDivElement>;
  presented: boolean;
  disabled: boolean;
  onBack(): void;
  onCopy(): void;
  onOpenInspector?(): void;
  onPath(path: string): boolean;
  children?: ReactNode;
}

/** A local preview can only request a path under the verified terminal origin.
 *  Links inside a private native page are not observed or saved by Misty. */
export function WorkspaceBrowserFrame(props: WorkspaceBrowserFrameProps) {
  return <PreviewFrame key={props.origin} {...props} />;
}

function PreviewFrame({
  active = true,
  address,
  origin,
  navigation,
  displayActions,
  waiting,
  find,
  host,
  presented,
  disabled,
  onBack,
  onCopy,
  onOpenInspector,
  onPath,
  children,
}: WorkspaceBrowserFrameProps) {
  const findOnClose = useRef(false);
  const [preset, setPreset] = useState("fit");
  const [paths, setPaths] = useState<string[]>([]);
  const field = useRef<BrowserAddressHandle>(null);
  useImperativeHandle(address, () => ({
    focus: (history) => field.current?.focus(history),
  }));
  const submit = (path: string) => {
    if (!active || disabled || !onPath(path)) return false;
    // Only human-entered pathnames live in this tab. Never observe links
    // inside the native page, persist entries or retain a query or hash.
    const pathname = new URL(path.trim(), origin).pathname;
    if (pathname !== "/" && !pathname.startsWith("//"))
      setPaths((old) =>
        [pathname, ...old.filter((item) => item !== pathname)].slice(0, 50),
      );
    return true;
  };
  const size = presets.find((item) => item.id === preset);
  return (
    <Surface
      tone="none"
      aria-label="Local workspace preview"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="flex min-w-0 items-center gap-1 p-1">
        <IconButton label="Back to workspace" onClick={onBack}>
          <X />
        </IconButton>
        {navigation}
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <Text size="meta" tone="muted" className="min-w-0 max-w-[50%]" full>
            {origin}
          </Text>
          <BrowserAddressField
            key={active ? "active" : "parked"}
            ref={field}
            pathOnly
            url=""
            display=""
            disabled={!active || disabled}
            entries={paths.map((url) => ({ url, title: "" }))}
            onSubmit={submit}
            onRemove={(path) =>
              setPaths((old) => old.filter((item) => item !== path))
            }
            onClear={() => setPaths([])}
            onSwitch={() => undefined}
          />
        </div>
        <IconButton
          label="Recent paths"
          disabled={!active || disabled}
          onClick={() => field.current?.focus(true)}
        >
          <History />
        </IconButton>
        <DropdownMenu>
          <MenuTrigger iconOnly icon={Ellipsis} label="Preview options" />
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(event) => {
              if (!findOnClose.current) return;
              findOnClose.current = false;
              event.preventDefault();
              find?.open?.();
            }}
          >
            <BrowserPageIdentity local />
            {find?.open && (
              <MenuItem
                icon={Search}
                label="Find in page"
                onSelect={() => {
                  findOnClose.current = true;
                }}
              />
            )}
            <MenuItem
              icon={House}
              label="Open server root"
              disabled={!active || disabled}
              onSelect={() => submit("/")}
            />
            {onOpenInspector && (
              <MenuItem
                icon={PanelRight}
                label="Open another port"
                onSelect={onOpenInspector}
              />
            )}
            <MenuItem
              icon={Copy}
              label="Copy server address"
              onSelect={onCopy}
            />
            <MenuSubmenu icon={Laptop} label="Maximum viewport size">
              <MenuRadioGroup value={preset} onValueChange={setPreset}>
                <MenuRadioItem value="fit" label="Fit pane" />
                {presets.map(({ id, label, width, height }) => (
                  <MenuRadioItem
                    key={id}
                    value={id}
                    label={label + " (" + width + " × " + height + ")"}
                  />
                ))}
              </MenuRadioGroup>
            </MenuSubmenu>
            {displayActions ?? <MenuSeparator />}
            <MenuItem label="Back to workspace" icon={X} onSelect={onBack} />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {active && !disabled && waiting && <BrowserLoadStatus {...waiting} />}
      {find?.panel && <BrowserFind {...find.panel} />}
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden">
        <Surface
          tone="page"
          ref={host}
          data-browser-page-host=""
          data-browser-page-presented={presented ? "" : undefined}
          style={size && { maxWidth: size.width, maxHeight: size.height }}
          className="relative h-full w-full min-h-0 min-w-0 overflow-hidden"
        >
          {children}
        </Surface>
      </div>
    </Surface>
  );
}
