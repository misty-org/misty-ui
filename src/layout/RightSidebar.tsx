import type { ComponentType, ReactNode } from "react";
import { PanelRightClose } from "lucide-react";
import { IconButton } from "../controls/IconButton";
import { cn } from "../class_names";

export interface RightSidebarPanel {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
}

export interface RightSidebarProps {
  open: boolean;
  width: number;
  minWidth?: number;
  maxWidth?: number;
  panels: readonly RightSidebarPanel[];
  activePanelId: string;
  onSelectPanel(id: string): void;
  onOpenChange(open: boolean): void;
  onWidthChange(width: number): void;
  children: ReactNode;
  className?: string;
}

export function RightSidebar({
  open,
  width,
  minWidth = 240,
  maxWidth = 560,
  panels,
  activePanelId,
  onSelectPanel,
  onOpenChange,
  onWidthChange,
  children,
  className,
}: RightSidebarProps) {
  if (!open) return null;
  const clamped = Math.max(minWidth, Math.min(maxWidth, Math.round(width)));
  const active = panels.find((panel) => panel.id === activePanelId) ?? panels[0];

  return (
    <aside
      data-slot="right-sidebar"
      aria-label={active ? `${active.label} panel` : "Right sidebar"}
      style={{ width: clamped }}
      className={cn(
        "relative flex h-full min-h-0 shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface-panel)] text-[var(--fg)]",
        className,
      )}
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize right sidebar"
        aria-valuemin={minWidth}
        aria-valuemax={maxWidth}
        aria-valuenow={clamped}
        tabIndex={0}
        onDoubleClick={() => onWidthChange(320)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            onWidthChange(Math.min(maxWidth, clamped + 16));
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            onWidthChange(Math.max(minWidth, clamped - 16));
          }
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          const startX = event.clientX;
          const startWidth = clamped;
          const onMove = (move: PointerEvent) => {
            const next = Math.max(
              minWidth,
              Math.min(maxWidth, startWidth + (startX - move.clientX)),
            );
            onWidthChange(Math.round(next));
          };
          const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        }}
        className="absolute inset-y-0 -left-1 z-10 w-2 cursor-col-resize hover:bg-[var(--border-strong)]"
      />
      <div
        role="tablist"
        aria-label="Right sidebar panels"
        className="flex h-9 shrink-0 items-center justify-between gap-1 border-b border-[var(--border)] px-1.5"
      >
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
          {panels.map((panel) => {
            const Icon = panel.icon;
            const selected = panel.id === active?.id;
            return (
              <IconButton
                key={panel.id}
                role="tab"
                aria-selected={selected}
                aria-label={panel.label}
                label={panel.label}
                variant={selected ? "soft" : "quiet"}
                onClick={() => onSelectPanel(panel.id)}
              >
                <Icon />
              </IconButton>
            );
          })}
        </div>
        <IconButton label="Close right sidebar" onClick={() => onOpenChange(false)}>
          <PanelRightClose />
        </IconButton>
      </div>
      <div
        role="tabpanel"
        aria-label={active?.label}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {children}
      </div>
    </aside>
  );
}
