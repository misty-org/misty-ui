import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../class_names";

/** A deck's look: `dark` on the page's own near-black, `light` on the bright text color with dark ink. */
export type SlideTheme = "dark" | "light";

/** The text styles a slide offers, sized for its 1600 by 900 frame. */
export type SlideTextStyle = "title" | "subtitle" | "heading" | "body" | "caption" | "quote";

const themeClass: Record<SlideTheme, string> = {
  dark: "bg-charcoal-bg text-cream-bright",
  light: "bg-cream-bright text-charcoal-bg",
};

const styleClass: Record<SlideTextStyle, string> = {
  title: "text-[96px] leading-[1.05] font-semibold tracking-[-0.02em]",
  subtitle: "text-[44px] leading-[1.25] opacity-70",
  heading: "text-[64px] leading-[1.1] font-semibold tracking-[-0.01em]",
  body: "text-[36px] leading-[1.45]",
  caption: "text-[26px] leading-[1.4] opacity-70",
  quote: "text-[56px] leading-[1.25] font-medium",
};

/**
 * One slide at its own size, 1600 by 900, in its deck's theme: what the Slides editor, its rail's
 * thumbnails and presenting all draw, scaled to fit with `scale`. Its items are placed absolutely in
 * the frame's own units. The slides' own sizes exist only here, as the docs' do in DocsLayout.
 */
export function SlideCanvas({
  theme,
  scale = 1,
  children,
  className,
}: {
  theme: SlideTheme;
  scale?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div data-slot="slide-canvas" className={cn("relative overflow-hidden", className)} style={{ width: 1600 * scale, height: 900 * scale }}>
      <div
        className={cn("absolute top-0 left-0 origin-top-left", themeClass[theme])}
        style={{ width: 1600, height: 900, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

/** Where an item sits on its slide, in the frame's own units. */
export function slideFrameStyle(frame: { x: number; y: number; w: number; h: number }): CSSProperties {
  return { position: "absolute", left: frame.x, top: frame.y, width: frame.w, height: frame.h };
}

/** Text on a slide, in one of the slide's styles, wrapping inside its frame. */
export function SlideText({
  text,
  style = "body",
  align = "left",
}: {
  text: string;
  style?: SlideTextStyle;
  align?: "left" | "center" | "right";
}) {
  return (
    <div
      data-slot="slide-text"
      className={cn(
        "size-full overflow-hidden break-words whitespace-pre-wrap",
        styleClass[style] ?? styleClass.body,
        align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left",
      )}
    >
      {text}
    </div>
  );
}

/** A plain shape on a slide: a rectangle or an ellipse, filled in the slide's ink at a soft strength or outlined. */
export function SlideShape({ kind = "rect", fill = "soft" }: { kind?: "rect" | "ellipse"; fill?: "soft" | "solid" | "outline" }) {
  return (
    <div
      data-slot="slide-shape"
      className={cn(
        "size-full",
        kind === "ellipse" ? "rounded-[50%]" : "rounded-[12px]",
        fill === "solid" ? "bg-current" : fill === "outline" ? "border-[4px] border-current" : "bg-current opacity-15",
      )}
    />
  );
}

/** A picture on a slide, covering or fitting its frame; with no picture yet, a dashed place for one. */
export function SlideImage({ src, alt, fit = "cover" }: { src: string; alt: string; fit?: "cover" | "contain" }) {
  if (!src)
    return (
      <div className="grid size-full place-items-center rounded-[12px] border-[3px] border-dashed border-current opacity-40">
        <span className="text-[28px]">{alt || "Picture"}</span>
      </div>
    );
  return <img src={src} alt={alt} className={cn("size-full rounded-[12px]", fit === "contain" ? "object-contain" : "object-cover")} />;
}
