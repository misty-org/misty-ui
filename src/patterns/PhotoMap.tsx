import { useEffect, useRef, useState } from "react";
import { PaneLoading } from "../feedback/PaneLoading";
import { ErrorState } from "../feedback/StateView";

export interface PhotoMapPoint {
  id: string;
  latitude: number;
  longitude: number;
}

export interface PhotoMapProps {
  points: readonly PhotoMapPoint[];
  /** The map's look, a MapLibre style URL for each theme; the host picks the map service. */
  styles: { light: string; dark: string };
  /** The points under a pin or a group of pins the person chose. */
  onSelect(ids: string[]): void;
  /** Names the map for assistive technology. */
  label: string;
}

const SOURCE = "points";
const CLUSTER_MOST = 14;

function token(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

function isDark() {
  return document.documentElement.dataset.theme !== "light";
}

/**
 * Where pictures were taken, as pins on a map that group as they crowd: a group shows how many it
 * holds, and choosing a pin or a group hands its points to `onSelect`. Pins wear the text color
 * ringed in the page's color; nothing has a shadow. MapLibre GL JS (BSD-3-Clause) and its
 * stylesheet load only when a map opens, so nothing of it costs Misty's first screen. The host
 * passes the style for each theme (the map service is the host's choice, never the design
 * system's). Not for places without coordinates: a list of photos is a CollectionItems grid.
 */
export function PhotoMap({ points, styles, onSelect, label }: PhotoMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<import("maplibre-gl").Map | null>(null);
  const latest = useRef({ points, onSelect });
  latest.current = { points, onSelect };
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setState("loading");
    void (async () => {
      try {
        const [maplibre] = await Promise.all([
          import("maplibre-gl"),
          import("maplibre-gl/dist/maplibre-gl.css"),
        ]);
        if (!live || !box.current) return;
        const made = new maplibre.Map({
          container: box.current,
          style: isDark() ? styles.dark : styles.light,
          center: [0, 20],
          zoom: 1,
          attributionControl: { compact: true },
        });
        map.current = made;
        made.on("load", () => {
          if (!live) return;
          const ink = token("--misty-theme-text", "#e8e8e8");
          const ground = token("--misty-theme-bg", "#1c1c1c");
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
              "circle-radius": [
                "step",
                ["get", "point_count"],
                14,
                10,
                18,
                100,
                22,
              ],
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
            const feature = event.features?.[0];
            const cluster = feature?.properties?.cluster_id as
              number | undefined;
            const source = made.getSource(
              SOURCE,
            ) as import("maplibre-gl").GeoJSONSource;
            if (cluster === undefined) return;
            void source
              .getClusterLeaves(cluster, 500, 0)
              .then((leaves) =>
                latest.current.onSelect(
                  leaves
                    .map((leaf) => String(leaf.properties?.id ?? ""))
                    .filter(Boolean),
                ),
              );
          });
          made.on("click", "pins", (event) => {
            const id = event.features?.[0]?.properties?.id;
            if (id !== undefined) latest.current.onSelect([String(id)]);
          });
          for (const layer of ["groups", "pins"]) {
            made.on(
              "mouseenter",
              layer,
              () => (made.getCanvas().style.cursor = "pointer"),
            );
            made.on(
              "mouseleave",
              layer,
              () => (made.getCanvas().style.cursor = ""),
            );
          }
          setState("ready");
        });
        made.on("error", (event) => {
          if (live && !made.loaded() && event.error) setState("failed");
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
  }, [styles.dark, styles.light, attempt]);

  useEffect(() => {
    const made = map.current;
    if (!made || state !== "ready") return;
    const source = made.getSource(SOURCE) as
      import("maplibre-gl").GeoJSONSource | undefined;
    source?.setData({
      type: "FeatureCollection",
      features: points.map((point) => ({
        type: "Feature",
        properties: { id: point.id },
        geometry: {
          type: "Point",
          coordinates: [point.longitude, point.latitude],
        },
      })),
    });
    if (points.length) {
      const lons = points.map((point) => point.longitude);
      const lats = points.map((point) => point.latitude);
      made.fitBounds(
        [
          [Math.min(...lons), Math.min(...lats)],
          [Math.max(...lons), Math.max(...lats)],
        ],
        { padding: 60, maxZoom: 12, duration: 0 },
      );
    }
  }, [points, state]);

  return (
    <div className="relative size-full" role="region" aria-label={label}>
      <div ref={box} className="absolute inset-0" />
      {state === "loading" ? <PaneLoading label="Opening the map" /> : null}
      {state === "failed" ? (
        <ErrorState
          title="The map couldn't open"
          line="It needs to reach the map service. Check the connection."
          action={{
            label: "Try again",
            onClick: () => setAttempt((n) => n + 1),
          }}
        />
      ) : null}
    </div>
  );
}
