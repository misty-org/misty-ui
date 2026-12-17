// Port of Orca's SetupGuideSidebarEntry, SetupGuideSidebarEntryBody,
// SetupGuideProgressRing, SetupGuideModal and SidebarBotsEmptyState.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Circle, EyeOff, Plus } from "lucide-react";
import { Button } from "../../controls/Button";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../../overlays/ContextMenu";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
  DialogBody,
} from "../../overlays/Dialog";
import { MenuItem } from "../../overlays/MenuItem";
import { Tooltip } from "../../overlays/Tooltip";
import botA from "./A1.svg?no-inline";
import botE from "./E1.svg?no-inline";
import botM from "./M1.svg?no-inline";
import "./onboarding.css";

export interface WorkbenchStep {
  id: string;
  name: string;
  description: string;
  action: string;
  done: boolean;
  onSelect(): void;
}
export interface WorkbenchSetupGuideProps {
  ready: boolean;
  dismissed: boolean;
  steps: readonly WorkbenchStep[];
  onHide(): void;
}

function SetupGuideProgressRing({ done, total }: { done: number; total: number }) {
  const boundedTotal = Math.max(total, 1);
  const boundedDone = Math.min(Math.max(done, 0), boundedTotal);
  const circumference = 2 * Math.PI * 7;
  const offset = circumference * (1 - boundedDone / boundedTotal);
  return (
    <Tooltip content={boundedDone + "/" + boundedTotal} side="top">
      <span
        className="flex shrink-0"
        aria-label={boundedDone + " of " + boundedTotal + " setup steps complete"}
      >
        <svg
          width="16"
          height="16"
          className="-rotate-90"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <circle cx={10} cy={10} r={7} opacity={0.25} />
          <circle
            cx={10}
            cy={10}
            r={7}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
      </span>
    </Tooltip>
  );
}

function HideMenu({ children, onHide }: { children: ReactNode; onHide?: () => void }) {
  if (!onHide) return children;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <MenuItem icon={EyeOff} label="Hide from sidebar" onSelect={onHide} />
      </ContextMenuContent>
    </ContextMenu>
  );
}

function focusNext(row: HTMLElement | null) {
  if (!row?.contains(document.activeElement) || !row.parentElement) return;
  const shell = row.closest('[data-slot="workbench-sidebar"]') ?? row.parentElement;
  const controls = Array.from(
    shell.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
  ).filter((el) => el.tabIndex >= 0);
  const last = controls.findLastIndex((el) => row.contains(el));
  const next = controls[last + 1] ?? controls.findLast((el) => !row.contains(el));
  next?.focus({ preventScroll: true });
}

/** First-run sidebar entry. Opens at the first unfinished step and retains progress while refreshing. */
export function WorkbenchSetupGuide({ ready, dismissed, steps, onHide }: WorkbenchSetupGuideProps) {
  const row = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string>();
  const done = steps.filter((step) => step.done).length;
  const complete = done >= steps.length;
  const [last, setLast] = useState<{ done: number; total: number } | null>(null);
  const visible = ready && !complete && !dismissed;
  if (visible && (last?.done !== done || last.total !== steps.length))
    setLast({ done, total: steps.length });
  if (!visible && (ready || !last || dismissed)) return null;
  const active = steps.find((step) => step.id === selected);
  const hide = () => {
    focusNext(row.current);
    onHide();
  };
  const close = () => setSelected(undefined);
  return (
    <>
      <HideMenu onHide={hide}>
        <div ref={row} data-workbench-setup="" data-active={!!active || undefined}>
          <Pressable
            data-setup-open=""
            aria-label="Onboarding checklist"
            aria-current={active ? "page" : undefined}
            onClick={() => setSelected(steps.find((step) => !step.done)?.id)}
          >
            <SetupGuideProgressRing
              done={ready ? done : (last?.done ?? 0)}
              total={ready ? steps.length : (last?.total ?? 1)}
            />
            <span className="min-w-0 flex-1 truncate">Onboarding checklist</span>
          </Pressable>
          <Button
            data-setup-hide=""
            variant="quiet"
            size="sm"
            onClick={hide}
            aria-label="Hide from sidebar"
          >
            Hide
          </Button>
        </div>
      </HideMenu>
      <Dialog
        open={!!active}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        {active && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Onboarding checklist</DialogTitle>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-2">
              <Text size="meta" tone="muted">
                {done} of {steps.length} complete
              </Text>
              {steps.map((step) => {
                const Icon = step.done ? CheckCircle2 : Circle;
                return (
                  <div key={step.id} className="flex flex-col gap-1">
                    <Button
                      variant={step === active ? "secondary" : "quiet"}
                      justify="start"
                      icon={Icon}
                      aria-pressed={step === active}
                      aria-label={step.name + (step.done ? ", complete" : "")}
                      onClick={() => setSelected(step.id)}
                    >
                      {step.name}
                    </Button>
                    {step === active && (
                      <div className="flex flex-col items-start gap-2 py-2 pl-3">
                        <Text size="meta" tone="muted" wrap>
                          {step.description}
                        </Text>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            close();
                            step.onSelect();
                          }}
                        >
                          {step.action}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </DialogBody>
            <DialogFooter>
              <Button
                variant="quiet"
                onClick={() => {
                  close();
                  hide();
                }}
              >
                Hide from sidebar
              </Button>
              <Button onClick={close}>Done</Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

export interface WorkbenchFirstBotProps {
  pitch: boolean;
  onNewBot(): void;
  onSkip?: () => void;
}

/** The first launch shows three overlapping mascot tiles. Subsequent launches keep the New bot action. */
export function WorkbenchFirstBot({ pitch, onNewBot, onSkip }: WorkbenchFirstBotProps) {
  const row = useRef<HTMLDivElement>(null);
  const hide = onSkip
    ? () => {
        focusNext(row.current);
        onSkip();
      }
    : undefined;
  return (
    <HideMenu onHide={hide}>
      {pitch ? (
        <div ref={row} data-workbench-first-bot="card">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="flex shrink-0 -space-x-1" aria-hidden="true">
              {[botA, botE, botM].map((src) => (
                <img key={src} src={src} alt="" width={20} height={20} draggable={false} />
              ))}
            </span>
            <div data-first-bot-title="">Your AI teammate</div>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="primary" data-new-bot="" icon={Plus} onClick={onNewBot}>
              New bot
            </Button>
            {hide && (
              <Button size="sm" variant="quiet" onClick={hide}>
                Skip
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div ref={row} data-workbench-first-bot="quiet">
          <Button size="sm" variant="quiet" icon={Plus} onClick={onNewBot}>
            New bot
          </Button>
        </div>
      )}
    </HideMenu>
  );
}
