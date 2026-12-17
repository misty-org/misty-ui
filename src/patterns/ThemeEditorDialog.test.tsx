// Contrast fixtures adapted from T3 Code themePalette.test.ts at 3230a8a3.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { ThemeEditorDialog } from "./ThemeEditorDialog";
import { chromeColorTokens, parseChromePalette } from "./theme_palette";
afterEach(cleanup);
function contrast(a: string, b: string) {
  function luminance(hex: string) {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const l = luminance(a),
    r = luminance(b);
  return (Math.max(l, r) + 0.05) / (Math.min(l, r) + 0.05);
}
it("derives readable canvas, selected and muted colors from exact seeds", () => {
  const seeds = [
    ["light", "#f4f9f2", "#1d8a4e"],
    ["dark", "#101a2c", "#4f8fe8"],
    ["dark", "#211a23", "#df5398"],
    ["light", "#fdf6ec", "#c2571b"],
    ["dark", "#212a32", "#ffffff"],
    ["light", "#e3e6ee", "#000000"],
  ] as const;
  for (const [mode, canvas, accent] of seeds) {
    const tokens = chromeColorTokens(mode, { canvas, accent });
    const ink = mode === "dark" ? "#e6e6e9" : "#26262a";
    expect(tokens["--misty-theme-bg"]).toBe(canvas);
    expect(contrast(canvas, ink)).toBeGreaterThanOrEqual(7);
    for (const role of ["bg", "active", "sidebar", "hover"]) {
      const surface = tokens["--misty-theme-" + role];
      expect(
        contrast(surface, tokens["--misty-theme-text-muted"]),
      ).toBeGreaterThanOrEqual(4.5);
      expect(contrast(surface, ink)).toBeGreaterThanOrEqual(4.5);
    }
    expect(tokens["--misty-theme-danger"]).toBeUndefined();
    expect(tokens["--color-tone-green"]).toBeUndefined();
  }
});
it.each([
  "#ffeeff00",
  "oklch(1 2 3)",
  "url(remote)",
  "#fff",
  "var(--private)",
  "#aaa00b\n",
  {},
])("rejects malformed or dynamic colors (%s)", (accent) => {
  expect(
    parseChromePalette({ light: { canvas: "#ffffff", accent } }),
  ).toBeUndefined();
});
it("projects only validated roles and does not allow a light canvas in a dark palette", () => {
  expect(
    parseChromePalette({
      light: { canvas: "#FFFFFF", accent: "#FEC91D", name: "X" },
      other: "extra",
    }),
  ).toEqual({ light: { canvas: "#ffffff", accent: "#fec91d" } });
  expect(
    chromeColorTokens("dark", { canvas: "#ffffff", accent: "#123456" }),
  ).toEqual({});
});
it("retains the other half across edits, validation and reset, then applies explicitly", () => {
  const onApply = vi.fn();
  render(
    <ThemeEditorDialog
      appearance="dark"
      initial={{ dark: { canvas: "#111111", accent: "#cccccc" } }}
      onApply={onApply}
      onClose={vi.fn()}
    />,
  );
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  const mode = (name: string) =>
    fireEvent.click(screen.getByRole("radio", { name }));
  const change = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  change("Canvas hex color", "#ffffff");
  expect(screen.getByRole("alert").textContent).toMatch(/darker/);
  mode("Light");
  expect(screen.getByRole("alert").textContent).toMatch(/other appearance/);
  click("Canvas #eef7fb");
  change("Choose accent color", "#787878");
  click("Apply colors");
  expect(onApply).not.toHaveBeenCalled();
  mode("Dark");
  click("Reset dark");
  click("Apply colors");
  expect(onApply).toHaveBeenCalledExactlyOnceWith({
    light: { canvas: "#eef7fb", accent: "#787878" },
  });
});
