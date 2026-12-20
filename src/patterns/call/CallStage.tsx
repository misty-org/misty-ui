import { Hand, HeadphoneOff, MicOff, Phone, SignalLow, Smile } from "lucide-react";
import * as React from "react";

import { useTouch } from "../../lib/FormFactor";
import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { SplitButton } from "../../controls/SplitButton";
import { Emoji } from "../../display/Emoji";
import { Text } from "../../display/Text";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { Popover, PopoverContent, PopoverTrigger } from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import { RailDeviceMenu, useAudioRail } from "./RailAudioControls";

/** How many columns the tiles take, by how many people are in the call. */
function columns(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count <= 4) return "grid-cols-2";
  if (count <= 6) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 sm:grid-cols-4";
}

export interface CallStageProps {
  /**
   * The tile everyone is looking at (a shared screen, a person picked), drawn large with the rest
   * of the tiles in a strip beside it. Without it every tile shares the stage equally.
   */
  focus?: React.ReactNode;
  /**
   * Floating corner self-view tile in a 1-on-1 call (Google Meet style), rendered over the bottom
   * right of the stage without splitting the remote participant 50/50.
   */
  pip?: React.ReactNode;
  /** The call's tiles (`CallTile`), one per person. */
  children: React.ReactNode;
  /**
   * The call has lost its connection and is getting it back: every tile dims until it does. Say so
   * in words beside it (a notice), since dimming alone doesn't tell why.
   */
  dimmed?: boolean;
  /** Layout only. */
  className?: string;
}

/**
 * Where a call's people are seen, in a voice channel's call: every tile
 * shares the stage, in columns that fit how many there are (one fills it, two side by side, then a
 * grid, up to eight), with an odd last tile in a pair of columns taking the whole row. With
 * `focus`, that tile fills the stage and the rest sit in a responsive strip beside/below it
 * without remounting the tiles. It fills its parent; the call's controls (`CallBar`) go under it.
 */
export function CallStage({ focus, pip, children, dimmed = false, className }: CallStageProps) {
  const count = React.Children.count(children);
  const dim = "transition-opacity duration-300 data-[dimmed]:opacity-45";
  return (
    <div
      data-slot="call-stage"
      data-dimmed={dimmed || undefined}
      data-focus={focus ? "" : undefined}
      aria-busy={dimmed || undefined}
      className={cn(
        "relative grid min-h-0 flex-1 gap-3",
        focus
          ? "grid-cols-1 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_13rem] lg:grid-rows-1"
          : "grid-cols-1 grid-rows-1",
        dim,
        className,
      )}
    >
      {focus ? (
        <div data-slot="call-stage-focus" className="grid min-h-0 [&>*]:h-full">
          {focus}
        </div>
      ) : null}
      <div
        data-slot="call-stage-tiles"
        className={
          focus
            ? "flex min-h-0 flex-row gap-3 overflow-auto [scrollbar-width:none] lg:flex-col [&>*]:aspect-video [&>*]:w-44 [&>*]:flex-none lg:[&>*]:w-full"
            : cn(
                "grid min-h-0 flex-1 auto-rows-fr gap-3",
                columns(count),
                count > 1 && count <= 4 && "[&>*:last-child:nth-child(odd)]:col-span-2",
              )
        }
      >
        {children}
      </div>
      {pip ? (
        <div
          data-slot="call-stage-pip"
          className="absolute right-3 bottom-3 z-[var(--stack-raised)] aspect-video w-52 max-w-[36%] overflow-hidden rounded-xl"
        >
          {pip}
        </div>
      ) : null}
    </div>
  );
}

