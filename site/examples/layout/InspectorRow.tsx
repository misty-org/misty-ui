import { useState } from "react";
import { Clock, Link } from "lucide-react";
import { Input, InspectorRow, InspectorSection, TimeField } from "../../../desktop/src";

export const meta = {
  name: "InspectorRow",
  file: "layout/InspectorRow.tsx",
  about: "An item's facts, each edited where it stands beside a small icon, in groups closed by a hairline.",
  wide: false,
  order: 30,
};

export default function Example() {
  const [start, setStart] = useState("09:30");
  const [link, setLink] = useState("");
  return (
    <div className="w-72">
      <InspectorSection label="When">
        <InspectorRow icon={Clock}>
          <TimeField label="Start time" value={start} onChange={setStart} />
        </InspectorRow>
      </InspectorSection>
      <InspectorSection label="Details">
        <InspectorRow icon={Link}>
          <Input
            variant="quiet"
            aria-label="Link"
            placeholder="Link"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
        </InspectorRow>
      </InspectorSection>
    </div>
  );
}
