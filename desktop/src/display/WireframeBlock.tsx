import { useMemo, useState } from "react";
import { Copy, Maximize2, Monitor, Smartphone, Tablet } from "lucide-react";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { IconButton } from "../controls/IconButton";
import { Textarea } from "../controls/Textarea";
import { CodeText } from "./CodeBlock";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";
import { notify } from "../feedback/Notices";

type Viewport = "desktop" | "tablet" | "mobile";

const WIREFRAME_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

const WIREFRAME_BASE_CSS = `
  :root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: #f8f9fb; color: #18181b; line-height: 1.45; }
  @media (prefers-color-scheme: dark) {
    body { background: #141417; color: #ececf1; }
    .wf-card, .wf-box, header, nav, aside, main, section, footer { border-color: #32323a !important; background: #1c1c21; }
    input, textarea, select { background: #141417; color: #ececf1; border-color: #3a3a44; }
  }
  .wf-stack { display: flex; flex-direction: column; gap: 12px; }
  .wf-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .wf-box, .wf-card { border: 2px dashed #a1a1aa; border-radius: 8px; padding: 12px; background: #ffffff; }
  .wf-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #d4d4d8; padding: 10px 14px; font-weight: 600; border-radius: 8px; background: #fff; }
  .wf-btn { display: inline-flex; align-items: center; padding: 6px 12px; border: 2px solid #71717a; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; font-weight: 500; }
  .wf-btn.primary { background: #3b82f6; border-color: #3b82f6; color: #ffffff; }
  .wf-input { width: 100%; max-width: 320px; padding: 7px 10px; border: 2px solid #a1a1aa; border-radius: 6px; }
  .wf-placeholder { display: grid; place-items: center; min-height: 96px; border: 2px dashed #a1a1aa; border-radius: 8px; color: #71717a; font-size: 13px; }
  hr { border: none; border-top: 1px dashed #a1a1aa; margin: 8px 0; }
`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Converts shorthand wireframe lines (e.g. `[Header: App]`, `[Input: Email]`, `[Button: Save]`,
 * `[Image: Hero]`, `[Card: Summary]`) into clean HTML when the block isn't already raw HTML.
 */
function wireframeToHtmlBody(source: string): string {
  const trimmed = source.trim();
  if (/^\s*<(?:!doctype|html|head|body|div|main|section|header|nav|form|article|aside|table|ul|ol|p|h[1-6]|style|svg)\b/i.test(trimmed)) {
    return trimmed;
  }
  const lines = trimmed.split(/\r?\n/);
  const parts: string[] = ['<div class="wf-stack">'];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^-{3,}$/.test(line)) {
      parts.push("<hr />");
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      parts.push(`<h${level} style="margin:4px 0">${escapeHtml(heading[2]!)}</h${level}>`);
      continue;
    }
    const tokens = [...line.matchAll(/\[([^\]]+)\]/g)];
    if (tokens.length > 0) {
      parts.push('<div class="wf-row">');
      for (const token of tokens) {
        const inner = token[1]!.trim();
        const colon = inner.indexOf(":");
        const kind = (colon >= 0 ? inner.slice(0, colon) : inner).trim().toLowerCase();
        const label = (colon >= 0 ? inner.slice(colon + 1) : inner).trim();
        if (kind === "header" || kind === "nav" || kind === "topbar") {
          parts.push(`<div class="wf-header" style="width:100%">${escapeHtml(label)}</div>`);
        } else if (kind === "input" || kind === "search" || kind === "field") {
          parts.push(
            `<input class="wf-input" type="text" placeholder="${escapeHtml(label || kind)}" />`,
          );
        } else if (kind === "button" || kind === "btn" || kind === "cta") {
          const primary = kind === "cta" || /save|submit|continue|create|start/i.test(label);
          parts.push(
            `<button type="button" class="wf-btn${primary ? " primary" : ""}">${escapeHtml(label || "Button")}</button>`,
          );
        } else if (kind === "image" || kind === "img" || kind === "media" || kind === "chart") {
          parts.push(
            `<div class="wf-placeholder" style="flex:1;min-width:180px">${escapeHtml(label || kind)}</div>`,
          );
        } else if (kind === "card" || kind === "panel" || kind === "sidebar") {
          parts.push(
            `<div class="wf-card" style="flex:1;min-width:180px"><strong>${escapeHtml(label || kind)}</strong></div>`,
          );
        } else {
          parts.push(`<span class="wf-box">${escapeHtml(inner)}</span>`);
        }
      }
      parts.push("</div>");
      continue;
    }
    parts.push(`<div class="wf-box">${escapeHtml(line)}</div>`);
  }
  parts.push("</div>");
  return parts.join("\n");
}

