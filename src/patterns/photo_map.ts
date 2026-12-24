export interface PhotoMapPoint {
  id: string;
  latitude: number;
  longitude: number;
}

const SOURCE = "points";
const CLUSTER_MOST = 14;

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

export interface OpenPhotoMap {
  /** Puts these points on the map, all of them in view. */
  show(points: readonly PhotoMapPoint[]): void;
  remove(): void;
}

/**
 * Draws a map in a box, without its points. The groups and pins wear the box's own text color and
 * background. Nothing is called any more once it is removed.
 */
export function openPhotoMap(
  box: HTMLElement,
  {
    style,
    onReady,
    onFailed,
    onSelect,
  }: {
    /** The address of the map service's style. */
    style: string;
    onReady(): void;
    /** It can't be opened, or a part of it couldn't be read later on. */
    onFailed(): void;
    onSelect(ids: string[]): void;
  },
): OpenPhotoMap {
  let live = true;
  let map: import("maplibre-gl").Map | undefined;
  const open = async () => {
    const engine = await loadEngine();
    if (!live) return;
    const made = new engine.Map({
      container: box,
      style,
      center: [0, 20],
      zoom: 1,
      attributionControl: { compact: true },
    });
    map = made;
    made.on("load", () => {
      if (!live) return;
      const { color: ink, backgroundColor: ground } = getComputedStyle(box);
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
            if (live) onSelect(leaves.map((leaf) => String(leaf.properties?.id)));
          },
          // The points changed while it was asked: the group is gone, and so is the choice.
          () => undefined,
        );
      });
      made.on("click", "pins", (event) => {
        const id = event.features?.[0]?.properties?.id;
        if (id !== undefined) onSelect([String(id)]);
      });
      for (const layer of ["groups", "pins"]) {
        made.on("mouseenter", layer, () => {
          made.getCanvas().style.cursor = "pointer";
        });
        made.on("mouseleave", layer, () => {
          made.getCanvas().style.cursor = "";
        });
      }
      onReady();
    });
    made.on("error", () => {
      if (live) onFailed();
    });
  };
  open().catch(() => {
    if (live) onFailed();
  });
  return {
    show(points) {
      map?.getSource<import("maplibre-gl").GeoJSONSource>(SOURCE)?.setData({
        type: "FeatureCollection",
        features: points.map((point) => ({
          type: "Feature",
          properties: { id: point.id },
          geometry: { type: "Point", coordinates: [point.longitude, point.latitude] },
        })),
      });
      const bounds = photoMapBounds(points);
      if (bounds) map?.fitBounds(bounds, { padding: 60, maxZoom: 12, duration: 0 });
    },
    remove() {
      live = false;
      map?.remove();
      map = undefined;
    },
  };
}
