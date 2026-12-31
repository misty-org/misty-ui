import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { Mark } from "../../icons/Mark";

const BADGE_PX = 28;
const OVERLAP_STEP_PX = 20;
const FALLBACK_MAX_VISIBLE = 5;

function fitMarkCount(availableWidth: number, total: number): number {
  if (total <= 1) return total;
  if (availableWidth <= 0) return Math.min(total, FALLBACK_MAX_VISIBLE);
  const maxSlots = Math.max(1, Math.floor((availableWidth - BADGE_PX) / OVERLAP_STEP_PX) + 1);
  if (total <= maxSlots) return total;
  // Reserve the final slot for the "+N" overflow pill.
  return Math.max(1, maxSlots - 1);
}

export interface MigrationCardProps {
  /** Platform brand mark ids shown as overlapping circular badges top-left; overflows into "+N". */
  marks: readonly string[];
  /** Concise sentence-case title, e.g. "Bring your tasks to Misty". */
  title: string;
  /** Short muted description (one to two lines). */
  description: string;
  /** Full-width soft rounded button label, e.g. "Import tasks". */
  ctaLabel: string;
  /** Optional quiet count or status hint shown beside the title (e.g. "3 found"). */
  badge?: string;
  /** Optional cap on visible marks before "+N" (defaults to fitting available width). */
  maxVisibleMarks?: number;
  /** Opens the focused two-step migration dialog for this sidebar's surface. */
  onAction: () => void;
  /** Dismisses the card via the quiet top-right × button. Omit to hide the close button. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. Defaults to "Dismiss". */
  dismissLabel?: string;
  className?: string;
}

/**
 * Quiet elevated rounded sidebar footer card inviting the user to bring existing work into Misty.
 * Shows overlapping circular platform brand marks top-left up to the available row width with a
 * trailing "+N" overflow badge, an optional quiet × dismiss button top-right, a concise title
 * and 1–2 line description, and a full-width soft rounded CTA button.
 */
export function MigrationCard({
  marks,
  title,
  description,
  ctaLabel,
  badge,
  maxVisibleMarks,
  onAction,
  onDismiss,
  dismissLabel = "Dismiss",
  className,
}: MigrationCardProps) {
  const marksSlotRef = useRef<HTMLDivElement | null>(null);
  const [slotWidth, setSlotWidth] = useState(0);

  useLayoutEffect(() => {
    const el = marksSlotRef.current;
    if (!el) return;
    const update = () => setSlotWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const computedCount = fitMarkCount(slotWidth, marks.length);
  const visibleCount =
    maxVisibleMarks !== undefined
      ? Math.min(marks.length, Math.max(1, maxVisibleMarks))
      : computedCount;
  const visibleMarks = marks.slice(0, visibleCount);
  const overflowCount = Math.max(0, marks.length - visibleMarks.length);

  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="xl"
      data-slot="migration-card"
      className={cn("grid min-w-0 gap-2.5 p-3", className)}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div
          ref={marksSlotRef}
          data-slot="migration-card-marks"
          className="flex min-w-0 flex-1 items-center overflow-hidden"
          aria-hidden="true"
        >
          {visibleMarks.map((markId, index) => (
            <span
              key={markId}
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border border-edge-faint bg-charcoal-bg",
                index > 0 && "-ml-2",
              )}
            >
              <Mark of={markId} size={14} />
            </span>
          ))}
          {overflowCount > 0 ? (
            <span
              data-slot="migration-card-marks-overflow"
              className="-ml-2 flex size-7 shrink-0 items-center justify-center rounded-full border border-edge-faint bg-charcoal-bg text-micro font-medium text-cream-muted"
            >
              +{overflowCount}
            </span>
          ) : null}
        </div>
        {onDismiss ? (
          <IconButton
            label={dismissLabel}
            variant="quiet"
            size="sm"
            data-slot="migration-card-dismiss"
            onClick={onDismiss}
          >
            <X />
          </IconButton>
        ) : null}
      </div>

      <div className="grid min-w-0 gap-1">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <Text size="control" weight="medium" tone="bright" className="min-w-0">
            {title}
          </Text>
          {badge ? (
            <Text size="caption" tone="muted" className="shrink-0">
              {badge}
            </Text>
          ) : null}
        </div>
        <Text size="meta" tone="muted" wrap className="line-clamp-2">
          {description}
        </Text>
      </div>

      <Button
        variant="secondary"
        fill
        data-slot="migration-card-cta"
        onClick={onAction}
      >
        {ctaLabel}
      </Button>
    </Surface>
  );
}
