import {
  FormFactorProvider,
  LargeTitleHeader,
  ListRow,
  StackNavigator,
  StackPage,
  Surface,
  useStack,
  type StackRoute,
} from "../../../desktop/src";

export const meta = {
  name: "StackNavigator",
  file: "navigation/StackNavigator.tsx",
  about:
    "Open a row to push its page; go back with Back or by swiping from the left edge, which drags both pages and pops past half way.",
  order: 130,
};

function route(name: string, depth: number): StackRoute {
  return { key: `${name}-${depth}`, title: name, render: () => <Page name={name} depth={depth} /> };
}

function Page({ name, depth }: { name: string; depth: number }) {
  const stack = useStack();
  const rows = ["Group chat", "Pricing audit", "Launch plan", "Weekend build"];
  return (
    <StackPage>
      <LargeTitleHeader title={name} />
      <div className="px-2">
        {rows.map((row) => (
          <ListRow key={row} label={row} onOpen={() => stack?.push(route(row, depth + 1))} />
        ))}
      </div>
    </StackPage>
  );
}

export default function Example() {
  return (
    <FormFactorProvider value="touch" scope="local">
      <Surface tone="page" edge="hairline" radius="xl" className="relative h-120 w-90 overflow-hidden">
        <StackNavigator initialRoutes={[route("Spaces", 0)]} label="Spaces" />
      </Surface>
    </FormFactorProvider>
  );
}