function buildWireframeSrcDoc(code: string): string {
  const body = wireframeToHtmlBody(code);
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${WIREFRAME_CSP}"><meta name="referrer" content="no-referrer">`;
  if (typeof DOMParser !== "undefined") {
    try {
      const parser = new DOMParser();
      const raw = /<html[\s>]/i.test(body)
        ? body
        : `<!doctype html><html><head></head><body>${body}</body></html>`;
      const doc = parser.parseFromString(raw, "text/html");
      // Strip author-controlled CSP, base, and referrer tags so offline CSP cannot be weakened or redirected.
      for (const el of Array.from(doc.querySelectorAll("meta[http-equiv], meta[name='referrer' i], base"))) {
        const httpEquiv = (el.getAttribute("http-equiv") ?? "").toLowerCase();
        if (el.tagName.toLowerCase() === "base" || httpEquiv === "content-security-policy" || httpEquiv === "refresh" || (el.getAttribute("name") ?? "").toLowerCase() === "referrer") {
          el.remove();
        }
      }
      let head = doc.head;
      if (!head) {
        head = doc.createElement("head");
        doc.documentElement.insertBefore(head, doc.documentElement.firstChild);
      }
      const style = doc.createElement("style");
      style.textContent = WIREFRAME_BASE_CSS;
      const refMeta = doc.createElement("meta");
      refMeta.setAttribute("name", "referrer");
      refMeta.setAttribute("content", "no-referrer");
      const csp = doc.createElement("meta");
      csp.setAttribute("http-equiv", "Content-Security-Policy");
      csp.setAttribute("content", WIREFRAME_CSP);
      head.insertBefore(style, head.firstChild);
      head.insertBefore(refMeta, head.firstChild);
      head.insertBefore(csp, head.firstChild);
      return `<!doctype html>${doc.documentElement.outerHTML}`;
    } catch {
      // Fall through to safe escaped wrapper below.
    }
  }
  return `<!doctype html><html><head>${cspMeta}<style>${WIREFRAME_BASE_CSS}</style></head><body>${escapeHtml(body)}</body></html>`;
}

const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "390px",
};

export function WireframeBlock({
  code,
  editable = false,
  onChange,
  title = "Wireframe",
}: {
  code: string;
  editable?: boolean;
  onChange?(next: string): void;
  title?: string;
}) {
  const [mode, setMode] = useState<"preview" | "source">("preview");
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [fullscreen, setFullscreen] = useState(false);

  const srcDoc = useMemo(() => buildWireframeSrcDoc(code), [code]);
  const modeOptions = useMemo(
    () =>
      [
        { value: "preview", label: "Wireframe" },
        { value: "source", label: editable ? "Edit source" : "Source" },
      ] as const,
    [editable],
  );

  const copySource = () => {
    void navigator.clipboard?.writeText(code).then(
      () => notify({ message: "Wireframe source copied." }),
      () => notify({ message: "Could not copy wireframe source.", tone: "error" }),
    );
  };

  const frame = (heightClass: string) => (
    <div className={`flex w-full justify-center overflow-auto bg-row-hover p-2 ${heightClass}`}>
      <iframe
        title={title}
        sandbox="allow-scripts allow-forms"
        referrerPolicy="no-referrer"
        srcDoc={srcDoc}
        className="h-full rounded border border-charcoal-border bg-white"
        style={{ width: VIEWPORT_WIDTH[viewport], maxWidth: "100%" }}
      />
    </div>
  );

  return (
    <div className="my-2 flex min-w-0 flex-col overflow-hidden rounded-(--ui-group-radius) bg-charcoal-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-border px-(--ui-row-inset) py-1">
        <ChoiceGroup
          label="Wireframe view"
          size="sm"
          value={mode}
          onChange={setMode}
          options={modeOptions}
        />
        <div className="flex items-center gap-1">
          {mode === "preview" ? (
            <>
              <IconButton
                size="sm"
                label="Desktop width"
                aria-pressed={viewport === "desktop"}
                onClick={() => setViewport("desktop")}
              >
                <Monitor />
              </IconButton>
              <IconButton
                size="sm"
                label="Tablet width"
                aria-pressed={viewport === "tablet"}
                onClick={() => setViewport("tablet")}
              >
                <Tablet />
              </IconButton>
              <IconButton
                size="sm"
                label="Phone width"
                aria-pressed={viewport === "mobile"}
                onClick={() => setViewport("mobile")}
              >
                <Smartphone />
              </IconButton>
            </>
          ) : null}
          <IconButton size="sm" label="Copy wireframe source" onClick={copySource}>
            <Copy />
          </IconButton>
          <IconButton
            size="sm"
            label="Fullscreen wireframe"
            onClick={() => setFullscreen(true)}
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
              aria-label="Wireframe source"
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
        frame("h-80")
      )}

      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent size="xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Sandboxed interactive wireframe preview</DialogDescription>
          </DialogHeader>
          {frame("h-[68dvh]")}
        </DialogContent>
      </Dialog>
    </div>
  );
}
