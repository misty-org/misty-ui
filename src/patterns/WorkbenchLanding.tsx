// Adapted from Orca's Landing and landing-layout. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Fragment } from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "../overlays/ContextMenu";
import { MenuItem } from "../overlays/MenuItem";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent } from "../overlays/DropdownMenu";
import { MenuTrigger } from "../overlays/MenuTrigger";
import { Button } from "../controls/Button";
import { Kbd } from "../display/Kbd";
import { Text } from "../display/Text";
import { MistyMark } from "../icons/MistyMark";

export type WorkbenchLandingAction = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
};

export type WorkbenchLandingShortcut = {
  label: string;
  /** The formatted chord for this platform. Leave out unassigned shortcuts. */
  keys?: string | null;
};

export type WorkbenchLandingProps = {
  /** When resuming a workspace, show its name in place of the product name. */
  workspaceName?: string;
  /** Match the paired action buttons and workspace shortcuts in Orca’s desktop landing. */
  desktopActions?: boolean;
  /** Previously opened sessions for this local workspace. */
  sessions?: React.ReactNode;
  /** What someone can do next in this pane. */
  description: string;
  /** Primary action first, optionally followed by one secondary action. */
  actions: readonly WorkbenchLandingAction[];
  /** Optional local tools that work even before a project has been linked. */
  localActions?: readonly WorkbenchLandingAction[];
  /** Additional destinations kept in the landing context menu. */
  moreActions?: readonly WorkbenchLandingAction[];
  /** Shortcuts already registered by the host. */
  shortcuts?: readonly WorkbenchLandingShortcut[];
};

// Orca components/onboarding/landing/landing-layout.tsx and ui/ShortcutKeyCombo.tsx
// at 298e0587. Keep the host's effective bindings, including unassigned chords.
function LandingBrand({ workspaceName }: { workspaceName?: string }) {
  return (
    <>
      <div
        data-slot="landing-brand"
        className="flex size-[5rem] shrink-0 items-center justify-center rounded-2xl border border-charcoal-border/80 bg-charcoal-card bg-linear-to-b from-charcoal-hover/80 to-charcoal-bg shadow-sm"
      >
        <MistyMark className="size-[3rem] text-cream-bright" />
      </div>
      <Text
        as="h1"
        tone="bright"
        bare={!workspaceName}
        full={!!workspaceName}
        className="m-0 max-w-full text-4xl font-bold tracking-tight"
      >
        {workspaceName ?? "MISTY"}
      </Text>
    </>
  );
}

function ShortcutKeyCombo({ keys }: { keys: string }) {
  const separated = keys.includes("+") && keys !== "+";
  const labels = separated
    ? keys.split("+")
    : (keys.match(/[⌘⌃⌥⇧]|[^⌘⌃⌥⇧]+/g) ?? [keys]);
  return (
    <span className="inline-flex items-center gap-1" aria-label={keys}>
      {labels.map((key, index) => (
        <Fragment key={index}>
          {separated && index > 0 && (
            <span aria-hidden className="mx-0.5 text-micro text-cream-muted">
              +
            </span>
          )}
          <Kbd
            size="micro"
            className="min-w-[1.5rem] rounded border-charcoal-border/80 bg-control-hover px-1.5 font-medium shadow-sm"
          >
            {key}
          </Kbd>
        </Fragment>
      ))}
    </span>
  );
}

/** An empty pane centers the brand and registered actions. Auto margins let short panes scroll. */
export function WorkbenchLanding({
  workspaceName,
  desktopActions = false,
  sessions,
  description,
  actions,
  localActions = [],
  moreActions = [],
  shortcuts = [],
}: WorkbenchLandingProps) {
  const assigned = shortcuts.flatMap(({ label, keys }) =>
    keys?.trim() ? [{ label, keys }] : [],
  );
  const additional = moreActions.filter(
    (action) => !actions.some((primary) => primary.label === action.label),
  );
  const menu = additional.map((action) => (
    <MenuItem
      key={action.label}
      label={action.label}
      icon={action.icon}
      disabled={action.disabled}
      onSelect={action.onClick}
    />
  ));
  const landing = (
    <section
      data-slot="workbench-landing"
      aria-label="Workbench"
      className="@container/landing flex h-full min-h-0 w-full min-w-0 flex-col overflow-y-auto"
    >
      <div className="m-auto w-full max-w-lg shrink-0 px-3 @sm/landing:px-[1.5rem]">
        <div className="flex flex-col items-center gap-[1rem] py-[2rem]">
          <LandingBrand workspaceName={workspaceName} />
          <Text
            as="p"
            bare
            size="meta"
            tone="muted"
            className="m-0 text-center"
            wrap
          >
            {description}
          </Text>
          <div className="flex flex-wrap items-center justify-center gap-[0.625rem]">
            {actions
              .slice(0, 2)
              .map(({ label, icon: Icon, onClick, disabled }, index) => (
                <Button
                  key={label}
                  variant={
                    index === 0 && !desktopActions ? "primary" : "secondary"
                  }
                  disabled={disabled}
                  onClick={() => onClick()}
                  className="max-w-full gap-1.5 rounded-md px-[1rem] py-2 text-meta font-medium"
                  shrink
                >
                  <Icon aria-hidden className="size-[0.875rem]" />
                  {label}
                </Button>
              ))}
          </div>
          {localActions.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {localActions.map(({ label, icon, onClick, disabled }) => (
                <Button
                  key={label}
                  icon={icon}
                  variant="quiet"
                  disabled={disabled}
                  onClick={() => onClick()}
                >
                  {label}
                </Button>
              ))}
              {desktopActions && additional.length > 0 && (
                <DropdownMenu>
                  <MenuTrigger
                    iconOnly
                    label="More workspace actions"
                    icon={Ellipsis}
                  />
                  <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )}
          {sessions}
          {assigned.length > 0 && (
            <dl className="mt-6 w-full max-w-xs space-y-2">
              {assigned.map(({ label, keys }) => (
                <div
                  key={label}
                  className="grid grid-cols-[1fr_auto] items-center gap-3"
                >
                  <Text as="dt" size="meta" tone="muted" wrap>
                    {label}
                  </Text>
                  <dd className="m-0">
                    <ShortcutKeyCombo keys={keys} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
  if (!additional.length) return landing;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{landing}</ContextMenuTrigger>
      <ContextMenuContent>{menu}</ContextMenuContent>
    </ContextMenu>
  );
}
