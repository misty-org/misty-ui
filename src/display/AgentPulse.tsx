import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "../class_names";
import type { AvatarTone } from "./Avatar";

export type AgentPulseProps = {
  /** The working agents' own pastels, in the order they started; one is shown on each pulse. */
  tones: AvatarTone[];
  /**
   * `wash` fills its box faintly (a tab working in the background); `glow` draws a strong edge with
   * a glow reaching inward (the page an agent works in).
   */
  kind: "wash" | "glow";
  /** Pauses the pulse while what it marks can't be seen, so a hidden tab never keeps the window drawing. */
  paused?: boolean;
  /** Layout only. */
  className?: string;
};

const toneVar = (tone: AvatarTone | undefined) => `var(--color-tone-${tone ?? "blue"})`;

/**
 * An agent working, as a pulse in its own color over what it works in: a tab's faint `wash`, or
 * the strong `glow` around a page's edge, as Claude in Chrome marks the tab it drives. It fills its
 * positioned parent and never takes the pointer. Every pulse in the window runs on one clock (the
 * document's), so a page's glow, its tab's wash and the sidebar's working dot rise and fall
 * together; with several agents the color moves to the next one on each pulse. Only its opacity
 * moves, so nothing is repainted while it pulses. It is the one exception to Misty's no-glow rule,
 * for an agent at work only.
 *
 * `<AgentPulse kind="glow" tones={["teal", "pink"]} />`
 */
export function AgentPulse({ tones, kind, paused, className }: AgentPulseProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof element.getAnimations !== "function") return;
    const now = document.timeline?.currentTime;
    const start = typeof now === "number" ? now - (Date.now() % 2000) : 0;
    for (const animation of element.getAnimations()) animation.startTime = start;
  }, [paused, kind]);
  if (!tones.length) return null;
  const tone = tones[turn % tones.length];
  const style = { "--agent-tone": toneVar(tone) } as CSSProperties;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="agent-pulse"
      style={style}
      onAnimationIteration={() => setTurn((current) => current + 1)}
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit]",
        "animate-[misty-agent-pulse_2s_ease-in-out_infinite] motion-reduce:animate-none",
        paused && "[animation-play-state:paused]",
        kind === "wash" && "bg-[color-mix(in_srgb,var(--agent-tone)_22%,transparent)]",
        kind === "glow" &&
          "shadow-[inset_0_0_0_2px_var(--agent-tone),inset_0_0_18px_4px_color-mix(in_srgb,var(--agent-tone)_75%,transparent),inset_0_0_70px_18px_color-mix(in_srgb,var(--agent-tone)_45%,transparent)]",
        className,
      )}
    />
  );
}
