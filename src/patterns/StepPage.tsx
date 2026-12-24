import type { ReactNode } from "react";

import { BackButton } from "../controls/BackButton";
import { StepProgress } from "../feedback/StepProgress";
import { PageEnter } from "../layout/PageEnter";

export type StepPageProps = {
  /** What the steps are of, for screen readers, such as "Setup steps". */
  label?: string;
  /** How many steps there are. With one, no progress shows. */
  steps?: number;
  /** The step shown, from 0. */
  current?: number;
  /** Goes to the page before; Back shows only when it is given. */
  onBack?: () => void;
  /** The step's glyph, standing bare over its heading: never on a tile, card or well. */
  icon?: ReactNode;
  /** The step's heading. It fades in again, with its line, each time it changes. */
  title: string;
  /** The muted line that finishes the heading, such as what the step is for. */
  line?: ReactNode;
  /** The step's content, under its heading. */
  children?: ReactNode;
  /** The buttons that move on, sharing the row under the content: the primary one last. */
  actions?: ReactNode;
  /** Small print under the buttons, such as the way to the other page. */
  foot?: ReactNode;
};

/**
 * One step of getting in or getting set up, such as signing in or making the first Space: a narrow
 * column in the middle of the window with the heading and the line that explains it, what the step
 * asks, then the buttons that move on. Back stands at the top-left and the steps' progress beside
 * it in the middle, only when there is more than one. The page scrolls when a step is taller than
 * the window. The phone's steps have the same order.
 *
 * ```tsx
 * <StepPage label="Setup steps" steps={3} current={index} onBack={index > 0 ? back : undefined}
 *   title="Create your Space" line="It can be just for you."
 *   actions={<Button variant="primary" size="lg" …>Create Space</Button>}>
 *   {content}
 * </StepPage>
 * ```
 */
export function StepPage({ label = "Steps", steps = 1, current = 0, ...props }: StepPageProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-window-chrome pt-2">
      <div className="relative flex h-8 shrink-0 items-center px-4">
        {props.onBack ? <BackButton onClick={props.onBack} /> : null}
        {steps > 1 ? (
          <StepProgress
            label={label}
            steps={steps}
            current={current}
            className="absolute left-1/2 w-24 flex-none -translate-x-1/2"
          />
        ) : null}
      </div>
      <div data-slot="step-page" className="flex min-h-0 flex-1 overflow-y-auto px-6 pb-12 pt-6">
        <PageEnter
          data-slot="step-page-content"
          className="m-auto flex w-full max-w-90 flex-col gap-6"
        >
          <PageEnter key={props.title} className="flex flex-col gap-1.5">
            {props.icon ? (
              <span aria-hidden="true" className="mb-3 flex text-cream-bright [&>svg]:size-9">
                {props.icon}
              </span>
            ) : null}
            <h1 className="text-display font-semibold leading-tight tracking-[-0.02em] text-cream-bright">
              {props.title}
            </h1>
            {props.line ? <p className="text-body text-cream-muted">{props.line}</p> : null}
          </PageEnter>
          {props.children}
          {props.actions ? <div className="flex gap-2 *:flex-1">{props.actions}</div> : null}
          {props.foot ? <p className="text-control text-cream-muted">{props.foot}</p> : null}
        </PageEnter>
      </div>
    </div>
  );
}
