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
const maxLength = 1024 * 1024;
const maxNodes = 20000;

// CSS appears only inside the isolated frame. Drop resource references,
// string escapes, comments, at-rules and any end-tag delimiters. CSP is an
// independent barrier against requests including relative and custom schemes.
function staticCss(value: string) {
  return !/[<>@\\]|\/\*|(?:url|image|image-set|src|expression|paint|element)\s*\(|-moz-binding|behavior\s*:/i.test(
    value,
  );
}

export function workspaceHtmlDocument(text: string): string | undefined {
  if (text.length > maxLength) return;
  // Reject obviously over-budget input before the HTML parser builds a
  // potentially very deep tree. Count candidate starts, not closing tags.
  let starts = 0;
  for (let i = text.indexOf("<"); i >= 0; i = text.indexOf("<", i + 1)) {
    if (text[i + 1] !== "/" && ++starts > maxNodes) return;
  }
  const source = document.implementation
    .createHTMLDocument("")
    .createElement("template");
  source.innerHTML = text;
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
