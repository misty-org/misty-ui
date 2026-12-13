import { ResizeGrip, Surface } from "../../../src";

export const meta = {
  name: "ResizeGrip",
  file: "controls/ResizeGrip.tsx",
  about: "The handle that sizes a block in a document: along its foot for a height, in its corner for a width.",
  order: 60,
};

export default function Example() {
  return (
    <div className="flex gap-4">
      <Surface tone="card" edge="hairline" radius="xl" className="group/resize relative h-32 w-56">
        <ResizeGrip label="Preview height, 128 pixels" placement="bottom" onPointerDown={() => undefined} />
      </Surface>
      <Surface tone="card" edge="hairline" radius="xl" className="group/resize relative h-32 w-56">
        <ResizeGrip label="Image width, 60 percent" placement="corner" onPointerDown={() => undefined} />
      </Surface>
    </div>
  );
}
