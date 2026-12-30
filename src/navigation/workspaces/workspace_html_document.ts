// Workbench documents never receive a URL, a host grant or browser privileges.
// Keep the parser inert and reconstruct a static subset. A sandbox alone would
// still permit network requests and navigation within the child frame.
const tags = new Set(
  (
    "article aside blockquote br caption cite code col colgroup dd del details " +
    "dfn div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup " +
    "hr i ins kbd li main mark nav ol p pre q rp rt ruby s samp section small " +
    "span strong sub summary sup table tbody td tfoot th thead time tr u ul var " +
    "wbr a abbr address b bdi bdo center data label"
  ).split(" "),
);
const attributes = [
  "id",
  "class",
  "dir",
  "lang",
  "colspan",
  "rowspan",
  "start",
  "open",
];
const ignore = new Set(
  (
    "base embed iframe link math meta noembed noframes noscript object plaintext " +
    "script svg template title xmp"
  ).split(" "),
);
const policy =
  "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
const interactivePolicy =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const maxLength = 10 * 1024 * 1024;
const maxNodes = 60000;

export interface HtmlBundlePayload {
  format: "misty-html-bundle";
  entry?: string;
  files: Record<string, string>;
}

/** Parses a multi-file HTML artifact bundle JSON when present. */
export function parseHtmlBundle(text: string): HtmlBundlePayload | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(trimmed) as Partial<HtmlBundlePayload> | null;
    if (
      parsed &&
      parsed.format === "misty-html-bundle" &&
      parsed.files &&
      typeof parsed.files === "object"
    ) {
      return {
        format: "misty-html-bundle",
        entry: typeof parsed.entry === "string" ? parsed.entry : "index.html",
        files: parsed.files,
      };
    }
  } catch {
    return null;
  }
  return null;
}

