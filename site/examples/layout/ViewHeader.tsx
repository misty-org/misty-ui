import React from "react";
import { Filter, Folder, LayoutGrid, } from "lucide-react";
import { ViewHeader } from "../../../desktop/src";

export const meta = { name: "ViewHeader", file: "layout/ViewHeader.tsx", about: "", wide: true, order: 2 };

function ResizableBox(props: { children: React.ReactNode; height?: string }) {
  return (
    <div
      className="min-w-48 resize-x overflow-hidden rounded-lg border border-dashed border-charcoal-border p-1"
      style={{ width: "100%", height: props.height }}
    >
      {props.children}
    </div>
  );
}

export default function Example() {
  return (
    <ResizableBox>
      <ViewHeader
        title="Library"
        lead={Folder}
        actions={[
          { id: "filter", icon: Filter, label: "Filter", priority: 2 },
          { id: "grid", icon: LayoutGrid, label: "Grid", priority: 1 },
        ]}
      />
    </ResizableBox>
  );
}
