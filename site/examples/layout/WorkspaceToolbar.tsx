import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import {
  AppWorkspaceShell,
  IconButton,
  SidebarToggle,
  TabStrip,
  WorkspaceToolbar,
} from "../../../desktop/src";

export const meta = {
  name: "WorkspaceToolbar",
  file: "layout/WorkspaceToolbar.tsx",
  about:
    "Sidebar, history and search stay beside the tabs as the window narrows.",
  wide: true,
  order: 18,
};

const tabs = ["Hub", "Terminal", "Search"].map((label) => ({
  id: label,
  label,
}));

export default function Example() {
  const [tab, setTab] = useState("Hub");
  const [collapsed, setCollapsed] = useState(false);
  const index = tabs.findIndex((item) => item.id === tab);
  return (
    <AppWorkspaceShell
      side="left"
      data-shell-mode="workbench"
      radius="md"
      navigation={
        <div
          className="misty-sidebar-drawer"
          data-collapsed={collapsed || undefined}
          style={{ gridRow: 3 }}
        />
      }
      header={
        <WorkspaceToolbar
          gridColumn="1 / -1"
          clearsLights
          sidebarButton={
            <SidebarToggle
              side="left"
              collapsed={collapsed}
              onToggle={() => setCollapsed(!collapsed)}
            />
          }
          history={
            <>
              <IconButton
                disabled={index === 0}
                label="Back"
                onClick={() => setTab(tabs[index - 1]!.id)}
              >
                <ArrowLeft />
              </IconButton>
              <IconButton
                disabled={index === tabs.length - 1}
                label="Forward"
                onClick={() => setTab(tabs[index + 1]!.id)}
              >
                <ArrowRight />
              </IconButton>
            </>
          }
          onSearch={() => setTab("Search")}
        >
          <TabStrip
            label="Open pages"
            tabs={tabs}
            active={tab}
            onSelect={setTab}
            windowEdge
          />
        </WorkspaceToolbar>
      }
    />
  );
}