/** Resolves a single HTML file or multi-file HTML bundle by inlining sibling CSS/JS references. */
export function resolveHtmlEntry(text: string): {
  html: string;
  files: Record<string, string>;
  entry: string;
} {
  const bundle = parseHtmlBundle(text);
  if (!bundle) {
    return { html: text, files: { "index.html": text }, entry: "index.html" };
  }
  const entry =
    (bundle.entry && bundle.files[bundle.entry] ? bundle.entry : null) ??
    Object.keys(bundle.files).find((name) => /\.html?$/i.test(name)) ??
    Object.keys(bundle.files)[0] ??
    "index.html";
  let html = bundle.files[entry] ?? "";
  // Inline local <link rel="stylesheet" href="..."> (in either attribute order) and <script src="..."></script> from the bundle.
  html = html.replace(/<link\b([^>]*)>/gi, (full, attrs: string) => {
    if (!/\brel\s*=\s*["']stylesheet["']/i.test(attrs)) return full;
    const hrefMatch = /\bhref\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (!hrefMatch) return full;
    const href = hrefMatch[1]!;
    const clean = href.replace(/^\.\//, "");
    const css = bundle.files[clean] ?? bundle.files[href];
    return css !== undefined
      ? `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>`
      : full;
  });
  html = html.replace(
    /<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
    (full, src: string) => {
      const clean = src.replace(/^\.\//, "");
      const js = bundle.files[clean] ?? bundle.files[src];
      return js !== undefined ? `<script>${js.replace(/<\/script>/gi, "<\\/script>")}<\/script>` : full;
    },
  );
  return { html, files: bundle.files, entry };
}

/**
 * Wraps an interactive HTML artifact (single file or multi-file bundle up to 10 MB)
 * with an offline-locked CSP suitable for an opaque-origin `<iframe sandbox="allow-scripts allow-forms">`.
 */
export function interactiveHtmlDocument(text: string): string | undefined {
  if (text.length > maxLength) return undefined;
  const { html } = resolveHtmlEntry(text);
  if (!html.trim()) return undefined;
  if (typeof DOMParser !== "undefined") {
    try {
      const parser = new DOMParser();
      const raw = /<html[\s>]/i.test(html)
        ? html
        : `<!doctype html><html><head><style>:root{color-scheme:light dark}</style></head><body>${html}</body></html>`;
      const doc = parser.parseFromString(raw, "text/html");
      for (const el of Array.from(doc.querySelectorAll("meta[http-equiv], meta[name='referrer' i], base"))) {
        const httpEquiv = (el.getAttribute("http-equiv") ?? "").toLowerCase();
        if (
          el.tagName.toLowerCase() === "base" ||
          httpEquiv === "content-security-policy" ||
          httpEquiv === "refresh" ||
          (el.getAttribute("name") ?? "").toLowerCase() === "referrer"
        ) {
          el.remove();
        }
      }
      let head = doc.head;
      if (!head) {
        head = doc.createElement("head");
        doc.documentElement.insertBefore(head, doc.documentElement.firstChild);
      }
      const refMeta = doc.createElement("meta");
      refMeta.setAttribute("name", "referrer");
      refMeta.setAttribute("content", "no-referrer");
      const csp = doc.createElement("meta");
      csp.setAttribute("http-equiv", "Content-Security-Policy");
      csp.setAttribute("content", interactivePolicy);
      head.insertBefore(refMeta, head.firstChild);
      head.insertBefore(csp, head.firstChild);
      return `<!doctype html>${doc.documentElement.outerHTML}`;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

// CSS appears only inside the isolated frame. Drop resource references,
// string escapes, comments, at-rules and any end-tag delimiters. CSP is an
// independent barrier against requests including relative and custom schemes.
function staticCss(value: string) {
  return !/[<>@\\]|\/\*|(?:url|image|image-set|src|expression|paint|element)\s*\(|-moz-binding|behavior\s*:/i.test(
    value,
  );
}

export function workspaceHtmlDocument(text: string): string | undefined {
  const { html } = resolveHtmlEntry(text);
  if (html.length > maxLength) return;
  // Reject obviously over-budget input before the HTML parser builds a
  // potentially very deep tree. Count candidate starts, not closing tags.
  let starts = 0;
  for (let i = html.indexOf("<"); i >= 0; i = html.indexOf("<", i + 1)) {
    if (html[i + 1] !== "/" && ++starts > maxNodes) return;
  }
  const source = document.implementation
    .createHTMLDocument("")
    .createElement("template");
  source.innerHTML = html;
  const doc = source.content.ownerDocument;
  const root = doc.createElement("div");
  let count = 0;
  function append(node: Node, parent: Element, depth: number): boolean {
    if (++count > maxNodes || depth > 80) return false;
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(doc.createTextNode(node.textContent ?? ""));
      return true;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return true;
    const item = node as Element;
    const tag = item.localName;
    if (item.namespaceURI !== "http://www.w3.org/1999/xhtml" || ignore.has(tag))
      return true;
    if (tag === "img") {
      const alt = item.getAttribute("alt");
      if (alt) parent.append(doc.createTextNode(alt));
      return true;
    }
    if (tag === "style") {
      const rules = item.textContent ?? "";
      if (staticCss(rules)) {
        const style = doc.createElement("style");
        style.textContent = rules;
        parent.append(style);
      }
      return true;
    }
    let container = parent;
    if (tags.has(tag)) {
      container = doc.createElement(tag);
      for (const attribute of attributes) {
        const value = item.getAttribute(attribute);
        if (value !== null) container.setAttribute(attribute, value);
      }
      const inline = item.getAttribute("style");
      if (inline && staticCss(inline)) container.setAttribute("style", inline);
      parent.append(container);
    }
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (!append(child, container, depth + 1)) return false;
    }
    return true;
  }
  for (
    let child = source.content.firstChild;
    child;
    child = child.nextSibling
  ) {
    if (!append(child, root, 0)) return;
  }
  return (
    '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><meta name="referrer" content="no-referrer"><style>:root{color-scheme:light dark}</style>' +
    "</head><body>" +
    root.innerHTML +
    "</body></html>"
  );
}
