// Adapted from T3 Code threadDetailsItems.ts and ThreadDetailsMachineLoad.tsx (3230a8a3, MIT).
// Copyright (c) 2026 T3 Tools Inc. See NOTICE.
import { ChevronDown, ChevronUp, ListFilter, RotateCcw } from "lucide-react";
import { Fragment, type Ref } from "react";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { Meter } from "../feedback/Progress";
import {
  Popover,
  PopoverActions,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
} from "../overlays/Popover";
import { Tooltip } from "../overlays/Tooltip";
import { ActivitySection } from "./ActivityPanel";

/** Arrange the visible sections without losing a way to restore them, even if all are hidden. */
export function ActivityDetailsMenu<Id extends string>({
  items,
  onVisibility,
  onMove,
  onReset,
}: {
  items: readonly { id: Id; label: string; visible: boolean }[];
  onVisibility(id: Id, visible: boolean): void;
  onMove(id: Id, target: Id): void;
  onReset(): void;
}) {
  return (
    <div className="mx-2 flex py-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="quiet" icon={ListFilter}>
            Edit sections
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" aria-label="Activity sections">
          <PopoverHeader title="Activity sections" />
          <PopoverBody>
            {items.map(({ id, label, visible }, index) => (
              <div key={id} className="flex min-w-0 items-center gap-1">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                  <Checkbox
                    checked={visible}
                    onCheckedChange={(next) => onVisibility(id, next === true)}
                  />
                  <Text size="control">{label}</Text>
                </label>
                <IconButton
                  size="sm"
                  label={`Move ${label} up`}
                  disabled={index === 0}
                  onClick={() => onMove(id, items[index - 1]!.id)}
                >
                  <ChevronUp />
                </IconButton>
                <IconButton
                  size="sm"
                  label={`Move ${label} down`}
                  disabled={index + 1 === items.length}
                  onClick={() => onMove(id, items[index + 1]!.id)}
                >
                  <ChevronDown />
                </IconButton>
              </div>
            ))}
          </PopoverBody>
          <PopoverActions>
            <Button variant="quiet" icon={RotateCcw} onClick={onReset}>
              Reset sections
            </Button>
          </PopoverActions>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Aggregate readings for the named computer. A missing reading never appears as 0%. */
export function ActivityMachineLoad({
  computer,
  sectionRef,
  rows,
  unavailable,
}: {
  computer: string;
  sectionRef?: Ref<HTMLElement>;
  rows: readonly { label: string; share: number; detail: string }[];
  unavailable?: boolean;
}) {
  return (
    <ActivitySection
      sectionRef={sectionRef}
      title="Machine load"
      subject={computer}
    >
      {!rows.length ? (
        <Text tone="muted" size="meta" role="status">
          {unavailable
            ? "Resource usage is unavailable."
            : "Reading resource usage…"}
        </Text>
      ) : (
        <div className="grid min-w-0 grid-cols-[auto_minmax(1.5rem,1fr)_auto] items-center gap-x-3 gap-y-2 py-1">
          {rows.map(({ label, share, detail }) => (
            <Fragment key={label}>
              <Text size="control">{label}</Text>
              <Tooltip content={detail}>
                <div>
                  <Meter label={label} share={share} progress />
                </div>
              </Tooltip>
              <Text
                size="control"
                className="text-right tabular-nums"
                aria-label={detail}
              >
                {Math.round(share * 100)}%
              </Text>
            </Fragment>
          ))}
        </div>
      )}
    </ActivitySection>
  );
}
