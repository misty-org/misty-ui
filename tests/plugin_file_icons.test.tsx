// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  PluginFileIcon,
  usePluginFileIcons,
  type PluginIconThemeRegistration,
} from "../src/patterns/plugins/PluginFileIcon";
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L8 8" stroke="currentColor" fill="none"/></svg>';
const pack: PluginIconThemeRegistration = {
  icons: { folder: 0 },
  fileNames: { "index.ts": 1 },
  fileExtensions: { ts: 2, "d.ts": 3 },
  folderNames: { src: 4 },
  folderNamesExpanded: { src: 5 },
  svgs: Array(6).fill(icon),
};
function Example({ selection }: { selection?: PluginIconThemeRegistration }) {
  usePluginFileIcons(selection);
  return (
    <>
      {["INDEX.ts", "a.ts", "pack.d.ts", "unknown"].map((name) => (
        <PluginFileIcon name={name} key={name}>
          {name}
        </PluginFileIcon>
      ))}
      <PluginFileIcon name="src" kind="folder">
        src
      </PluginFileIcon>
      <PluginFileIcon name="src" kind="folder" open>
        src
      </PluginFileIcon>
    </>
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("honors exact names, compound extensions and expanded folders, then revokes cached icons on switch", () => {
  let n = 0;
  const revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:test-" + ++n;
      }
      static revokeObjectURL = revokeObjectURL;
    },
  );
  const view = render(<Example selection={pack} />);
  expect(
    [...view.container.querySelectorAll("[data-misty-file-icon]")].map((el) =>
      el.getAttribute("data-misty-file-icon"),
    ),
  ).toEqual(["1", "2", "3", "4", "5"]);
  expect(view.container.textContent).toBe("unknown");
  expect(
    document.getElementById("misty-plugin-icon-theme")?.textContent,
  ).toContain("blob:test-1");
  view.rerender(<Example />);
  expect(
    view.container.querySelectorAll("[data-misty-file-icon]"),
  ).toHaveLength(0);
  expect(document.getElementById("misty-plugin-icon-theme")).toBeNull();
  expect(revokeObjectURL).toHaveBeenCalledTimes(6);
  expect(view.container.textContent).toContain("pack.d.ts");
});
