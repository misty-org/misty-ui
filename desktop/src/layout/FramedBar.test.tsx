import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { SearchField } from "../controls/SearchField";
import { FormFactorProvider } from "../lib/FormFactor";
import { FramedBar } from "./FramedBar";

afterEach(cleanup);

describe("FramedBar", () => {
  it.each(["desktop", "touch"] as const)(
    "clips start and scrolls end on %s so controls can never paint over each other",
    (mode) => {
      const { container } = render(
        <FormFactorProvider value={mode}>
          <FramedBar
            aria-label="Library"
            start={
              <ChoiceGroup
                label="Show"
                value="all"
                onChange={() => {}}
                options={[
                  { value: "all", label: "All" },
                  { value: "private", label: "Private" },
                  { value: "shared", label: "Shared" },
                ]}
              />
            }
          >
            <SearchField value="" onChange={() => {}} placeholder="Search the library" />
          </FramedBar>
        </FormFactorProvider>,
      );

      const bar = container.querySelector('[data-slot="framed-bar"]') as HTMLElement;
      const start = container.querySelector('[data-slot="framed-bar-start"]') as HTMLElement;
      const end = container.querySelector('[data-slot="framed-bar-end"]') as HTMLElement;

      expect(bar.className).toContain("overflow-hidden");
      expect(start.className).toContain("overflow-hidden");
      expect(start.className).toContain("min-w-24");
      expect(start.className).toContain("flex-1");
      expect(end.className).toContain("overflow-x-auto");
      expect(end.className).toContain("overflow-y-hidden");
      expect(end.className).toContain("min-w-0");
      expect(end.className).toContain("shrink");
      expect(end.className).not.toContain("shrink-0");
    },
  );
});