export interface CallTileProps {
  /** Who it is, at its foot. */
  name: string;
  /** Their camera or a shared screen, a `video` element: it fills the tile. */
  picture?: React.ReactNode;
  /** Shown in the middle when there is no picture: their avatar, at `lg`. */
  face?: React.ReactNode;
  /** In place of a picture or a face, such as a shared screen waiting to be watched. */
  children?: React.ReactNode;
  /** How the picture fills the tile: a camera covers it, a screen is shown whole. */
  fit?: "cover" | "contain";
  /**
   * The picture is the person's own camera: shown mirrored, as a mirror shows them and as every
   * call app shows its self-view, while everyone else sees it the right way round. Never for a
   * shared screen or anyone else's camera.
   */
  mirror?: boolean;
  /** Talking now: a ring in the done tone, as `VoicePerson` draws it in the sidebar. */
  speaking?: boolean;
  /** Their microphone is off: a crossed-out microphone by the name. */
  muted?: boolean;
  /** They hear nothing of the call: crossed-out headphones by the name. */
  deafened?: boolean;
  /**
   * Their connection is poor, so their picture or voice may stutter: a low signal mark and the words
   * at the tile's bottom right, in the waiting tone. Leave it off while the connection is fine.
   */
  weak?: boolean;
  /**
   * Their hand is up: a ring in the waiting tone (unless they're talking) and a hand before their
   * name, until they or someone lowers it.
   */
  hand?: boolean;
  /**
   * Where their raised hand stands in line, 1 being first, shown after the hand while more than
   * one hand is up. Leave it off while theirs is the only one.
   */
  handPlace?: number;
  /**
   * A reaction they just sent, rising off the tile and fading. Give each a new `key` so the same
   * emoji twice plays twice; leave it off once it has played.
   */
  reaction?: { key: string | number; emoji: string };
  /**
   * How far the picture is zoomed in, 1 being whole. Above 1 the picture grows inside the tile,
   * which scrolls to move around it: for reading a shared screen.
   */
  zoom?: number;
  /** IconButtons at its top right, shown while it is hovered or holds focus. */
  actions?: React.ReactNode;
  /** Double-click handler (e.g., pin/unpin tile). */
  onDoubleClick?: React.MouseEventHandler<HTMLElement>;
  /** Right-click handler (e.g., participant volume/moderation menu). */
  onContextMenu?: React.MouseEventHandler<HTMLElement>;
  /** Layout only. */
  className?: string;
}

/**
 * One person in a call, in a `CallStage`: their camera or shared screen filling a rounded tile,
 * else their face in the middle of a quiet well, and their name at its foot on a dark chip so it
 * reads over any picture. Whoever is talking is ringed cleanly. The tile's own buttons
 * (full screen, stop watching) show on hover at its top right.
 */
export function CallTile({
  name,
  picture,
  face,
  children,
  fit = "cover",
  mirror = false,
  speaking = false,
  muted = false,
  deafened = false,
  weak = false,
  hand = false,
  handPlace,
  reaction,
  zoom = 1,
  actions,
  onDoubleClick,
  onContextMenu,
  className,
}: CallTileProps) {
  const scroller = React.useRef<HTMLDivElement | null>(null);
  const drag = React.useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const zoomed = Boolean(picture && zoom > 1);
  return (
    <figure
      data-slot="call-tile"
      data-speaking={speaking || undefined}
      data-hand={(hand && !speaking) || undefined}
      aria-label={speaking ? `${name}, speaking` : name}
      onDoubleClick={onDoubleClick}
      onContextMenu={onContextMenu}
      className={cn(
        "group/tile relative m-0 flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-xl",
        "bg-[var(--misty-theme-card)] outline-[length:var(--hairline)] outline-solid outline-[var(--misty-theme-border)]",
        "data-[speaking]:outline-2 data-[speaking]:-outline-offset-2 data-[speaking]:outline-[var(--misty-theme-text-bright)]",
        "data-[hand]:outline-2 data-[hand]:-outline-offset-2 data-[hand]:outline-[var(--tone-waiting)]",
        className,
      )}
    >
      {picture ? (
        <div
          ref={scroller}
          onPointerDown={(event) => {
            if (!zoomed || event.button !== 0 || !scroller.current) return;
            drag.current = {
              x: event.clientX,
              y: event.clientY,
              left: scroller.current.scrollLeft,
              top: scroller.current.scrollTop,
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current || !scroller.current) return;
            scroller.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
            scroller.current.scrollTop = drag.current.top - (event.clientY - drag.current.y);
          }}
          onPointerUp={(event) => {
            if (drag.current && event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId);
            }
            drag.current = null;
          }}
          className={cn(
            "absolute inset-0 [scrollbar-width:none]",
            zoomed ? "cursor-grab overflow-auto active:cursor-grabbing" : "overflow-hidden",
          )}
        >
          <div
            className={cn(
              fit === "cover"
                ? "[&>:is(video,img)]:size-full [&>:is(video,img)]:object-cover"
                : "[&>:is(video,img)]:size-full [&>:is(video,img)]:object-contain",
              mirror && "[&>video]:-scale-x-100",
            )}
            style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}
          >
            {picture}
          </div>
        </div>
      ) : (
        (children ?? face)
      )}
      {reaction ? (
        <span
          key={reaction.key}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 text-display animate-[misty-rise-fade_2.4s_ease-out_forwards] motion-reduce:animate-none"
        >
          <Emoji emoji={reaction.emoji} />
        </span>
      ) : null}
      <figcaption
        className={cn(
          "pointer-events-none absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] min-w-0 items-center gap-1.5",
          "rounded-md bg-black/55 px-2 py-0.5 text-caption text-white backdrop-blur-sm",
        )}
      >
        {hand ? (
          <span className="flex shrink-0 items-center gap-0.5 text-[var(--tone-waiting)]">
            <Hand
              aria-label={handPlace ? `Hand raised, ${ordinal(handPlace)} in line` : "Hand raised"}
            />
            {handPlace ? <span aria-hidden="true">{handPlace}</span> : null}
          </span>
        ) : null}
        {muted ? <MicOff aria-label="Muted" className="shrink-0" /> : null}
        {deafened ? <HeadphoneOff aria-label="Deafened" className="shrink-0" /> : null}
        <OverflowFadeText className="min-w-0">{name}</OverflowFadeText>
      </figcaption>
      {weak ? (
        <span
          title="Weak connection"
          aria-label="Weak connection"
          className={cn(
            "pointer-events-none absolute top-2 left-2 flex size-7 items-center justify-center",
            "rounded-md bg-black/55 text-[var(--tone-waiting)] backdrop-blur-sm",
          )}
        >
          <SignalLow aria-hidden="true" className="shrink-0" />
        </span>
      ) : null}
      {actions ? (
        <div
          className={cn(
            "absolute top-2 right-2 flex items-center gap-0.5 rounded-lg bg-black/55 p-0.5 text-white backdrop-blur-sm",
            "opacity-0 transition-opacity duration-150 group-hover/tile:opacity-100 group-focus-within/tile:opacity-100",
            "[&_[data-slot=button]]:text-white",
          )}
        >
          {actions}
        </div>
      ) : null}
    </figure>
  );
}

