import { Funnel } from "lucide-react";
import {
  SheetCellBox,
  SheetCellButton,
  SheetCommentMark,
  SheetCorner,
  SheetFillHandle,
  SheetGridLine,
  SheetHeaderBox,
  SheetSelectionBox,
  SheetTabDot,
} from "../../../src";

export const meta = {
  name: "SheetSelectionBox",
  file: "patterns/sheet/SheetGridMarks.tsx",
  about: "The marks over a spreadsheet's grid: the active cell, a picked range, the fill handle, a found cell, a comment and the frozen edge.",
  order: 123,
};

const w = 112;
const h = 31.5;
const box = (r: number, c: number, rows = 1, cols = 1) => ({ left: 45 + c * w, top: 27 + r * h, width: cols * w, height: rows * h });

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-48 w-[31rem] overflow-hidden rounded-lg hairline-outline">
        <SheetCorner box={{ left: 0, top: 0, width: 45, height: 27 }} onPointerDown={() => undefined} />
        {["A", "B", "C", "D"].map((name, c) => (
          <SheetHeaderBox key={name} box={{ left: 45 + c * w, top: 0, width: w, height: 27 }} lit={c < 2}>
            {name}
          </SheetHeaderBox>
        ))}
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => (
            <SheetCellBox key={`${r}:${c}`} box={box(r, c)} inRange={r < 3 && c < 2 && !(r === 0 && c === 0)} numeric={c === 1}>
              {r === 0 && c === 0 ? "Region" : c === 1 ? String(1200 + r * 340) : ""}
              {r === 0 && c === 0 ? (
                <SheetCellButton label="Filter A" pressed onClick={() => undefined}>
                  <Funnel />
                </SheetCellButton>
              ) : null}
            </SheetCellBox>
          )),
        )}
        <SheetSelectionBox kind="range" box={box(0, 0, 3, 2)} />
        <SheetSelectionBox kind="active" box={box(0, 0)} />
        <SheetSelectionBox kind="found" box={box(2, 1)} />
        <SheetCommentMark box={box(1, 1)} />
        <SheetFillHandle box={{ left: 45 + 2 * w, top: 27 + 3 * h }} onPointerDown={() => undefined} />
        <SheetGridLine tone="frozen" box={{ left: 0, top: 27 + h, width: "100%", height: 2 }} />
      </div>
      <div className="flex items-center gap-2">
        <SheetTabDot color="var(--color-tone-green)" />
        <SheetTabDot color="var(--color-tone-blue)" />
      </div>
    </div>
  );
}
