// Adapted from T3 Code, apps/web/src/components/chat/SideThreadPane.tsx
// (3230a8a3, MIT, Copyright (c) 2026 T3 Tools Inc.).
import { ArrowLeft, CornerUpLeft } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { FramedBar } from "../layout/FramedBar";

/** A single task's navigation. The surrounding pane owns width and close. */
export function SubagentPaneHeader({
  title,
  onBack,
  onParent,
}: {
  title: string;
  onBack(): void;
  onParent?: () => void;
}) {
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);
  return (
    <FramedBar
      aria-label="Task navigation"
      size="tools"
      start={
        <>
          <IconButton ref={back} label="Back to tasks" onClick={onBack}>
            <ArrowLeft />
          </IconButton>
          <Text
            as="h2"
            dir="auto"
            size="control"
            weight="medium"
            className="min-w-0"
          >
            {title}
          </Text>
        </>
      }
    >
      {onParent ? (
        <IconButton label="Jump to parent message" onClick={onParent}>
          <CornerUpLeft />
        </IconButton>
      ) : null}
    </FramedBar>
  );
}
