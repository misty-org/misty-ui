import { useState } from "react";
import {
  PluginStatusBarItems,
  StatusBarSurface,
  type PluginStatusContribution,
} from "../../../src";

export const meta = {
  name: "PluginStatusBarItems",
  file: "patterns/plugin_status/PluginStatusBarItems.tsx",
  about: "Pause or resume the sample build queue. Its status updates on the left.",
  wide: true,
  order: 19,
};

export default function PluginStatusExample() {
  const [paused, setPaused] = useState(false);
  const contributions: PluginStatusContribution[] = [
    {
      id: "builds",
      name: "Build queue",
      items: [
        {
          id: "state",
          icon: "hammer",
          alignment: "left",
          tone: paused ? "warning" : "success",
          text: paused ? "Paused" : "Running",
        },
        {
          id: "toggle",
          icon: paused ? "play" : "pause",
          command: "queue.toggle",
          text: paused ? "Resume builds" : "Pause builds",
        },
      ],
    },
  ];
  const commands = new Map([["queue.toggle", () => setPaused((value) => !value)]]);
  return (
    <StatusBarSurface
      start={
        <PluginStatusBarItems alignment="left" contributions={contributions} commands={commands} />
      }
      end={
        <PluginStatusBarItems alignment="right" contributions={contributions} commands={commands} />
      }
    />
  );
}
