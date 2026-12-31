import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { WorkspaceHtmlPreview } from "../desktop/src/navigation/workspaces/WorkspaceHtmlPreview";
import { workspaceHtmlDocument } from "../desktop/src/navigation/workspaces/workspaceHtmlDocument";

afterEach(cleanup);

const preview = (text: string, reloadKey = 1) => (
  <WorkspaceHtmlPreview name="page.html" text={text} reloadKey={reloadKey} />
);
const doc = (html: string) =>
  new DOMParser().parseFromString(html, "text/html");

it("renders static styles, tables and alt text with no address, grant or iframe privileges", () => {
  render(
    preview(`<!doctype html>
    <style>.price{font-weight: bold}</style>
    <h1 style="text-align:center">Prices</h1><img alt="Chart" src="price.png">
    <table><tr><td class="price" colspan="2">&lt;5</td></tr></table>`),
  );
  const frame = screen.getByTitle("page.html");
  expect(frame.getAttribute("sandbox")).toBe("");
  expect(frame.getAttribute("src")).toBeNull();
  expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  const parsed = doc(frame.getAttribute("srcdoc")!);
  expect(parsed.querySelector("meta")?.content).toContain("default-src 'none'");
  expect(parsed.body.textContent).toContain("Chart");
  expect(parsed.querySelector("h1")?.style.textAlign).toBe("center");
  expect(parsed.querySelector("td.price")?.textContent).toBe("<5");
  expect(parsed.querySelector("td")?.colSpan).toBe(2);
  expect(parsed.body.querySelector("style")?.textContent).toContain(".price");
  expect(parsed.querySelector("img")).toBeNull();
});

it("rebuilds only passive elements and omits all resource and navigation channels", () => {
  const input = `
    <base href="/private/"><meta http-equiv=refresh content="0;url=hidden">
    <link href="hidden"><iframe srcdoc="<script>hidden</script>"></iframe>
    <style>@import 'hidden';</style><style>body{background:url(hidden)}</style>
    <script>hidden</script><object data="hidden"></object><embed src="hidden">
    <a href="hidden" ping="hidden" onclick="hidden">Visible</a>
    <form action="hidden"><input value="hidden" autofocus><button formaction="hidden">Go</button></form>
    <img srcset="hidden" onerror="hidden"><svg><image href="hidden"/></svg>
    <math><annotation-xml><a href="hidden">hidden</a></annotation-xml></math>
    <p onclick="hidden" style="background: image-set('hidden')">OK</p>
    <style>body{background:UR/**/L(hidden)}</style>
    <p style="background: u&#92;72l(hidden)">Fine</p>
    <div class='&quot; onclick=&quot;escaped'>&lt;script&gt;escaped&lt;/script&gt;</div>
  `;
  const html = workspaceHtmlDocument(input)!;
  const parsed = doc(html);
  expect(html).not.toContain("hidden");
  expect(parsed.querySelector("a")?.textContent).toBe("Visible");
  expect(parsed.querySelector("div")?.textContent).toBe(
    "<script>escaped</script>",
  );
  expect(
    parsed.querySelector(
      "iframe,object,embed,script,button,input,[onclick],[src],[href]",
    ),
  ).toBeNull();
  expect(parsed.querySelectorAll("meta")).toHaveLength(2);
});

it("steps and resets zoom locally and reloads only the document", () => {
  const view = render(preview("<h1>Test</h1>"));
  const frame = screen.getByTitle("page.html");
  const press = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  press("Zoom in on preview");
  expect(frame.style.transform).toBe("scale(1.1)");
  view.rerender(preview("<p>Revised</p>", 2));
  const next = screen.getByTitle("page.html");
  expect(next).not.toBe(frame);
  expect(next.getAttribute("srcdoc")).toContain("Revised");
  expect(next.style.transform).toBe("scale(1.1)");
  press("Zoom out of preview");
  press("Zoom out of preview");
  expect(next.style.transform).toBe("scale(0.9)");
  press("Reset preview zoom");
  expect(next.style.transform).toBe("scale(1)");
});

it("declines overlarge or deeply nested documents before displaying a partial result", () => {
  render(preview("a".repeat(10 * 1024 * 1024 + 1)));
  expect(screen.queryByTitle("page.html")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Source");
  expect(workspaceHtmlDocument("<div>".repeat(90))).toBeUndefined();
  expect(workspaceHtmlDocument("<br>".repeat(60001))).toBeUndefined();
});
