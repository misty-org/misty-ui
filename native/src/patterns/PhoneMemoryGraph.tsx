import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { G, Path, Text as SvgText } from "react-native-svg";
import {
  memoriesNear,
  memoryAt,
  memoryDotSize,
  memoryKnownAt,
  memoryOutline,
  memoryParts,
  memoryPlaces,
  memoryView,
  placeMemories,
  type MemoryGraphLink,
  type MemoryGraphNode,
  type MemoryPart,
  type MemoryPoint,
} from "../../../src/patterns/memory_graph_model";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { useThemeColor } from "../lib/theme";

export * from "../../../src/patterns/memory_graph_model";

export interface PhoneMemoryGraphProps {
  nodes: readonly MemoryGraphNode[];
  links: readonly MemoryGraphLink[];
  /** The moment shown, ms. Leave it out for now. */
  at?: number;
  /** The part zoomed into, or null for the whole brain. */
  part?: MemoryPart | null;
  onPartChange?: (part: MemoryPart | null) => void;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
}

const NAMED = 7;
const REACH = 26;

const round = (value: number) => Math.round(value * 10) / 10;

function dot({ x, y }: MemoryPoint, radius: number, square: boolean): string {
  const r = round(radius);
  const left = round(x - radius);
  if (square) return `M${left} ${round(y - radius)}h${2 * r}v${2 * r}h${-2 * r}z`;
  return `M${left} ${round(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
}

/**
 * Memory as a growing brain, as `MemoryGraph` draws it on a computer: the same dots in the same places. Tap a part's
 * name to zoom into it, and a dot to open it. All dots of one color are one path, so thousands of them stay smooth.
 */
export function PhoneMemoryGraph({
  nodes,
  links,
  at = Number.POSITIVE_INFINITY,
  part = null,
  onPartChange,
  selectedId = null,
  onSelect,
  className,
}: PhoneMemoryGraphProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const colors: Record<MemoryPart, string> = {
    now: useThemeColor("tone-blue"),
    past: useThemeColor("tone-amber"),
    facts: useThemeColor("tone-violet"),
    how_tos: useThemeColor("tone-teal"),
  };
  const [text, page, edge, line] = [
    useThemeColor("cream"),
    useThemeColor("charcoal-bg"),
    useThemeColor("charcoal-border"),
    useThemeColor("cream-muted"),
  ];
  const places = useMemo(() => placeMemories(nodes, links), [nodes, links]);
  const known = useMemo(() => nodes.filter((node) => memoryKnownAt(node, at)), [nodes, at]);

  const drawn = useMemo(() => {
    const near = selectedId && places.has(selectedId) ? memoriesNear(selectedId, links) : null;
    const counts = new Map<MemoryPart, number>();
    for (const node of nodes) counts.set(node.part, (counts.get(node.part) ?? 0) + 1);
    const dots = new Map<string, { part: MemoryPart; own: boolean; back: boolean; path: string }>();
    for (const node of known) {
      const place = places.get(node.id);
      if (!place) continue;
      const back = near ? !near.has(node.id) : part !== null && node.part !== part;
      const key = `${node.part}:${node.own === true}:${back}`;
      const group = dots.get(key) ?? { part: node.part, own: node.own === true, back, path: "" };
      group.path += dot(
        place,
        memoryDotSize(node, counts.get(node.part) ?? 0) / (part ? 1.4 : 1),
        node.part === "how_tos",
      );
      dots.set(key, group);
    }
    const shown = new Set(known.map((node) => node.id));
    const lines = { quiet: "", near: "", use: "" };
    for (const link of links) {
      const from = places.get(link.from);
      const to = places.get(link.to);
      if (!from || !to || !shown.has(link.from) || !shown.has(link.to)) continue;
      const path = `M${round(from.x)} ${round(from.y)}L${round(to.x)} ${round(to.y)}`;
      if (near?.has(link.from) && near.has(link.to) && link.kind !== "time") lines.near += path;
      else if (link.kind === "use") lines.use += path;
      else if (link.kind === "about") lines.quiet += path;
    }
    const facts = new Map<string, number>();
    for (const link of links) {
      if (link.kind === "about") facts.set(link.from, (facts.get(link.from) ?? 0) + 1);
    }
    // A phone has room for a few names. The rest show when their part is open.
    const names = known
      .filter((node) => node.subject && (!near || near.has(node.id)))
      .sort((a, b) => (facts.get(b.id) ?? 0) - (facts.get(a.id) ?? 0))
      .slice(0, part === "facts" ? NAMED * 3 : NAMED);
    return { dots: [...dots.values()], lines, names, near };
  }, [nodes, links, known, places, part, selectedId]);

  const view = memoryView(part, size.width, size.height);
  const thin = 1 / Math.max(view.scale, 0.1);

  return (
    <View
      className={cn("overflow-hidden", className)}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      {size.width > 0 ? (
        <>
          <Svg width={size.width} height={size.height}>
            <G transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
              {memoryOutline.map((shape) => (
                <Path key={shape} d={shape} fill={edge} fillOpacity={0.22} stroke={edge} strokeWidth={thin} />
              ))}
              <Path d={drawn.lines.quiet} stroke={line} strokeOpacity={drawn.near ? 0.08 : 0.4} strokeWidth={thin * 0.8} />
              <Path d={drawn.lines.use} stroke={colors.now} strokeOpacity={drawn.near ? 0.1 : 0.6} strokeWidth={thin} />
              <Path d={drawn.lines.near} stroke={line} strokeWidth={thin * 1.2} />
              {drawn.dots.map((group) => (
                <Path
                  key={`${group.part}:${group.own}:${group.back}`}
                  d={group.path}
                  fill={group.own ? page : colors[group.part]}
                  stroke={group.own ? colors[group.part] : undefined}
                  strokeWidth={group.own ? 1.2 : 0}
                  opacity={group.back ? 0.18 : 1}
                />
              ))}
              {drawn.names.map((node) => {
                const place = places.get(node.id) as MemoryPoint;
                return (
                  <SvgText
                    key={node.id}
                    x={place.x}
                    y={place.y + 7 + 12 / view.scale}
                    fontSize={12 / view.scale}
                    fontWeight="500"
                    textAnchor="middle"
                    fill={text}
                    opacity={part && part !== "facts" ? 0.25 : 1}
                  >
                    {node.label}
                  </SvgText>
                );
              })}
            </G>
          </Svg>
          <Pressable
            accessibilityRole="image"
            accessibilityLabel={`Graph of ${known.length} memories. The list below has the same ones.`}
            className="absolute inset-0"
            onPress={(event) => {
              const { locationX, locationY } = event.nativeEvent;
              const hit = memoryAt({ x: locationX, y: locationY }, view, known, places, REACH);
              if (hit) onSelect?.(hit.id);
              else if (part) onPartChange?.(null);
            }}
          />
          {memoryParts.map((info) => {
            const point = memoryPlaces[info.id].name;
            return (
              <View
                key={info.id}
                pointerEvents="box-none"
                style={{
                  position: "absolute",
                  left: point.x * view.scale + view.x - 50,
                  top: point.y * view.scale + view.y - 22,
                  width: 100,
                  height: 44,
                  opacity: part && part !== info.id ? 0.4 : 1,
                }}
                className="items-center justify-center"
              >
                <Press
                  accessibilityRole="button"
                  accessibilityState={{ selected: part === info.id }}
                  accessibilityLabel={`${info.name}: ${info.line}`}
                  className="min-h-11 justify-center px-3"
                  onPress={() => onPartChange?.(part === info.id ? null : info.id)}
                >
                  <Text size="meta" weight="medium" style={{ color: colors[info.id] }}>
                    {info.name}
                  </Text>
                </Press>
              </View>
            );
          })}
        </>
      ) : null}
    </View>
  );
}

const dotTone: Record<MemoryPart, string> = {
  now: "border-tone-blue bg-tone-blue",
  past: "border-tone-amber bg-tone-amber",
  facts: "border-tone-violet bg-tone-violet",
  how_tos: "border-tone-teal bg-tone-teal",
};

/** A memory's dot as the graph draws it, for a row that names the same memory: hollow when only the person sees it. */
export function MemoryDot({ part, own = false }: { part: MemoryPart; own?: boolean }) {
  return (
    <View
      accessible={false}
      className={cn("size-2.5 border-[1.5px]", part === "how_tos" ? "rounded-[2px]" : "rounded-full", dotTone[part], own && "bg-transparent")}
    />
  );
}
