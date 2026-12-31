import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SourceControlTools } from "./SourceControlTools";

afterEach(cleanup);

it("requires an explicit check and makes unavailable, verified and timed out tools distinct", () => {
  const onCheck = vi.fn();
  const { rerender } = render(
    <SourceControlTools pending={false} failed={false} onCheck={onCheck} />,
  );
  expect(onCheck).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Check local tools" }));
  expect(onCheck).toHaveBeenCalledOnce();
  rerender(<SourceControlTools pending failed={false} onCheck={onCheck} />);
  expect(screen.getByRole("button").hasAttribute("disabled")).toBe(true);
  rerender(
    <SourceControlTools
      pending={false}
      failed={false}
      status={{ git: "missing", github: "verified", gitlab: "timed-out" }}
      onCheck={onCheck}
    />,
  );
  expect(screen.getByRole("status").textContent).toContain("Missing");
  expect(screen.getByText("Verified")).toBeTruthy();
  expect(screen.getByText("Timed out")).toBeTruthy();
  expect(screen.getByText("glab auth login")).toBeTruthy();
  expect(screen.queryByText("gh auth login")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Check again" }));
  expect(onCheck).toHaveBeenCalledTimes(2);
});
