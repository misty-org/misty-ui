import { MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";

import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { ProfileCardBanner } from "../people/ProfileCard";

/**
 * A person's profile in a column of its own, opened from their face in a channel or the member
 * list, laid out like the profile card: their banner edge to edge with their face large (a
 * `PresenceFace` with `face="xl"`) centered and set half into it on a plate of the column's color;
 * with no banner there is no fill standing in for one, and the face leads the column, under a
 * bar-high row whose ⋯ shares the work header's center line. Their name and their own status line sit centered under the face, then
 * `PersonProfileSection`s about them. `menu` puts a ⋯ at the top's corner with what can be done
 * about the person (Block); `actions` puts what can be done with them (Message,
 * calls) in a row under their name: the
 * first action fills the row's width and the rest keep theirs. It fills the column it is given (a
 * FramedPage's end column), on that column's fill. A group's people are a `MemberList` instead.
 */
export function PersonProfile(props: {
  /** Accessible name of the panel, such as "Profile". */
  label: string;
  /** Their banner picture, cropped to `profileBannerSize`; without one the face leads the column. */
  banner?: string | null;
  face: ReactNode;
  name: string;
  /** What the person says about themselves right now: their custom status. */
  line?: string;
  /** Rows of the ⋯ menu at the top's corner (MenuItems). */
  menu?: ReactNode;
  /**
   * What can be done with them now, as one row under their name, the column's width: a secondary
   * `Button` that fills the row, then secondary `IconButton`s, all `md`.
   */
  actions?: ReactNode;
  /** `PersonProfileSection`s. */
  children?: ReactNode;
}) {
  const banner = Boolean(props.banner);
  const menu = props.menu ? (
    <DropdownMenu>
      <MenuTrigger
        label="More"
        icon={MoreHorizontal}
        iconOnly
        variant={banner ? "overlay" : undefined}
      />
      <DropdownMenuContent align="end" aria-label={`${props.name}, more`}>
        {props.menu}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;
  return (
    <aside
      aria-label={props.label}
      className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-y-auto pb-4"
    >
      {banner ? (
        <div className="relative flex-none">
          <ProfileCardBanner src={props.banner} />
          {menu ? <span className="absolute top-2 right-2">{menu}</span> : null}
        </div>
      ) : (
        <div className="flex h-(--ui-header) flex-none items-center justify-end px-(--ui-header-inset)">
          {menu}
        </div>
      )}
      <div className="flex flex-col items-center px-4 pb-3 text-center">
        {banner ? (
          <span className="-mt-10 inline-flex flex-none rounded-full bg-charcoal-sidebar p-1">
            {props.face}
          </span>
        ) : (
          <span className="inline-flex flex-none">{props.face}</span>
        )}
        <Text
          as="h2"
          size="title"
          weight="semibold"
          tone="bright"
          full
          className={banner ? "mt-2 max-w-full" : "mt-3 max-w-full"}
        >
          {props.name}
        </Text>
        {props.line ? (
          <Text
            as="p"
            size="control"
            tone="muted"
            wrap
            className="mt-0.5 max-w-full"
          >
            {props.line}
          </Text>
        ) : null}
        {props.actions ? (
          <div className="mt-4 flex w-full min-w-0 items-center gap-1.5 [&>:first-child]:min-w-0 [&>:first-child]:flex-1">
            {props.actions}
          </div>
        ) : null}
      </div>
      {props.children}
    </aside>
  );
}

/**
 * One part of a `PersonProfile` under its muted heading, such as Spaces in common. Without
 * `title` it is just its content, such as the person's facts on one `PropertyList`'s fill.
 */
export function PersonProfileSection(props: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="px-4 pt-2 pb-3">
      {props.title ? (
        <Text
          as="h3"
          size="caption"
          weight="semibold"
          tone="muted"
          className="pb-1"
        >
          {props.title}
        </Text>
      ) : null}
      {props.children}
    </section>
  );
}
