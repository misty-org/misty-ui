import { Eye, EyeOff, GripVertical, ListFilter, RotateCcw } from "lucide-react";
import { Fragment, useId, type Ref } from "react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { RowItem } from "../display/RowItem";
import { Text } from "../display/Text";
import { Meter } from "../feedback/Progress";
import { usePointerReorder } from "../hooks/use_pointer_reorder";
import { OverflowFadeText } from "../layout/OverflowFadeText";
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
  const scope = useId();
  const reorder = usePointerReorder<HTMLDivElement>({
    scope,
    axis: "y",
    getDrag: (id) => {
      const item = items.find((entry) => entry.id === id);
      return item ? { id, label: item.label } : null;
    },
    onDrop: (drag, target) => {
      if (drag.id !== target) onMove(drag.id as Id, target as Id);
    },
    onKeyboardMove: (id, direction) => {
      const index = items.findIndex((entry) => entry.id === id);
      const target = items[index + direction];
      if (index >= 0 && target) onMove(id as Id, target.id);
    },
  });
  return (
    <div className="mx-2 flex py-2">
      <Popover modal={false}>
        <PopoverTrigger asChild>
          <Button variant="quiet" icon={ListFilter}>
            Edit sections
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" align="end" aria-label="Activity sections">
          <PopoverHeader title="Activity sections" />
          <PopoverBody>
            <div {...reorder} className="flex flex-col gap-0.5">
              {items.map(({ id, label, visible }) => (
                <div key={id} data-reorder-item={id}>
                  <RowItem
                    hover="control"
                    data-reorder-handle=""
                    data-reorder-preview=""
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical
                      aria-hidden
                      className="size-(--ui-icon-detail) shrink-0 text-cream-muted opacity-60"
                    />
                    <OverflowFadeText
                      className={
                        visible
                          ? "min-w-0 flex-1 text-control"
                          : "min-w-0 flex-1 text-control text-cream-muted opacity-65"
                      }
                    >
                      {label}
                    </OverflowFadeText>
                    <IconButton
                      size="sm"
                      label={visible ? `Hide ${label}` : `Show ${label}`}
                      data-row-control=""
                      data-reorder-ignore=""
                      className={
                        visible
                          ? "relative text-cream"
                          : "relative text-cream-muted opacity-55"
                      }
                      onClick={() => onVisibility(id, !visible)}
                    >
                      {visible ? <Eye /> : <EyeOff />}
                    </IconButton>
                  </RowItem>
                </div>
              ))}
            </div>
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
        <Text tone="muted" size="meta" role="status" wrap>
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
