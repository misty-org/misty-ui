import { Plus } from "lucide-react";
import {
  FormFactorProvider,
  IconButton,
  LargeTitleHeader,
  ListRow,
  StackNavigator,
  StackPage,
  Surface,
} from "../../../desktop/src";

export const meta = {
  name: "LargeTitleHeader",
  file: "layout/LargeTitleHeader.tsx",
  about: "Scroll the list: the large title goes under the bar and its small twin fades in, over a hairline.",
  order: 130,
};

const channels = Array.from({ length: 24 }, (_, index) => `Channel ${index + 1}`);

export default function Example() {
  return (
    <FormFactorProvider value="touch" scope="local">
      <Surface tone="page" edge="hairline" radius="xl" className="relative h-120 w-90 overflow-hidden">
        <StackNavigator
          initialRoutes={[
            {
              key: "harbor",
              title: "Harbor",
              render: () => (
                <StackPage>
                  <LargeTitleHeader
                    title="Harbor"
                    actions={
                      <IconButton label="New channel">
                        <Plus />
                      </IconButton>
                    }
                  />
                  <div className="px-2">
                    {channels.map((name) => (
                      <ListRow key={name} label={name} onOpen={() => undefined} />
                    ))}
                  </div>
                </StackPage>
              ),
            },
          ]}
        />
      </Surface>
    </FormFactorProvider>
  );
}
