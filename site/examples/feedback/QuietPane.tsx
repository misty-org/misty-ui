import React from "react";
import { QuietPane, Surface } from "../../../desktop/src";

export const meta = {
  name: "QuietPane",
  file: "feedback/QuietPane.tsx",
  about: "",
  wide: false,
  order: 11,
};

const column = "grid gap-3";

function Pane(props: { children: React.ReactNode; height?: string }) {
  return (
    <Surface
      tone="page"
      edge="hairline"
      radius="lg"
      className={`relative overflow-hidden ${props.height ?? "h-56"}`}
    >
      {props.children}
    </Surface>
  );
}

export default function Example() {
  return (
    <div className={column}>
      <Pane height="h-40">
        <QuietPane />
      </Pane>
    </div>
  );
}
