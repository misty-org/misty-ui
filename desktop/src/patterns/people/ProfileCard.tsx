import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { FaceEdit } from "../../controls/FaceEdit";
import { ImagePlus, Pencil, Plus } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../classNames";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { RowGroup } from "../../layout/RowGroup";
import { SheetMenuItem } from "../../overlays/ActionSheet";
import { useMenuKind } from "../../overlays/popupStyles";

/**
 * The profile card's banner, edge to edge across its top: the person's own picture, cropped to
 * `profileBannerSize`. With none it is a quiet fill, or a wash of `tone` (a tone name, such as a Space's) for a place with no banner picture. `onChange` adds the button that changes it,
 * shown while the banner is hovered or holds focus, over its top right corner.
 *
 * ```tsx
 * <DropdownMenuContent kind="card">
 *   <ProfileCardBanner src={banner} onChange={pickBanner} />
 *   <ProfileCardHeader face={…} />
 *   <ProfileCardName name="ana" line="Misty Cloud" status={<ProfileCardStatus … />} />
 *   <ProfileCardGroup><MenuItem … /></ProfileCardGroup>
 * </DropdownMenuContent>
 * ```
 */
export function ProfileCardBanner({
  src,
  tone,
  onChange,
  changeLabel,
}: {
  src?: string | null;
  tone?: string;
  onChange?: () => void;
  changeLabel?: string;
}) {
  return (
    <div
      className="group/banner relative h-24 w-full flex-none overflow-hidden bg-charcoal-active"
      style={
        tone && !src
          ? {
              background: `linear-gradient(135deg, color-mix(in srgb, var(--color-tone-${tone}) 55%, var(--misty-theme-card)), color-mix(in srgb, var(--color-tone-${tone}) 18%, var(--misty-theme-card)))`,
            }
          : undefined
      }
    >
      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          className="block size-full object-cover"
        />
      ) : null}
      {onChange ? (
        <span className="absolute top-2 right-2 opacity-0 transition-opacity group-hover/banner:opacity-100 group-focus-within/banner:opacity-100">
          <IconButton
            variant="overlay"
            label={changeLabel ?? (src ? "Change banner" : "Add a banner")}
            onClick={onChange}
          >
            {src ? <Pencil /> : <ImagePlus />}
          </IconButton>
        </span>
      ) : null}
    </div>
  );
}

/**
 * Under the banner: the person's face, large (an xl Avatar in a `PresenceFace` with `face="xl"`),
 * centered and set half into the banner on a plate of the card's own color. Their name, line and
 * status follow in `ProfileCardName`, centered under it. `onFaceEdit` lays a `FaceEdit` over the
 * face, so hovering it shows the pencil that changes the picture.
 */
export function ProfileCardHeader({
  face,
  onFaceEdit,
  faceEditLabel,
}: {
  face: ReactNode;
  onFaceEdit?: () => void;
  faceEditLabel?: string;
}) {
  return (
    <div className="flex justify-center px-3">
      <span className="-mt-10 inline-flex flex-none rounded-full bg-charcoal-card p-1">
        {onFaceEdit ? (
          <span className="relative inline-flex">
            {face}
            <FaceEdit onEdit={onFaceEdit} label={faceEditLabel} />
          </span>
        ) : (
          face
        )}
      </span>
    </div>
  );
}

/**
 * The person's custom status as a bubble under their name: its emoji and words, or, with none
 * set, a muted "Set a status". Choosing it opens where the status is set. It is a row of the card's
 * menu, so the keyboard reaches it like the others.
 */
