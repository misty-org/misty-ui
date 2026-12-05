import type { ReactNode } from "react";

import { BackButton } from "../controls/BackButton";
import { StepProgress } from "../feedback/StepProgress";
import { PageEnter } from "../layout/PageEnter";

export type StepPageProps = {
  /** The bar floating over the page, such as the signed-out pages' nav. */
  nav?: ReactNode;
  /** What the steps are of, for screen readers, such as "Setup steps". */
  label: string;
  /** How many steps there are. With one, no progress shows. */
  steps: number;
  /** The step shown, from 0. */
  current: number;
  /** Goes to the step before; Back shows only when it is given. */
  onBack?: () => void;
  /** The step's glyph, standing bare over its heading: never on a tile, card or well. */
  icon?: ReactNode;
  /** The step's heading. It rises into place again each time it changes. */
  title: string;
  /** The step's content, under its heading. */
  children: ReactNode;
  /** The buttons that move on, at the bar's end: the primary one last. */
  actions: ReactNode;
};

/**
 * A page of a few steps on the window's surface, such as first-run setup: one calm column in the
 * middle of the window, the step's glyph standing bare over its centered heading, then its
 * content; along the bottom, under a hairline, Back at the start, the steps' progress in the
 * middle (only when there is more than one) and the buttons that move on at the end. The column
 * scrolls when the step is taller than the window; the bar stays put.
 *
 * ```tsx
 * <StepPage nav={<WelcomeNav />} label="Setup steps" steps={3} current={index} icon={<Cpu />}
 *   onBack={index > 0 ? back : undefined} title={step.title} actions={<Button …>Continue</Button>}>
 *   {content}
 * </StepPage>
 * ```
 */
export function StepPage(props: StepPageProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-col bg-window-chrome">
      {props.nav}
      <div className="flex min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-20">
        <PageEnter className="m-auto flex w-full max-w-104 flex-col gap-5">
          <div className="flex flex-col items-center gap-4 text-center">
            {props.icon ? (
              <span aria-hidden="true" className="flex text-cream-bright">
                {props.icon}
              </span>
            ) : null}
            <PageEnter
              as="h1"
              key={props.title}
              className="text-display font-medium leading-tight tracking-[-0.02em] text-cream-bright"
            >
              {props.title}
            </PageEnter>
          </div>
          {props.children}
        </PageEnter>
      </div>
      <div className="relative flex h-16 shrink-0 items-center gap-2 border-t border-charcoal-border px-5">
        {props.onBack ? <BackButton onClick={props.onBack} /> : null}
        {props.steps > 1 ? (
          <StepProgress
            label={props.label}
            steps={props.steps}
            current={props.current}
            className="absolute left-1/2 w-24 flex-none -translate-x-1/2"
          />
        ) : null}
        <div className="ml-auto flex items-center gap-2">{props.actions}</div>
      </div>
    </div>
  );
}
