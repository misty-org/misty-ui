import { memo, useEffect, useId, useMemo, useState } from "react";
import { Code2, Copy, Download, Eye, Maximize2, Minus, Plus } from "lucide-react";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { IconButton } from "../controls/IconButton";
import { CodeText } from "./CodeBlock";
import { Text } from "./Text";
import { Textarea } from "../controls/Textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import { notify } from "../feedback/Notices";

let renderSeq = 0;

const MERMAID_CACHE_MAX = 64;
const mermaidSvgCache = new Map<string, string>();

function readCachedSvg(key: string): string | undefined {
  const hit = mermaidSvgCache.get(key);
  if (hit === undefined) return undefined;
  mermaidSvgCache.delete(key);
  mermaidSvgCache.set(key, hit);
  return hit;
}

function writeCachedSvg(key: string, svg: string): void {
  mermaidSvgCache.delete(key);
  mermaidSvgCache.set(key, svg);
  if (mermaidSvgCache.size > MERMAID_CACHE_MAX) {
    const oldest = mermaidSvgCache.keys().next().value;
    if (oldest !== undefined) mermaidSvgCache.delete(oldest);
  }
}

const themeListeners = new Set<(theme: "default" | "dark") => void>();
let themeObserver: MutationObserver | null = null;

function subscribeMermaidTheme(listener: (theme: "default" | "dark") => void): () => void {
  themeListeners.add(listener);
  if (!themeObserver && typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    themeObserver = new MutationObserver(() => {
      const next = activeMermaidTheme();
      for (const fn of themeListeners) fn(next);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }
  return () => {
    themeListeners.delete(listener);
    if (themeListeners.size === 0 && themeObserver) {
      themeObserver.disconnect();
      themeObserver = null;
    }
  };
}

function activeMermaidTheme(): "default" | "dark" {
  return typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "light"
    ? "default"
    : "dark";
}

function downloadSvgAsPng(svgMarkup: string, filename: string) {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(svgMarkup, "image/svg+xml");
  const svgEl = parsed.documentElement;
  if (!svgEl || svgEl.tagName.toLowerCase() !== "svg") {
    notify({ message: "Could not export diagram as PNG.", tone: "error" });
    return;
  }
  const viewBox = svgEl.getAttribute("viewBox")?.split(/[\s,]+/).map(Number);
  const rawW =
    Number(svgEl.getAttribute("width")?.replace(/px$/i, "")) ||
    (viewBox && viewBox.length === 4 ? viewBox[2] : 960) ||
    960;
  const rawH =
    Number(svgEl.getAttribute("height")?.replace(/px$/i, "")) ||
    (viewBox && viewBox.length === 4 ? viewBox[3] : 540) ||
    540;
  const width = Math.max(120, Math.min(4096, Math.round(rawW)));
  const height = Math.max(120, Math.min(4096, Math.round(rawH)));
  svgEl.setAttribute("width", String(width));
  svgEl.setAttribute("height", String(height));
  const serialized = new XMLSerializer().serializeToString(svgEl);
  const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    try {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle =
          activeMermaidTheme() === "default" ? "#ffffff" : "#18181b";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          canvas.toBlob((png) => {
            if (!png) {
              notify({ message: "Could not export diagram as PNG.", tone: "error" });
              return;
            }
            const pngUrl = URL.createObjectURL(png);
            const a = document.createElement("a");
            a.href = pngUrl;
            a.download = filename;
            a.rel = "noopener";
            a.click();
            window.setTimeout(() => URL.revokeObjectURL(pngUrl), 15_000);
          }, "image/png");
        } catch {
          notify({ message: "Could not export diagram as PNG.", tone: "error" });
        }
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    notify({ message: "Could not render diagram to PNG.", tone: "error" });
  };
  img.src = url;
}

export const MermaidDiagramBlock = memo(function MermaidDiagramBlock({
  code,
  editable = false,
  onChange,
  title = "Diagram",
}: {
  code: string;
  editable?: boolean;
  onChange?(next: string): void;
  title?: string;
}) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [mode, setMode] = useState<"preview" | "source">("preview");
  const trimmed = code.trim();
  const [theme, setTheme] = useState<"default" | "dark">(() => activeMermaidTheme());
  const cacheKey = trimmed ? `${theme}\0${trimmed}` : "";
  const [svg, setSvg] = useState<string>(() => (cacheKey ? (readCachedSvg(cacheKey) ?? "") : ""));
  const [error, setError] = useState<string>("");
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);

  useEffect(() => subscribeMermaidTheme(setTheme), []);

  useEffect(() => {
    if (!trimmed) {
      setSvg("");
      setError("");
      return;
    }
    const cached = readCachedSvg(cacheKey);
    if (cached !== undefined) {
      setSvg(cached);
      setError("");
      return;
    }
    let live = true;
    setError("");
    void (async () => {
      try {
        const mod = await import("mermaid");
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme,
          flowchart: { htmlLabels: false },
        });
        renderSeq += 1;
        const result = await mermaid.render(
          `misty-mmd-${reactId}-${renderSeq}`,
          trimmed,
        );
        writeCachedSvg(cacheKey, result.svg);
        if (live) {
          setSvg(result.svg);
          setError("");
        }
      } catch (cause) {
        if (live) {
          setSvg("");
          setError(
            cause instanceof Error && cause.message
              ? cause.message
              : "Could not render Mermaid diagram.",
          );
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [cacheKey, reactId, theme, trimmed]);

  const modeOptions = useMemo(
    () =>
      [
        { value: "preview", label: "Diagram" },
        { value: "source", label: editable ? "Edit source" : "Source" },
      ] as const,
    [editable],
  );

  const copySource = () => {
    void navigator.clipboard?.writeText(code).then(
      () => notify({ message: "Diagram source copied." }),
      () => notify({ message: "Could not copy diagram source.", tone: "error" }),
    );
  };

  const diagramCanvas = error ? (
    <div className="flex flex-col gap-2 p-3">
      <Text size="meta" tone="danger" wrap>
        {error}
      </Text>
      <CodeText>{code}</CodeText>
    </div>
  ) : svg ? (
    <div
      className="flex min-h-32 w-full items-center justify-center overflow-auto p-3"
      // Mermaid rendered with securityLevel: "strict"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  ) : (
    <div className="flex min-h-24 items-center justify-center p-3">
      <Text size="meta" tone="muted">
        {trimmed ? "Rendering diagram…" : "Empty diagram"}
      </Text>
    </div>
  );

  return (
    <div className="my-2 flex min-w-0 flex-col overflow-hidden rounded-(--ui-group-radius) bg-charcoal-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-border px-(--ui-row-inset) py-1">
        <div className="flex items-center gap-2">
          <ChoiceGroup
            label="Diagram view"
            size="sm"
            value={mode}
            onChange={setMode}
            options={modeOptions}
          />
        </div>
        <div className="flex items-center gap-1">
          <IconButton size="sm" label="Copy diagram source" onClick={copySource}>
            <Copy />
          </IconButton>
          <IconButton
            size="sm"
            label="Export PNG"
            disabled={!svg}
            onClick={() => svg && downloadSvgAsPng(svg, "diagram.png")}
          >
            <Download />
          </IconButton>
          <IconButton
            size="sm"
            label="Fullscreen zoom"
            disabled={!svg}
            onClick={() => {
              setZoom(100);
              setFullscreen(true);
            }}
          >
            <Maximize2 />
          </IconButton>
        </div>
      </div>

      {mode === "source" ? (
        editable && onChange ? (
          <div className="p-2">
            <Textarea
              variant="code"
              rows={8}
              aria-label="Mermaid diagram source"
              value={code}
              onChange={(event) => onChange(event.target.value)}
            />
          </div>
        ) : (
          <div className="max-h-80 overflow-auto p-2">
            <CodeText>{code}</CodeText>
          </div>
        )
      ) : (
        diagramCanvas
      )}

      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent size="xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Mermaid diagram preview</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between gap-2 border-b border-charcoal-border pb-2">
            <div className="flex items-center gap-1">
              <IconButton
                size="sm"
                label="Zoom out"
                disabled={zoom <= 40}
                onClick={() => setZoom((z) => Math.max(40, z - 20))}
              >
                <Minus />
              </IconButton>
              <Button size="sm" variant="quiet" onClick={() => setZoom(100)}>
                {zoom}%
              </Button>
              <IconButton
                size="sm"
                label="Zoom in"
                disabled={zoom >= 300}
                onClick={() => setZoom((z) => Math.min(300, z + 20))}
              >
                <Plus />
              </IconButton>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="secondary"
                icon={mode === "preview" ? Code2 : Eye}
                onClick={() => setMode((m) => (m === "preview" ? "source" : "preview"))}
              >
                {mode === "preview" ? "Source" : "Diagram"}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={Download}
                disabled={!svg}
                onClick={() => svg && downloadSvgAsPng(svg, "diagram.png")}
              >
                PNG
              </Button>
            </div>
          </div>
          <div className="h-[65dvh] overflow-auto">
            {mode === "source" ? (
              <CodeText className="p-3">{code}</CodeText>
            ) : svg ? (
              <div
                className="inline-block origin-top-left p-4"
                style={{ transform: `scale(${zoom / 100})` }}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});
