import { CircleUser, Laptop, Layers, Search } from "lucide-react";
import {
  FormFactorProvider,
  LargeTitleHeader,
  ListRow,
  StackNavigator,
  StackPage,
  Surface,
  TabBar,
  TabBarItem,
  useStack,
  type StackRoute,
} from "../../../desktop/src";

export const meta = {
  name: "TabBar",
  file: "navigation/TabBar.tsx",
  about:
    "The phone's tabs: each keeps its own stack while another is open. Press the open tab again to go back to its first page.",
  order: 131,
};

function page(name: string): StackRoute {
  return { key: name, title: name, render: () => <Page name={name} /> };
}

function Page({ name }: { name: string }) {
  const stack = useStack();
  return (
    <StackPage>
      <LargeTitleHeader title={name} />
      <div className="px-2">
        {["Harbor", "Weekend build", "Design crit"].map((row) => (
          <ListRow key={row} label={row} onOpen={() => stack?.push(page(row))} />
        ))}
      </div>
    </StackPage>
  );
}

export default function Example() {
  return (
    <FormFactorProvider value="touch" scope="local">
      <Surface tone="page" edge="hairline" radius="xl" className="relative h-120 w-90 overflow-hidden">
        <TabBar label="Places">
          <TabBarItem value="spaces" label="Spaces" icon={Layers} count={3}>
            <StackNavigator initialRoutes={[page("Spaces")]} />
          </TabBarItem>
          <TabBarItem value="search" label="Search" icon={Search}>
            <StackNavigator initialRoutes={[page("Search")]} />
          </TabBarItem>
          <TabBarItem value="computers" label="Computers" icon={Laptop} state="working">
            <StackNavigator initialRoutes={[page("Computers")]} />
          </TabBarItem>
          <TabBarItem value="you" label="You" icon={CircleUser}>
            <StackNavigator initialRoutes={[page("You")]} />
          </TabBarItem>
        </TabBar>
      </Surface>
    </FormFactorProvider>
  );
}
