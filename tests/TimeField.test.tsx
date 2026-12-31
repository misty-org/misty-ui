import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseTimeText, TimeField } from "../desktop/src";

afterEach(cleanup);

describe("parseTimeText", () => {
  it.each([
    ["8", undefined, "08:00"],
    ["8:30 pm", undefined, "20:30"],
    ["830", undefined, "08:30"],
    ["12am", undefined, "00:00"],
    ["14:00", undefined, "14:00"],
    ["noon", undefined, "12:00"],
    ["2", "13:00", "14:00"],
    ["2:30", "11:00", "14:30"],
    ["25", undefined, null],
    ["soon", undefined, null],
  ])("reads %s near %s as %s", (text, near, time) => {
    expect(parseTimeText(text, near)).toBe(time);
  });
});

describe("TimeField", () => {
  it("settles on Enter and keeps the old time when it can't read the new one", () => {
    const onChange = vi.fn();
    render(<TimeField label="End time" value="12:00" near="11:00" onChange={onChange} />);
    const field = screen.getByLabelText("End time");
    fireEvent.change(field, { target: { value: "soon" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: "2:30" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("14:30");
  });
});
