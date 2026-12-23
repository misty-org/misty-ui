import { useEffect, useRef, useState } from "react";
import { cn } from "../class_names";
import { PaneLoading } from "../feedback/PaneLoading";
import { ErrorState } from "../feedback/StateView";

export interface PhotoMapPoint {
  id: string;
  latitude: number;
  longitude: number;
}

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

const SOURCE = "points";
const CLUSTER_MOST = 14;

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

/** Loads the map engine, its styles and the address of its worker, which it can't find once bundled. */
async function loadEngine() {
  const [engine, worker] = await Promise.all([
    import("maplibre-gl"),
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
    import("maplibre-gl/dist/maplibre-gl.css"),
  ]);
  engine.setWorkerUrl(worker.default);
  return engine;
}

/** The corners that hold every point, as the map takes them: southwest, then northeast. */
export function photoMapBounds(
  points: readonly PhotoMapPoint[],
): [[number, number], [number, number]] | null {
  if (!points.length) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const { longitude, latitude } of points) {
    west = Math.min(west, longitude);
    east = Math.max(east, longitude);
    south = Math.min(south, latitude);
    north = Math.max(north, latitude);
  }
  return [
    [west, south],
    [east, north],
  ];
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
  const map = useRef<import("maplibre-gl").Map | null>(null);
  const choose = useRef(onSelect);
  choose.current = onSelect;
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const dark = useDark();
  const style = dark ? styles.dark : styles.light;

  useEffect(() => {
    let live = true;
    setState("loading");
    void (async () => {
      try {
        const engine = await loadEngine();
        if (!live || !box.current) return;
        const made = new engine.Map({
          container: box.current,
          style,
          center: [0, 20],
          zoom: 1,
          attributionControl: { compact: true },
        });
        map.current = made;
        made.on("load", () => {
          if (!live || !box.current) return;
          const { color: ink, backgroundColor: ground } = getComputedStyle(box.current);
          // A map service serves only its own fonts, so the counts borrow an upright one of its labels'.
          const fonts = made
            .getStyle()
            .layers.flatMap((layer) =>
              layer.type === "symbol" && layer.layout?.["text-font"]
                ? [layer.layout["text-font"]]
                : [],
            );
          const font = fonts.find((one) => !/italic/i.test(JSON.stringify(one))) ?? fonts[0];
          made.addSource(SOURCE, {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
            cluster: true,
            clusterMaxZoom: CLUSTER_MOST,
            clusterRadius: 40,
          });
          made.addLayer({
            id: "groups",
            type: "circle",
            source: SOURCE,
            filter: ["has", "point_count"],
            paint: {
              "circle-color": ground,
              "circle-stroke-color": ink,
              "circle-stroke-width": 2,
              "circle-radius": ["step", ["get", "point_count"], 14, 10, 18, 100, 22],
            },
          });
          made.addLayer({
            id: "group-counts",
            type: "symbol",
            source: SOURCE,
            filter: ["has", "point_count"],
            layout: {
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 12,
              "text-allow-overlap": true,
              ...(font ? { "text-font": font } : {}),
            },
            paint: { "text-color": ink },
          });
          made.addLayer({
            id: "pins",
            type: "circle",
            source: SOURCE,
            filter: ["!", ["has", "point_count"]],
            paint: {
              "circle-color": ink,
              "circle-radius": 6,
              "circle-stroke-color": ground,
              "circle-stroke-width": 2,
            },
          });
          made.on("click", "groups", (event) => {
            const group = event.features?.[0]?.properties;
            const source = made.getSource<import("maplibre-gl").GeoJSONSource>(SOURCE);
            if (!source || group?.cluster_id === undefined) return;
            void source.getClusterLeaves(group.cluster_id, group.point_count, 0).then(
              (leaves) => {
                if (live) choose.current(leaves.map((leaf) => String(leaf.properties?.id)));
              },
              // The points changed while it was asked: the group is gone, and so is the choice.
              () => undefined,
            );
          });
          made.on("click", "pins", (event) => {
            const id = event.features?.[0]?.properties?.id;
            if (id !== undefined) choose.current([String(id)]);
          });
          for (const layer of ["groups", "pins"]) {
            made.on("mouseenter", layer, () => {
              made.getCanvas().style.cursor = "pointer";
            });
            made.on("mouseleave", layer, () => {
              made.getCanvas().style.cursor = "";
            });
          }
          setState("ready");
        });
        made.on("error", () => {
          if (live) setState((now) => (now === "ready" ? now : "failed"));
        });
      } catch {
        if (live) setState("failed");
      }
    })();
    return () => {
      live = false;
      map.current?.remove();
      map.current = null;
    };
  }, [style, attempt]);

  useEffect(() => {
    const made = map.current;
    if (!made || state !== "ready") return;
    made.getSource<import("maplibre-gl").GeoJSONSource>(SOURCE)?.setData({
      type: "FeatureCollection",
      features: points.map((point) => ({
        type: "Feature",
        properties: { id: point.id },
        geometry: { type: "Point", coordinates: [point.longitude, point.latitude] },
      })),
    });
    const bounds = photoMapBounds(points);
    if (bounds) made.fitBounds(bounds, { padding: 60, maxZoom: 12, duration: 0 });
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