export function ProfileCardStatus({
  emoji,
  text,
  placeholder = "Set a status",
  onSelect,
}: {
  emoji?: string;
  text?: string;
  placeholder?: string;
  onSelect: () => void;
}) {
  const set = Boolean(emoji || text);
  const sheet = useMenuKind() === "sheet";
  const className = cn(
    "flex min-h-8 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl bg-row-hover px-3 py-1.5 outline-none",
    "hover:bg-control-active focus:bg-control-active data-highlighted:bg-control-active",
    set ? "text-cream" : "text-cream-muted",
    "hover:text-cream-bright focus:text-cream-bright data-highlighted:text-cream-bright",
  );
  const content = (
    <>
      {set ? (
        emoji ? (
          <Text bare size="control" className="flex-none">
            {emoji}
          </Text>
        ) : null
      ) : (
        <Plus aria-hidden="true" />
      )}
      <Text size="meta" lines={2} className="min-w-0">
        {set ? text || "" : placeholder}
      </Text>
    </>
  );
  if (sheet) {
    return (
      <SheetMenuItem onSelect={onSelect} className={cn(className, "active:bg-control-active")}>
        {content}
      </SheetMenuItem>
    );
  }
  return (
    <DropdownMenuPrimitive.Item onSelect={onSelect} className={className}>
      {content}
    </DropdownMenuPrimitive.Item>
  );
}

/**
 * The person's name, centered under their face, then one quiet line under it (their server, or
 * their handle), then their status bubble (`ProfileCardStatus`).
 */
export function ProfileCardName({
  name,
  line,
  status,
}: {
  name: ReactNode;
  line?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-3 pt-2 pb-3 text-center">
      <Text size="title" weight="semibold" tone="bright" className="max-w-full">
        {name}
      </Text>
      {line ? (
        <Text size="meta" tone="muted" className="max-w-full">
          {line}
        </Text>
      ) : null}
      {status ? (
        <div className="mt-2 flex max-w-full justify-center">{status}</div>
      ) : null}
    </div>
  );
}

/**
 * A group of the card's rows (MenuItem, MenuSubmenu): a RowGroup set into the card, apart from
 * the next group by a step: the person's own (Edit profile, Status), the account's, then help and
 * signing out. A group that can grow long (the Spaces or projects to switch between) is `scroll`: it
 * keeps its place in the card and scrolls inside once it reaches 324px. A group that leads the
 * card, with no header over it, keeps the same step from the card's top edge as from its sides.
 */
export function ProfileCardGroup({
  children,
  scroll = false,
}: {
  children: ReactNode;
  scroll?: boolean;
}) {
  return (
    <RowGroup
      className={cn(
        "mx-(--ui-card-inset) mb-(--ui-card-inset) first:mt-(--ui-card-inset)",
        scroll && "max-h-72 overflow-y-auto",
      )}
    >
      {children}
    </RowGroup>
  );
}

/**
 * The banner's size in pixels, the one it is cropped and scaled to when it's uploaded: 3:1, sharp
 * on the card (324 by 108) at more than four times over. A picture smaller than this keeps its own
 * size at the same shape.
 */
export const profileBannerSize = { width: 1500, height: 500 } as const;

/**
 * A person's profile column beside a channel: their banner, xl face centered half into it, name,
 * status line, primary actions (Message, Block), and structured detail sections below.
 */
export function PersonProfile({
  banner,
  face,
  name,
  handle,
  line,
  actions,
  children,
}: {
  banner?: string | null;
  face: ReactNode;
  name: ReactNode;
  handle?: ReactNode;
  line?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <aside
      aria-label="Profile"
      className="misty-scrollbar-flush misty-scrollbar-stable flex h-full min-h-0 flex-1 flex-col overflow-y-auto"
    >
      <ProfileCardBanner src={banner} />
      <div className="flex justify-center px-3">
        <span className="-mt-10 inline-flex flex-none rounded-full bg-charcoal-bg p-1">
          {face}
        </span>
      </div>
      <div className="flex flex-col items-center gap-1 px-4 pt-2 pb-3 text-center">
        <Text size="title" weight="semibold" tone="bright" className="max-w-full">
          {name}
        </Text>
        {handle ? (
          <Text size="meta" tone="muted" className="max-w-full">
            {handle}
          </Text>
        ) : null}
        {line ? (
          <Text size="meta" tone="default" wrap className="mt-1 max-w-full">
            {line}
          </Text>
        ) : null}
        {actions ? <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="grid gap-4 px-4 pb-5">{children}</div> : null}
    </aside>
  );
}

/** One labelled section inside a `PersonProfile` (Roles, Joined, About, Note). */
export function PersonProfileSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-1.5 border-t border-charcoal-border pt-3">
      <Text as="h3" size="caption" weight="medium" tone="muted">
        {title}
      </Text>
      <div>{children}</div>
    </section>
  );
}
