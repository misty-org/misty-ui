import type { ReactNode } from "react";

import { BackButton } from "../controls/BackButton";
import { ButtonStack } from "../controls/ButtonStack";
import { PageEnter } from "../layout/PageEnter";
import { Walkers } from "../layout/Walkers";

export type HeroPageProps = {
  /** Goes back to the page that asked; Back shows at the top-left when given. */
  onBack?: () => void;
  /** The product's mark, standing bare over the heading. */
  mark?: ReactNode;
  /** The large heading. */
  title: string;
  /** The muted line under the heading, such as the product's tagline. */
  tagline?: string;
  /** Who walks along the line under the heading, as `Walkers` takes them. */
  crew?: readonly string[];
  /** The page's buttons, one under the other and sharing one width: the primary one first. */
  actions: ReactNode;
  /** The small print under the buttons, such as the terms. */
  legal?: ReactNode;
};

/**
 * A page that greets, such as the first-run welcome: one narrow column in the middle of the window
 * with the mark, a large heading and its tagline, the crew walking along a hairline, then the
 * page's buttons and a line of small print. The phone's welcome has the same order.
 *
 * ```tsx
 * <HeroPage mark={<MistyMark size={72} />} title="Welcome to Misty"
 *   tagline="Build together with AI." crew={["engine:claude", "bot:triage"]} actions={buttons} />
 * ```
 */
export function HeroPage(props: HeroPageProps) {
  return (
    <div
      data-slot="hero-page"
      className="relative flex h-full min-h-0 overflow-y-auto bg-window-chrome px-6 py-12 text-center"
    >
      {props.onBack ? (
        <BackButton className="absolute left-4 top-2 z-10" onClick={props.onBack} />
      ) : null}
      <PageEnter className="m-auto flex w-full max-w-80 flex-col items-center">
        {props.mark ? (
          <span aria-hidden="true" className="mb-6 flex text-cream-bright">
            {props.mark}
          </span>
        ) : null}
        <h1 className="text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-cream-bright">
          {props.title}
        </h1>
        {props.tagline ? (
          <p className="mt-2 text-page text-cream-muted">{props.tagline}</p>
        ) : null}
        {props.crew?.length ? (
          <Walkers ids={props.crew} className="mt-6 border-b border-charcoal-border" />
        ) : null}
        <ButtonStack className="mt-8">{props.actions}</ButtonStack>
        {props.legal ? (
          <p className="mt-6 text-caption leading-5 text-cream-muted">{props.legal}</p>
        ) : null}
      </PageEnter>
    </div>
  );
}
