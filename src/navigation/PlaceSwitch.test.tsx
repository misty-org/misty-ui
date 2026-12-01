import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlaceSwitch } from "./PlaceSwitch";

afterEach(cleanup);

type Place = "personal" | "spaces";

function Harness({ waiting, onChange }: { waiting?: boolean; onChange?: (value: Place) => void }) {
  const [value, setValue] = useState<Place>("personal");
  return (
    <PlaceSwitch<Place>
      label="Place"
      value={value}
      options={[
        { value: "personal", label: "Personal", icon: <svg /> },
        { value: "spaces", label: "Spaces", icon: <svg />, waiting },
      ]}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
    />
  );
}

describe("PlaceSwitch", () => {
  it("is a radio group with the open side checked and the tab stop", () => {
    render(<Harness />);
    expect(screen.getByRole("radiogroup", { name: "Place" })).toBeTruthy();
    const personal = screen.getByRole("radio", { name: "Personal" });
    expect(personal.getAttribute("aria-checked")).toBe("true");
    expect(personal.tabIndex).toBe(0);
    expect(screen.getByRole("radio", { name: "Spaces" }).tabIndex).toBe(-1);
  });

  it("switches on a click", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole("radio", { name: "Spaces" }));
    expect(onChange).toHaveBeenCalledWith("spaces");
    expect(screen.getByRole("radio", { name: "Spaces" }).getAttribute("aria-checked")).toBe("true");
  });

  it("moves the choice and focus with the arrows, ignoring other keys", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("radio", { name: "Personal" }), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("radio", { name: "Personal" }), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("spaces");
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Spaces" }));
    fireEvent.keyDown(screen.getByRole("radio", { name: "Spaces" }), { key: "ArrowUp" });
    expect(onChange).toHaveBeenLastCalledWith("personal");
  });

  it("says the closed side waits on the person", () => {
    render(<Harness waiting />);
    expect(screen.getByRole("radio", { name: "Spaces, waiting for you" })).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Spaces, waiting for you" }));
    expect(screen.getByRole("radio", { name: "Spaces" })).toBeTruthy();
  });

  it("puts the tab stop on the first side when the value is neither", () => {
    render(
      <PlaceSwitch
        label="Place"
        value="other"
        options={[
          { value: "a", label: "A", icon: null },
          { value: "b", label: "B", icon: null },
        ]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "A" }).tabIndex).toBe(0);
  });
});
