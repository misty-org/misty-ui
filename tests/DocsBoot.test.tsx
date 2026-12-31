import { StrictMode } from "react";
import { describe, it, expect, beforeAll } from "vitest";
import { render, act } from "@testing-library/react";
import { DocsEditor } from "../desktop/docs/index";

beforeAll(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
  if (!globalThis.IntersectionObserver) {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    } as unknown as typeof IntersectionObserver;
  }
});

describe("DocsEditor boot smoke test", () => {
  it("mounts, boots, unmounts, and remounts cleanly under StrictMode", async () => {
    const errors: unknown[] = [];
    const origError = console.error;
    console.error = (...args: unknown[]) => {
      const msg = String(args[0] ?? "");
      if (msg.includes("fetch failed") || msg.includes("ECONNREFUSED") || msg.includes("wasm")) return;
      errors.push(args);
      origError(...args);
    };
    try {
      const host = {
        document: { bytes: new Uint8Array(), name: "Untitled.docx" },
        save: async () => {},
        changed: () => {},
        bindSave: () => {},
      };
      let unmount!: () => void;
      let container!: HTMLElement;
      await act(async () => {
        ({ unmount, container } = render(
          <StrictMode>
            <DocsEditor host={host} />
          </StrictMode>,
        ));
      });
      const buttons = [...container.querySelectorAll("button")].map((b) => b.textContent?.trim());
      expect(buttons).toContain("File");
      expect(buttons).toContain("Edit");
      expect(buttons).toContain("Format");
      expect(container.querySelector(".pages")).not.toBeNull();
      await act(async () => {
        unmount();
      });
    } finally {
      console.error = origError;
    }
    expect(errors).toEqual([]);
  });
});
