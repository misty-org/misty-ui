import { useEffect, useRef, useState } from "react";
import { cn } from "../classNames";
import { PaneLoading } from "../feedback/PaneLoading";
import { ErrorState } from "../feedback/StateView";
import { openPhotoMap, type OpenPhotoMap, type PhotoMapPoint } from "./photoMapHelpers";

export { photoMapBounds, type PhotoMapPoint } from "./photoMapHelpers";

export interface PhotoMapProps {
  points: readonly PhotoMapPoint[];
  /** The map's look, a map style URL for each theme; the host picks the map service. */
  styles: { light: string; dark: string };
  /** The points under a pin or a group of pins the person chose. */
  onSelect(ids: string[]): void;
  /** Names the map for assistive technology. */
  label: string;
}

/** The map service's credit, which the engine draws white in both themes with a black icon. */
const credit = [
  "[&_.maplibregl-ctrl-attrib]:bg-charcoal-bg! [&_.maplibregl-ctrl-attrib]:text-cream!",
  "[&_.maplibregl-ctrl-attrib_a]:text-cream!",
];

const isDark = () =>
  typeof document === "undefined" || document.documentElement.dataset.theme !== "light";

/** Follows the theme, so the map changes its style with the rest of the page. */
function useDark() {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const watch = new MutationObserver(() => setDark(isDark()));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    setDark(isDark());
    return () => watch.disconnect();
  }, []);
  return dark;
}

/**
 * Where pictures were taken, as pins on a map that group as they crowd: a group shows how many it
 * holds, and choosing a pin or a group hands its points to `onSelect`. Pins wear the text color
 * ringed in the page's color; nothing has a shadow. The map engine loads only when a map opens, so
 * nothing of it costs the first screen. The host passes the style for each theme, and with it the
 * map service, which is asked for the areas the points are in. Not for places without coordinates,
 * nor as the only way to reach a picture, since pins take no keyboard: show the same pictures in a
 * CollectionItems grid too.
 *
 * ```tsx
 * <PhotoMap label="Where your photos were taken" points={points} styles={mapStyles} onSelect={show} />
 * ```
 */
export function PhotoMap({ points, styles, onSelect, label }: PhotoMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<OpenPhotoMap | null>(null);
  const choose = useRef(onSelect);
  choose.current = onSelect;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const dark = useDark();
  const style = dark ? styles.dark : styles.light;

  useEffect(() => {
    if (!box.current) return;
    setState("loading");
    const made = openPhotoMap(box.current, {
      style,
      onReady: () => setState("ready"),
      // One tile that is missing doesn't close an open map.
      onFailed: () => setState((now) => (now === "ready" ? now : "failed")),
      onSelect: (ids) => choose.current(ids),
    });
    map.current = made;
    return () => {
      made.remove();
      map.current = null;
    };
  }, [style, attempt]);

  useEffect(() => {
    if (state === "ready") map.current?.show(points);
  }, [points, state]);

  return (
    <div className="relative size-full" role="region" aria-label={label}>
      <div
        ref={box}
        className={cn(
          "size-full bg-charcoal-bg text-cream",
          credit,
          dark && "[&_.maplibregl-ctrl-attrib-button]:invert",
        )}
      />
      {state === "ready" ? null : (
        <div className="absolute inset-0 grid place-items-center bg-charcoal-bg">
          {state === "loading" ? (
            <PaneLoading label="Opening the map" />
          ) : (
            <ErrorState
              title="The map couldn't open"
              line="It needs to reach the map service. Check the connection."
              action={{
                label: "Try again",
                variant: "secondary",
                onClick: () => setAttempt((count) => count + 1),
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
