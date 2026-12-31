import type { SVGProps } from "react";
import { mistyMark } from "@misty-ui/shared/icons/mistyMark";

type MistyMarkProps = Omit<SVGProps<SVGSVGElement>, "width" | "height"> & {
  /** Width and height; leave it out to size the mark with `className` instead. */
  size?: number | string;
};

/**
 * Misty's mark, drawn in the current text color: an M whose left stroke curls into a drop. Its
 * two strokes are the app icon's own, shared with the phone (`shared/src/icons/mistyMark.ts`); the menu bar
 * draws a heavier one natively (`desktop/src-tauri/src/app/tray_mark.rs`). It stands bare, never on a tile.
 *
 * `<MistyMark size={16} />` or `<MistyMark className="size-5" />`
 */
export function MistyMark({ size, className, style, ...props }: MistyMarkProps) {
  return (
    <svg
      viewBox={mistyMark.viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={mistyMark.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      width={typeof size === "number" ? size : undefined}
      height={typeof size === "number" ? size : undefined}
      className={className}
      style={{
        flexShrink: 0,
        ...(typeof size === "string" && { width: size, height: size }),
        ...style,
      }}
      {...props}
    >
      {mistyMark.strokes.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
