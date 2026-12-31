import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../desktop/src/overlays/Tooltip";
import { ArtifactHtmlPreview } from "../desktop/src/patterns/collection/ArtifactHtmlPreview";
import { ArtifactSelectionDialog } from "../desktop/src/patterns/collection/ArtifactSelectionDialog";

beforeEach(() => {
  if (!Element.prototype.scrollIntoView)
    Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const button = (name: string) => screen.getByRole("button", { name });
const checkbox = (name: string) =>
  screen.getByRole("checkbox", { name: "Select " + name });
const rows = ["alpha", "beta", "gamma", "delta"].map((id) => ({
  id,
  name: id + ".html",
  size: 100,
  version: 1,
  type: "HTML",
}));
const dialog = (onDownload = vi.fn(), onClose = vi.fn(), files = rows) => (
  <TooltipProvider>
    <ArtifactSelectionDialog
      rows={files}
      formatSize={String}
      onDownload={onDownload}
      onClose={onClose}
    />
  </TooltipProvider>
);

it("runs an interactive artifact apart from the app, with no network and no way out", () => {
  render(
    <TooltipProvider>
      <ArtifactHtmlPreview
        name="chart.html"
        text={`<base href="https://forbidden.invalid"><meta http-equiv="refresh" content="0;url=https://forbidden.invalid">
 <h2>Chart</h2><script>draw()</script>`}
      />
    </TooltipProvider>,
  );
  const frame = screen.getByTitle("chart.html");
  expect(frame.getAttribute("sandbox")).toBe("allow-scripts allow-forms");
  expect(frame.getAttribute("src")).toBeNull();
  expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  const html = frame.getAttribute("srcdoc")!;
  expect(html).toContain("draw()");
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("connect-src 'none'");
  expect(html).toContain("form-action 'none'");
  expect(html).not.toMatch(/<base|http-equiv="refresh"|forbidden/);
});

it("previews static markup, uses a blank sandbox and never forwards an address or script", () => {
  const unsafe = `<style>h2{font-weight:bold}</style><h2>Report</h2><a href="file:///private/data" target="_blank">open</a>
 <a href="misty://commands/run">invoke</a><base href="https://forbidden.invalid">
 <meta http-equiv="refresh" content="0;url=https://forbidden.invalid">
 <link rel="stylesheet" href="https://forbidden.invalid">
 <img src="https://forbidden.invalid/x" onerror="window.bridge()">
 <svg><image href="file:///private"/></svg><audio src="asset://forbidden" autoplay></audio>
 <style>@import "https://forbidden.invalid"</style>
 <div style="background:url(https://forbidden.invalid)">Visible</div>
 <script>window.__TAURI_INTERNALS__.invoke("run")</script><iframe src="file:///private"></iframe>
 <form action="https://forbidden.invalid"><input formaction="https://forbidden.invalid"></form>`;
  const network = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(Error("No network"));
  render(
    <TooltipProvider>
      <ArtifactHtmlPreview name="report.html" text={unsafe} defaultInteractive={false} />
    </TooltipProvider>,
  );
  const frame = screen.getByTitle("report.html");
  expect(frame.getAttribute("sandbox")).toBe("");
  expect(frame.getAttribute("src")).toBeNull();
  expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  const html = frame.getAttribute("srcdoc")!;
  expect(html).toContain("<h2>Report</h2>");
  expect(html).toContain("default-src 'none'");
  expect(html).toContain("form-action 'none'");
  expect(html).not.toMatch(
    /<script|<base|<link|<iframe|<form|<svg|src=|onerror|href=|https?:|file:|misty:|asset:|__TAURI/,
  );
  fireEvent.click(button("Zoom in on preview"));
  expect(frame.style.transform).toBe("scale(1.1)");
  fireEvent.click(screen.getByRole("radio", { name: "Source" }));
  expect(screen.queryByTitle("report.html")).toBeNull();
  expect(document.querySelector("pre")?.textContent).toBe(unsafe);
  fireEvent.click(button("Expand artifact"));
  expect(screen.getByRole("dialog").textContent).toContain(
    "__TAURI_INTERNALS__",
  );
  expect(network).not.toHaveBeenCalled();
});

it("falls back to readable source if the preview cannot finish", () => {
  vi.useFakeTimers();
  render(
    <TooltipProvider>
      <ArtifactHtmlPreview name="brief.htm" text="<b>Safe</b>" />
    </TooltipProvider>,
  );
  act(() => vi.advanceTimersByTime(20001));
  screen.getByText(/couldn’t open/);
  expect(screen.queryByTitle("brief.htm")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "Source" }));
  screen.getByText("<b>Safe</b>");
});

it("checks a range in either direction, prunes hidden rows and submits exact versions once", async () => {
  const save = vi.fn().mockResolvedValue(undefined),
    close = vi.fn();
  render(dialog(save, close));
  fireEvent.click(checkbox("gamma.html"));
  fireEvent.click(checkbox("alpha.html"), { shiftKey: true });
  expect(checkbox("visible files").getAttribute("aria-checked")).toBe("mixed");
  expect(checkbox("beta.html").getAttribute("aria-checked")).toBe("true");
  fireEvent.change(screen.getByLabelText("Filter files"), {
    target: { value: "BEtA" },
  });
  expect(checkbox("visible files").getAttribute("aria-checked")).toBe("true");
  fireEvent.change(screen.getByLabelText("Filter files"), {
    target: { value: "" },
  });
  expect(checkbox("gamma.html").getAttribute("aria-checked")).toBe("false");
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(button("Download"));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(save).toHaveBeenCalledExactlyOnceWith(
    [rows[1]],
    expect.any(AbortSignal),
    expect.any(Function),
  );
});

it("clears changed versions and cancels an active preparation without a second click", async () => {
  const save = vi.fn(() => new Promise(() => {})),
    close = vi.fn();
  const { rerender } = render(dialog(save, close));
  fireEvent.click(checkbox("visible files"));
  rerender(
    dialog(
      save,
      close,
      rows.map((row) => ({ ...row, version: 2 })),
    ),
  );
  expect(button("Download").hasAttribute("disabled")).toBe(true);
  fireEvent.click(checkbox("visible files"));
  fireEvent.click(button("Download"));
  expect(save).toHaveBeenCalledOnce();
  const signal = save.mock.calls[0] as unknown as [unknown, AbortSignal];
  expect(signal[1].aborted).toBe(false);
  fireEvent.click(button("Cancel"));
  expect(signal[1].aborted).toBe(true);
  expect(close).toHaveBeenCalledOnce();
});

it("blocks excess bytes, huge filters and hidden selection and keeps failed requests retryable", async () => {
  const save = vi.fn().mockRejectedValue(Error("private endpoint"));
  const { rerender } = render(
    dialog(save, vi.fn(), [{ ...rows[0], size: 33 * 1024 * 1024 }]),
  );
  fireEvent.click(checkbox("visible files"));
  expect(button("Download").hasAttribute("disabled")).toBe(true);
  rerender(dialog(save));
  fireEvent.change(screen.getByLabelText("Filter files"), {
    target: { value: "💡".repeat(1000) },
  });
  screen.getByText("Shorten your search.");
  fireEvent.change(screen.getByLabelText("Filter files"), {
    target: { value: "" },
  });
  fireEvent.click(checkbox("visible files"));
  fireEvent.click(button("Download"));
  await screen.findByText(/Couldn’t download/);
  expect(screen.queryByText(/private endpoint/)).toBeNull();
  expect(checkbox("visible files").getAttribute("aria-checked")).toBe("true");
});