function ordinal(place: number): string {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  return `${place}${["th", "st", "nd", "rd"][place % 10] ?? "th"}`;
}

export interface CallBarProps {
  /** Its accessible name, such as "Call controls". */
  label?: string;
  /**
   * The call's controls as IconButtons: microphone, camera, screen, then the rest, with a
   * `ToolbarDivider`'s space before Leave (`variant="danger"`).
   */
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
}

/**
 * A call's controls in one centered row under its `CallStage`, the same in every place the call
 * shows (a voice channel's page, the sidebar's call dock, full screen). It never wraps; Leave, a `CallLeave`, comes
 * last.
 */
export function CallBar({ label = "Call controls", children, className }: CallBarProps) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-slot="call-bar"
      className={cn("flex flex-none items-center justify-center gap-1 pt-3", className)}
    >
      {children}
    </div>
  );
}

export interface CallLeaveProps {
  onClick: () => void;
  /** Its tooltip and accessible name. Defaults to "Leave". */
  label?: string;
  disabled?: boolean;
  /**
   * Set quiet among quiet buttons (`CallDockCard`'s row): the hang-up glyph in the danger tone on a
   * faint wash of it, filling the close red only under the pointer. A call's own bar keeps the solid
   * red.
   */
  quiet?: boolean;
}

/**
 * The hang-up glyph: a phone laid on its side, as every call app ends or declines a call. `CallLeave`
 * draws it; a labeled Decline takes it as its `icon` with `variant="hang-up"`. Never a crossed-out
 * phone.
 */
