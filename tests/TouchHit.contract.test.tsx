import { cleanup, render } from "@testing-library/react";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";

import {
  ActionSheet,
  Button,
  Checkbox,
  FormFactorProvider,
  IconButton,
  ListRow,
  MenuItem,
  NavRow,
  Switch,
  TreeRow,
} from "../desktop/src";

afterEach(cleanup);

function controls() {
  return (
    <>
      <Button>Save</Button>
      <IconButton label="Add">
        <Plus />
      </IconButton>
      <Checkbox aria-label="Picked" />
      <Switch aria-label="On" />
    </>
  );
}

function rows() {
  return (
    <>
      <NavRow>Home</NavRow>
      <ListRow label="Notes" onOpen={() => {}} />
      <TreeRow label="src" onOpen={() => {}} />
    </>
  );
}

function touch(node: ReactNode) {
  return render(
    <FormFactorProvider value="touch" scope="local">
      {node}
    </FormFactorProvider>,
  );
}

describe("touch hit sizes", () => {
  it("gives every control at least the touch hit size", () => {
    const view = touch(controls());
    const interactive = view.container.querySelectorAll(
      "[data-slot=button], [data-slot=checkbox], [data-slot=switch]",
    );
    expect(interactive.length).toBe(4);
    for (const element of interactive) expect(element.hasAttribute("data-touch-hit")).toBe(true);
  });

  it("gives every row at least the touch row's height", () => {
    const view = touch(rows());
    const marked = [...view.container.querySelectorAll("[data-touch-row]")];
    expect(marked.length).toBe(3);
    expect(marked[0].textContent).toBe("Home");
    expect(marked[1].getAttribute("data-slot")).toBe("list-row");
    expect(marked[2].className).toContain("group/row");
  });

  it("gives an action sheet's rows the touch row's height", () => {
    const view = touch(
      <ActionSheet open label="Actions">
        <MenuItem label="Rename" />
        <MenuItem label="Delete" danger />
      </ActionSheet>,
    );
    const items = view.baseElement.querySelectorAll("[role=menuitem][data-slot=action-sheet-item]");
    expect(items.length).toBe(2);
    for (const item of items) expect(item.hasAttribute("data-touch-row")).toBe(true);
  });

  it("leaves the desktop drawing as it was", () => {
    const view = render(
      <>
        {controls()}
        {rows()}
      </>,
    );
    expect(view.container.querySelector("[data-touch-hit], [data-touch-row]")).toBeNull();
  });
});
