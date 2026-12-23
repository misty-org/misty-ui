import React from "react";
import { FileDiff, FolderOpen, MessageCircle, SquareTerminal } from "lucide-react";
import {
  EditorDockLayout,
  Text,
  type EditorDockAreas,
  type EditorDockSide,
} from "../../../src";

export const meta = {
  name: "EditorDockLayout",
  file: "layout/EditorDockLayout.tsx",
  about: "Four dockable areas (left, right, top, bottom) around the Editor's code surface.",
  wide: true,
  order: 15,
};

type BlockId = "files" | "changes" | "terminal" | "agent";

function EditorDockDemo() {
  const [areas, setAreas] = React.useState<EditorDockAreas<BlockId>>({
    left: ["files", "changes"],
    right: ["agent"],
    top: [],
    bottom: ["terminal"],
  });

  const moveBlock = (block: BlockId, side: EditorDockSide, target?: BlockId, before = false) => {
    setAreas((prev) => {
      const cleaned: Record<EditorDockSide, BlockId[]> = {
        left: prev.left.filter((id) => id !== block),
        right: prev.right.filter((id) => id !== block),
        top: prev.top.filter((id) => id !== block),
        bottom: prev.bottom.filter((id) => id !== block),
      };
      const list = [...cleaned[side]];
      const index = target ? list.indexOf(target) + (before ? 0 : 1) : list.length;
      list.splice(Math.max(0, index), 0, block);
      return { ...cleaned, [side]: list };
    });
  };

  const closeBlock = (block: BlockId) => {
    setAreas((prev) => ({
      left: prev.left.filter((id) => id !== block),
      right: prev.right.filter((id) => id !== block),
      top: prev.top.filter((id) => id !== block),
      bottom: prev.bottom.filter((id) => id !== block),
    }));
  };

  return (
    <div className="h-96">
      <EditorDockLayout<BlockId>
        areas={areas}
        onMoveBlock={moveBlock}
        onCloseBlock={closeBlock}
        blocks={{
          files: {
            id: "files",
            name: "Files",
            icon: FolderOpen,
            content: (
              <div className="p-3">
                <Text size="meta" tone="muted">
                  src/auth.ts
                </Text>
              </div>
            ),
          },
          changes: {
            id: "changes",
            name: "Changes",
            icon: FileDiff,
            content: (
              <div className="p-3">
                <Text size="meta" tone="muted">
                  2 modified files
                </Text>
              </div>
            ),
          },
          terminal: {
            id: "terminal",
            name: "Terminal",
            icon: SquareTerminal,
            content: (
              <div className="p-3">
                <Text size="meta" tone="muted">
                  2 tests passed
                </Text>
              </div>
            ),
          },
          agent: {
            id: "agent",
            name: "Agent",
            icon: MessageCircle,
            content: (
              <div className="p-3">
                <Text size="meta" tone="muted">
                  Ready to help
                </Text>
              </div>
            ),
          },
        }}
        center={
          <div className="flex h-full items-center justify-center p-4">
            <Text size="body" tone="muted">
              Code editor surface
            </Text>
          </div>
        }
      />
    </div>
  );
}

export default function Example() {
  return <EditorDockDemo />;
}
