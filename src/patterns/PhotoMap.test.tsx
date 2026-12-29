import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PhotoMap, photoMapBounds } from "./PhotoMap";

type Handler = (event: { features?: { properties: Record<string, unknown> }[] }) => void;

const engine = vi.hoisted(() => ({ maps: [] as unknown[], workerUrl: "" }));

class FakeMap {
  handlers = new Map<string, Handler>();
  layers: { id: string; layout?: Record<string, unknown> }[] = [];
  leaves = vi.fn(async (_cluster: number, _limit: number, _offset: number) => [
    { properties: { id: "a" } },
    { properties: { id: "b" } },
  ]);
  source = { setData: vi.fn(), getClusterLeaves: this.leaves };
  fitBounds = vi.fn();
  remove = vi.fn();
  constructor(readonly options: { style: string }) {
    engine.maps.push(this);
  }
  on(type: string, layer: string | Handler, handler?: Handler) {
    this.handlers.set(handler ? `${type}:${layer as string}` : type, handler ?? (layer as Handler));
  }
  fire(name: string, event: Parameters<Handler>[0] = {}) {
    act(() => this.handlers.get(name)!(event));
  }
  getStyle = () => ({
    layers: [{}, { "text-font": ["Service Sans Italic"] }, { "text-font": ["Service Sans"] }].map(
      (layout) => ({ type: "symbol", layout }),
    ),
  });
  addSource = vi.fn();
  addLayer = (layer: FakeMap["layers"][number]) => this.layers.push(layer);
  getSource = () => this.source;
  getCanvas = () => ({ style: {} });
}

vi.mock("maplibre-gl", () => ({
  Map: class {
    constructor(options: { style: string }) {
      return new FakeMap(options);
    }
  },
  setWorkerUrl: (url: string) => {
    engine.workerUrl = url;
  },
}));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));

const styles = { light: "light.json", dark: "dark.json" };
const points = [
  { id: "a", latitude: 48.8, longitude: 2.2 },
  { id: "b", latitude: 41.9, longitude: 12.4 },
];

beforeEach(() => {
  engine.maps.length = 0;
});
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.theme;
});

async function open(onSelect = vi.fn()) {
  const view = render(<PhotoMap label="Photos" points={points} styles={styles} onSelect={onSelect} />);
  await waitFor(() => expect(engine.maps).toHaveLength(1));
  return { ...view, map: engine.maps[0] as FakeMap, onSelect };
}

it("shows a spinner until the map has loaded, then its points in view", async () => {
  const { map } = await open();
  expect(screen.getByRole("status", { name: "Opening the map" })).toBeTruthy();
  expect(engine.workerUrl).toContain("maplibre-gl-worker");
  expect(map.options.style).toBe("dark.json");
  map.fire("load");
  expect(screen.queryByRole("status")).toBeNull();
  expect(map.source.setData.mock.calls[0][0].features).toHaveLength(2);
  expect(map.fitBounds.mock.calls[0][0]).toEqual([
    [2.2, 41.9],
    [12.4, 48.8],
  ]);
});

it("hands over a pin's point, or every point of a group", async () => {
  const { map, onSelect } = await open();
  map.fire("load");
  map.fire("click:pins", { features: [{ properties: { id: "b" } }] });
  expect(onSelect).toHaveBeenLastCalledWith(["b"]);
  map.fire("click:groups", { features: [{ properties: { cluster_id: 7, point_count: 900 } }] });
  await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith(["a", "b"]));
  expect(map.leaves).toHaveBeenCalledWith(7, 900, 0);
});

it("counts a group in an upright font its map service has", async () => {
  const { map } = await open();
  map.fire("load");
  expect(map.layers.find((layer) => layer.id === "group-counts")?.layout?.["text-font"]).toEqual([
    "Service Sans",
  ]);
});

it("says it couldn't open, and tries again", async () => {
  const { map } = await open();
  map.fire("error");
  expect(screen.getByText("The map couldn't open")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() => expect(engine.maps).toHaveLength(2));
  expect(map.remove).toHaveBeenCalledOnce();
});

it("keeps an open map when one of its tiles fails", async () => {
  const { map } = await open();
  map.fire("load");
  map.fire("error");
  expect(screen.queryByText("The map couldn't open")).toBeNull();
});

it("changes its style with the theme", async () => {
  const { map } = await open();
  document.documentElement.dataset.theme = "light";
  await waitFor(() => expect(engine.maps).toHaveLength(2));
  expect((engine.maps[1] as FakeMap).options.style).toBe("light.json");
  expect(map.remove).toHaveBeenCalledOnce();
});

it("holds a great many points, and none", () => {
  const many = Array.from({ length: 200_000 }, (_, index) => ({
    id: String(index),
    latitude: index % 90,
    longitude: (index % 180) - 179,
  }));
  expect(photoMapBounds(many)).toEqual([
    [-179, 0],
    [0, 89],
  ]);
  expect(photoMapBounds([])).toBeNull();
});