export function HangUpGlyph({
  className,
  ...props
}: {
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  return <Phone {...props} className={cn("rotate-[135deg]", className)} />;
}

/**
 * Hanging up: the last button of a `CallBar`, and the one a call's dock and mini player offer. A phone
 * laid on its side, white on the window's close red, as every call app ends a call, so it reads
 * apart from the call's other buttons at a glance; `quiet` in the sidebar's call dock, where it
 * fills red only under the pointer. Never a crossed-out phone, and never anywhere but a call.
 */
export function CallLeave({ onClick, label = "Leave", disabled, quiet = false }: CallLeaveProps) {
  return (
    <IconButton
      label={label}
      variant={quiet ? "hang-up-quiet" : "hang-up"}
      disabled={disabled}
      onClick={onClick}
    >
      <HangUpGlyph />
    </IconButton>
  );
}

export interface CallControlProps {
  /** What pressing it does now, such as "Mute" or "Turn camera on": its accessible name and tooltip. */
  label: string;
  /** The glyph for its state now: a microphone, or a crossed-out one while muted. */
  children: React.ReactNode;
  /**
   * The thing is off (muted, camera off). The button fills, white in the dark theme and black in the
   * light one, so being muted reads at a glance from across the room, not only from the glyph.
   */
  off?: boolean;
  /**
   * Bare until it is off, with no fill at rest, as in the profile row at the sidebar's foot, where
   * the window stays quiet and only a muted microphone or deafened sound fills. A call's own bar
   * keeps the soft fill.
   */
  quiet?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  /** The device menu's name, such as "Audio devices". Needed with `menu`. */
  menuLabel?: string;
  /**
   * The menu its chevron opens, as menu rows (a `MenuRadioGroup` of devices, a
   * `MenuCheckItem`): which microphone, speaker or camera the call uses. Without it there is no
   * chevron.
   */
  menu?: React.ReactNode;
  /** The device menu open or shut, for opening it from elsewhere (a notice's action). */
  menuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
  /** Which side of the control its device menu opens on. Default "top", above a call bar. */
  menuSide?: "top" | "bottom";
  /** Discord-style split control: both halves are bare at rest and only the one under the pointer fills, with a 1px gap between them; off keeps a soft fill on the main half rather than primary. */
  joined?: boolean;
}

/**
 * One of a call's own toggles in its `CallBar`, the microphone or the camera: the button that turns
 * it on and off, filled while off so the state reads at a glance, and, with `menu`, a chevron
 * joined to it that opens the devices to pick from, above the bar. Other buttons in the bar (share
 * screen, full screen, Leave) stay plain IconButtons. Outside a call's bar (the profile row at the
 * sidebar's foot) it is `quiet`: bare until it is off.
 *
 * ```tsx
 * <CallControl label={micOn ? "Mute" : "Unmute"} off={!micOn} onClick={toggleMic}
 *   menuLabel="Audio devices" menu={<MenuRadioGroup value={mic} onValueChange={pick}>…</MenuRadioGroup>}>
 *   {micOn ? <Mic /> : <MicOff />}
 * </CallControl>
 * ```
 */
export function CallControl({
  label,
  children,
  off = false,
  quiet = false,
  onClick,
  disabled,
  menuLabel,
  menu,
  menuOpen,
  onMenuOpenChange,
  menuSide = "top",
  joined = false,
}: CallControlProps) {
  const rail = useAudioRail();
  const variant = joined ? "quiet" : off ? "primary" : quiet ? "quiet" : "secondary";
  const button = (
    <IconButton
      label={label}
      hint={rail && menu ? `${label} · Right-click for ${(menuLabel ?? "devices").toLowerCase()}` : undefined}
      aria-keyshortcuts={rail && menu ? "Shift+F10" : undefined}
      variant={variant}
      aria-pressed={off}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </IconButton>
  );
  if (!menu) return button;
  if (rail) return disabled ? button : (
    <RailDeviceMenu label={menuLabel ?? label} menu={menu}>{button}</RailDeviceMenu>
  );
  return (
    <SplitButton label={label} joined={joined}>
      {button}
      <DropdownMenu open={menuOpen} onOpenChange={onMenuOpenChange}>
        <MenuTrigger iconOnly chevron variant={variant} label={menuLabel ?? label} />
        <DropdownMenuContent side={menuSide} align="center" width="lg">
          {menu}
        </DropdownMenuContent>
      </DropdownMenu>
    </SplitButton>
  );
}

export interface CallReactionsProps {
  /** The reactions offered, each with its name for its tooltip and accessible name. */
  reactions: { emoji: string; label: string }[];
  /** Sends one into the call. The row stays open, so several can go in a row. */
  onPick: (emoji: string) => void;
  disabled?: boolean;
  /** Bare at rest, among quiet buttons (`CallDockCard`'s row). A call's own bar keeps the fill. */
  quiet?: boolean;
}

/**
 * Reactions in a call: a button in its `CallBar` that opens one row of emoji above it. A pick rises
 * off the sender's tile for everyone (`CallTile`'s `reaction`) and fades; nothing is kept.
 */
export function CallReactions({ reactions, onPick, disabled, quiet = false }: CallReactionsProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton label="Reactions" variant={quiet ? "quiet" : "secondary"} disabled={disabled}>
          <Smile />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent kind="list" side="top" align="center" size="md">
        <div role="group" aria-label="Reactions" className="flex items-center gap-0.5">
          {reactions.map((reaction) => (
            <IconButton key={reaction.emoji} label={reaction.label} onClick={() => onPick(reaction.emoji)}>
              <span aria-hidden="true" className="text-title">
                <Emoji emoji={reaction.emoji} />
              </span>
            </IconButton>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface LobbyFace {
  /** Stable id: the face that arrives is the one whose id is new. */
  id: string;
  /** Their name, in the face's tooltip. */
  name: string;
  /** Their face: an `Avatar` at the row's `size`, with no presence dot. */
  face: React.ReactNode;
}

/** How many faces show at once before the rest are counted. */
const lobbyFacesShown = 3;

/**
 * Who is in the call before you join, as overlapping faces cut out of one another by a ring of the
 * page's color. With more people than fit, the faces turn: every few seconds the first leaves, the
 * rest move along and the next slides in on the end, while the "+N" tag of everyone not showing
 * stays put on top. With reduced motion, or when everyone fits, nothing moves. The turning is the
 * only timer: it animates a picture, it does not ask anything for fresh data.
 */
export function LobbyFaces({
  people,
  size = "lg",
  className,
}: {
  people: LobbyFace[];
  /** The faces' `Avatar` size: `xl` while they lead the lobby, `lg` under your camera. */
  size?: "lg" | "xl";
  className?: string;
}) {
  const [start, setStart] = React.useState(0);
  const count = people.length;
  const turns = count > lobbyFacesShown;

  React.useEffect(() => {
    if (!turns) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setStart((value) => (value + 1) % count), 2200);
    return () => window.clearInterval(timer);
  }, [turns, count]);

  if (count === 0) return null;
  const shown = turns
    ? Array.from({ length: lobbyFacesShown }, (_, index) => people[(start + index) % count])
    : people;
  const more = count - shown.length;
  return (
    <span data-slot="lobby-faces" className={cn(
      "flex items-center -space-x-2",
      "@max-[21rem]/lobby:[&_[data-slot=avatar]]:size-10!",
      "@max-[21rem]/lobby:[&_[data-slot=avatar-fallback]]:text-control!",
      className,
    )}>
      {shown.map((person) => (
        <Tooltip key={person.id} content={person.name}>
          <span className="flex rounded-full ring-2 ring-charcoal-bg animate-[misty-face-in_500ms_ease-out_both] motion-reduce:animate-none">
            {person.face}
          </span>
        </Tooltip>
      ))}
      {more > 0 ? (
        <span
          data-size={size}
          className="relative z-10 flex h-10 min-w-10 data-[size=xl]:h-18 data-[size=xl]:min-w-18 items-center justify-center rounded-full bg-charcoal-card px-3 ring-2 ring-charcoal-bg @max-[21rem]/lobby:h-10! @max-[21rem]/lobby:min-w-10! @max-[21rem]/lobby:px-1">
          <Text size="meta" tone="muted" weight="medium" bare>
            +{more}
          </Text>
        </span>
      ) : null}
    </span>
  );
}

export interface CallLobbyProps {
  /** Your camera, as a `CallTile`, only while it is on. */
  preview?: React.ReactNode;
  /** Who is there now, as a `LobbyFaces`; while no one is, your own face or nothing. */
  faces?: React.ReactNode;
  /** Where you're about to go. Leave it out where a sheet's header already names it. */
  title?: string;
  /** Who is there, in words: "Ana and Sam are here", "No one’s here yet". */
  line: string;
  /** The microphone and camera controls, before Join. */
  controls: React.ReactNode;
  /** The one action, Join, as a primary `Button`. */
  action: React.ReactNode;
  /** Layout only. */
  className?: string;
}

/**
 * Before joining a call: who is there, and the way in. One centered column of the faces
 * (`LobbyFaces`), the name, a line saying who is there, then one row of the microphone, the camera
 * and Join. Your own picture shows only while your camera is on. On a touch screen it fills a
 * `BottomSheet`, with Join taking the rest of the row. Device choices live in the controls' own
 * menus, never as rows of their own.
 */
export function CallLobby({ preview, faces, title, line, controls, action, className }: CallLobbyProps) {
  const touch = useTouch();
  return (
    <div
      data-slot="call-lobby"
      className={cn(
        "@container/lobby flex min-h-0 min-w-0 w-full flex-1 flex-col items-center overflow-y-auto",
        touch ? "px-4 pb-4" : "px-3 py-6",
        className,
      )}
    >
      <div className={cn(
        "my-auto flex w-full max-w-md flex-col items-center gap-3 text-center",
        !touch && "@xs/lobby:px-3",
      )}>
        {preview ? <div className="grid aspect-video w-full mb-3 [&>*]:h-full">{preview}</div> : null}
        {faces}
        {title ? (
          <h2 className="m-0 min-w-0 max-w-full">
            <Text size="display" weight="semibold" tone="bright" wrap className="@max-[21rem]/lobby:text-title">
              {title}
            </Text>
          </h2>
        ) : null}
        <Text size="body" tone="muted" wrap>
          {line}
        </Text>
        <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-2">
          {controls}
          <div className={touch ? "grid flex-1" : "grid"}>{action}</div>
        </div>
      </div>
    </div>
  );
}
