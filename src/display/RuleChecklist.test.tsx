import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { RuleChecklist } from "./RuleChecklist";

afterEach(cleanup);

it("says which rules are met", () => {
  const rules = [
    { label: "At least 8 characters", met: true },
    { label: "A special character", met: false },
  ];
  render(<RuleChecklist label="Password rules" rules={rules} />);
  expect(screen.getByRole("list", { name: "Password rules" })).toBeTruthy();
  const said = screen.getAllByRole("listitem").map((item) => item.textContent);
  expect(said).toEqual(["At least 8 characters, met", "A special character, not met"]);
});
