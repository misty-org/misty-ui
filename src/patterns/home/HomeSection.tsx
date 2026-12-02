import type { ComponentPropsWithoutRef, ComponentType, ReactNode } from "react";
import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { homeDividedClass, homePanelClass, homeSectionClass } from "./home_layout";

/**
 * The one heading every block on a Space's home wears: a title, its count, an optional dot
 * when something waits for the person, and an action at the far end. `detail` is a muted line
 * beside the title ("4 assigned to you") in place of the count. `ruled` makes it the head of a
 * column of the page, as Kaneo's home heads Up next and Activity: a larger title and a hairline
 * under it across the column.
 */
export function HomeSectionHead(props: {
  title: string;
  count?: number;
  detail?: ReactNode;
  attention?: boolean;
  action?: ReactNode;
  ruled?: boolean;
}) {
  return (
    <header
      className={cn(
        "flex min-h-8 items-center justify-between gap-3",
        props.ruled && "border-b border-charcoal-border pb-2.5",
      )}
    >
      <span className="flex min-w-0 items-baseline gap-2">
        <Text
          as="h2"
          bare
          size={props.ruled ? "body" : "meta"}
          tone={props.ruled ? "bright" : "default"}
          weight="semibold"
          className="m-0 flex shrink-0 items-center gap-2"
        >
          {props.attention && <OverviewDot status="needs-you" />}
          {props.title}
          {props.count && !props.detail ? <span className="tabular-nums">{props.count}</span> : null}
        </Text>
        {props.detail ? (
          <Text size="meta" tone="muted">
            {props.detail}
          </Text>
        ) : null}
      </span>
      {props.action ? (
        <Text as="div" bare tone="muted" className="-mr-1.5 flex items-center gap-1">
          {props.action}
        </Text>
      ) : null}
    </header>
  );
}

/**
 * A block of a Space's home: its heading, then whatever it holds. `panel` sets it in a card with a
 * hairline edge, for the overview's blocks that sit two to a row, so they read as their own
 * places on the page. `divided` draws a hairline above it, for the block that starts a new part
 * of the page (the Space's own things under its overview).
 */
export function HomeSection(props: {
  title: string;
  count?: number;
  detail?: ReactNode;
  attention?: boolean;
  action?: ReactNode;
  ruled?: boolean;
  panel?: boolean;
  divided?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { children, className, panel = false, divided = false, ...head } = props;
  return (
    <Surface
      as="section"
      aria-label={props.title}
      tone={panel ? "card" : "none"}
      edge={panel ? "hairline" : "none"}
      radius={panel ? "xl" : "none"}
      className={cn(
        homeSectionClass,
        panel && homePanelClass,
        divided && homeDividedClass,
        className,
      )}
    >
      <HomeSectionHead {...head} />
      {children}
    </Surface>
  );
}

/**
 * A chat's or run's state as a small dot in its color: blue and breathing while it works, amber
 * while it waits on the person, red when it failed.
 */
export function OverviewDot({ status }: { status: string | undefined }) {
  const tone =
    status === "working"
      ? "working"
      : status === "needs-you"
        ? "waiting"
        : status === "failed"
          ? "failed"
          : undefined;
  return (
    <Text bare tone={tone} className="inline-flex shrink-0">
      <Surface
        as="span"
        tone="none"
        radius="full"
        className={cn(
          "size-1.5 shrink-0 bg-current",
          status === "working" &&
            "animate-[misty-breathe_1.6s_ease-in-out_infinite] motion-reduce:animate-none",
        )}
      />
    </Text>
  );
}

/**
 * A page or topic on a home, as a small chip: its icon, then its name, on a faint fill with no
 * edge, washing under the pointer. A row of them wraps (`homeChipsClass`), so the home reads as
 * a page rather than a grid of boxes. `pressed` marks the one picked, for chips that pick (the
 * app launcher's categories); chips that open a page leave it out. Without `icon` it is its name
 * alone, as the launcher's categories are.
 */
export function PlaceChip({
  icon: Icon,
  label,
  pressed,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  pressed?: boolean;
}) {
  return (
    <Surface
      as={Pressable}
      tone="faint"
      radius="lg"
      wash="control"
      data-selected={pressed || undefined}
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-8 max-w-full min-w-0 items-center gap-2 px-3 text-control",
        pressed ? "text-cream-bright" : "text-cream-muted",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      <OverflowFadeText>{label}</OverflowFadeText>
    </Surface>
  );
}
