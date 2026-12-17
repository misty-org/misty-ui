import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  PLUGIN_UI_LIMITS,
  PLUGIN_UI_TAGS,
  safePluginHref,
  safePluginImageSrc,
  validatePluginUiTree,
} from "../src/patterns/plugins/plugin_declarative_validate";
import { PluginDeclarativeRenderer } from "../src/patterns/plugins/PluginDeclarativeRenderer";
import { PluginSandboxFrame } from "../src/patterns/plugins/PluginSandboxFrame";

afterEach(cleanup);

it("renders all 39 semantic plugin UI tags and dispatches callbacks", () => {
  const onEvent = vi.fn();
  const children = PLUGIN_UI_TAGS.map((tag) => {
    if (tag === "Tabs") {
      return {
        type: "Tabs",
        props: { label: "Sections", value: "one" },
        children: [{ type: "Tab", props: { value: "one", label: "Tab One" }, children: ["Body"] }],
      };
    }
    if (tag === "Tab") return null;
    if (tag === "Button") {
      return { type: "Button", props: { onPress: { $callback: "run.now" } }, children: ["Run"] };
    }
    if (tag === "Select") {
      return { type: "Select", props: { label: "Pick", options: [{ value: "a", label: "A" }] } };
    }
    if (tag === "RadioGroup") {
      return { type: "RadioGroup", props: { label: "Mode", options: [{ value: "x", label: "X" }] } };
    }
    if (tag === "Table") {
      return { type: "Table", props: { columns: [{ key: "k", label: "K" }], rows: [{ id: "1", k: "v" }] } };
    }
    if (tag === "Tree") {
      return { type: "Tree", props: { items: [{ id: "n1", label: "Node 1" }] } };
    }
    if (tag === "KeyValue") {
      return { type: "KeyValue", props: { items: [{ key: "env", value: "prod" }] } };
    }
    if (tag === "Image") {
      return { type: "Image", props: { src: "https://example.com/a.png", alt: "Logo" } };
    }
    if (tag === "Link") {
      return { type: "Link", props: { href: "https://example.com" }, children: ["Docs"] };
    }
    return { type: tag, props: { title: tag, label: tag, content: tag, code: tag }, children: [] };
  }).filter(Boolean);

  render(<PluginDeclarativeRenderer tree={{ type: "Stack", children }} onEvent={onEvent} />);
  fireEvent.click(screen.getByRole("button", { name: "Run" }));
  expect(onEvent).toHaveBeenCalledWith("run.now", []);
});

it("enforces render budgets and rejects unsafe URLs", () => {
  // Exceeds maxNodes
  const tooMany = {
    type: "Stack",
    children: Array.from({ length: PLUGIN_UI_LIMITS.maxNodes + 1 }, () => ({ type: "Separator" })),
  };
  expect(validatePluginUiTree(tooMany).ok).toBe(false);

  // Exceeds maxDepth
  let deep: Record<string, unknown> = { type: "Text", children: ["leaf"] };
  for (let i = 0; i <= PLUGIN_UI_LIMITS.maxDepth + 2; i++) {
    deep = { type: "Stack", children: [deep] };
  }
  expect(validatePluginUiTree(deep).ok).toBe(false);

  // Exceeds maxPropsPerNode
  const manyProps = Object.fromEntries(
    Array.from({ length: PLUGIN_UI_LIMITS.maxPropsPerNode + 1 }, (_, i) => [`p${i}`, "v"]),
  );
  expect(validatePluginUiTree({ type: "Box", props: manyProps }).ok).toBe(false);

  // Exceeds maxSelectOptions
  const manyOpts = Array.from({ length: PLUGIN_UI_LIMITS.maxSelectOptions + 1 }, (_, i) => ({
    value: `v${i}`,
    label: `V${i}`,
  }));
  expect(validatePluginUiTree({ type: "Select", props: { options: manyOpts } }).ok).toBe(false);

  // Unsafe URLs blocked
  expect(safePluginHref("javascript:alert(1)")).toBeNull();
  expect(safePluginHref("https://example.com/docs")).toBe("https://example.com/docs");
  expect(safePluginImageSrc("data:image/svg+xml;base64,PHN2Zy8+")).toBeNull();
  expect(safePluginImageSrc("data:image/png;base64,iVBORw0KGgo=")).toBeTruthy();
});

it("refuses silent downgrade when requiredFrame is isolated and native frame is unavailable", () => {
  render(
    <PluginSandboxFrame
      title="Arch Board"
      mode="isolated"
      requiredFrame="isolated"
      isolatedAvailable={false}
    />,
  );
  expect(screen.getByText("Isolated desktop frame required")).toBeTruthy();
});
