import type * as React from "react";
import { Button } from "../../controls/Button";
import { CodeBlock } from "../../display/CodeBlock";
import { Text } from "../../display/Text";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../layout/Collapsible";
import {
  isPluginUiCallback,
  type PluginUiElement,
  type PluginUiNode,
} from "./plugin_declarative_validate";
import type { PluginUiEventHandler } from "./PluginDeclarativeControls";

type TableColumn = { key: string; label?: string };
type TableRow = Record<string, unknown> & { id?: string };
type TreeItem = { id: string; label: string; children?: TreeItem[] };
type KvItem = { key: string; label?: string; value?: unknown };

function invokeCb(prop: unknown, onEvent: PluginUiEventHandler, ...args: unknown[]) {
  if (isPluginUiCallback(prop)) onEvent(prop.$callback, args);
}

function renderTreeItems(
  items: TreeItem[],
  depth: number,
  selected: string | undefined,
  onSelect: unknown,
  onEvent: PluginUiEventHandler,
): React.ReactNode {
  return items.map((item) => (
    <div key={item.id} style={{ paddingLeft: depth * 12 }} className="flex flex-col">
      <Button
        variant={selected === item.id ? undefined : "quiet"}
        size="sm"
        className="justify-start"
        onClick={() => invokeCb(onSelect, onEvent, item.id)}
      >
        {item.label}
      </Button>
      {Array.isArray(item.children) && item.children.length > 0 &&
        renderTreeItems(item.children, depth + 1, selected, onSelect, onEvent)}
    </div>
  ));
}

export function renderDeclarativeData(
  el: PluginUiElement,
  key: React.Key,
  onEvent: PluginUiEventHandler,
  renderChildren: (nodes?: PluginUiNode[]) => React.ReactNode,
): React.ReactNode | undefined {
  const p = el.props ?? {};

  switch (el.type) {
    case "CodeView":
      return (
        <CodeBlock
          key={key}
          code={typeof p.code === "string" ? p.code : ""}
          wrap={Boolean(p.wrap)}
        />
      );
    case "Markdown": {
      const content = typeof p.content === "string" ? p.content : "";
      return (
        <div key={key} className="space-y-1 text-body text-cream whitespace-pre-wrap break-words">
          {content}
        </div>
      );
    }
    case "KeyValue": {
      const items = Array.isArray(p.items) ? (p.items as KvItem[]) : [];
      return (
        <dl
          key={key}
          aria-label={typeof p.label === "string" ? p.label : undefined}
          className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-meta"
        >
          {items.map((item, i) => (
            <div key={item.key ?? i} className="contents">
              <dt className="text-cream-muted">{item.label ?? item.key}</dt>
              <dd className="text-cream break-words">{String(item.value ?? "")}</dd>
            </div>
          ))}
        </dl>
      );
    }
    case "Table": {
      const columns = Array.isArray(p.columns) ? (p.columns as TableColumn[]) : [];
      const rows = Array.isArray(p.rows) ? (p.rows as TableRow[]) : [];
      return (
        <div key={key} className="w-full overflow-x-auto rounded-lg border border-charcoal-border">
          <table
            aria-label={typeof p.label === "string" ? p.label : "Table"}
            className="w-full border-collapse text-left text-meta"
          >
            <thead className="border-b border-charcoal-border bg-charcoal-card">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-3 py-1.5 font-medium text-cream-muted">
                    {col.label ?? col.key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-border">
              {rows.length ? (
                rows.map((row, idx) => (
                  <tr
                    key={row.id ?? idx}
                    onClick={() => invokeCb(p.onRowAction, onEvent, row.id ?? String(idx))}
                    className="hover:bg-row-hover"
                  >
                    {columns.map((col) => (
                      <td key={col.key} className="px-3 py-1.5 text-cream">
                        {String(row[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={Math.max(columns.length, 1)} className="px-3 py-3 text-cream-muted">
                    {typeof p.emptyText === "string" ? p.emptyText : "No rows"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      );
    }
    case "Tree": {
      const items = Array.isArray(p.items) ? (p.items as TreeItem[]) : [];
      return (
        <div
          key={key}
          role="tree"
          aria-label={typeof p.label === "string" ? p.label : "Tree"}
          className="flex flex-col gap-0.5"
        >
          {renderTreeItems(
            items,
            0,
            typeof p.selected === "string" ? p.selected : undefined,
            p.onSelect,
            onEvent,
          )}
        </div>
      );
    }
    case "Tabs": {
      const tabs = (el.children ?? []).filter(
        (c): c is PluginUiElement => !!c && typeof c === "object" && c.type === "Tab",
      );
      const active =
        typeof p.value === "string"
          ? p.value
          : typeof p.defaultValue === "string"
            ? p.defaultValue
            : String(tabs[0]?.props?.value ?? "");
      const activeTab = tabs.find((t) => String(t.props?.value ?? "") === active) ?? tabs[0];
      return (
        <div key={key} className="flex flex-col gap-2">
          <div role="tablist" aria-label={typeof p.label === "string" ? p.label : "Tabs"} className="flex gap-1 border-b border-charcoal-border pb-1">
            {tabs.map((tab, i) => {
              const val = String(tab.props?.value ?? i);
              const isSelected = val === active;
              return (
                <Button
                  key={val}
                  role="tab"
                  aria-selected={isSelected}
                  size="sm"
                  variant={isSelected ? undefined : "quiet"}
                  disabled={Boolean(tab.props?.disabled)}
                  onClick={() => invokeCb(p.onChange, onEvent, val)}
                >
                  {String(tab.props?.label ?? val)}
                </Button>
              );
            })}
          </div>
          {activeTab && <div role="tabpanel">{renderChildren(activeTab.children)}</div>}
        </div>
      );
    }
    case "Tab":
      return <div key={key}>{renderChildren(el.children)}</div>;
    case "Collapsible":
      return (
        <Collapsible
          key={key}
          open={typeof p.open === "boolean" ? p.open : undefined}
          defaultOpen={typeof p.defaultOpen === "boolean" ? p.defaultOpen : false}
          disabled={Boolean(p.disabled)}
          onOpenChange={(next) => invokeCb(p.onChange, onEvent, next)}
          className="rounded-lg border border-charcoal-border p-2.5"
        >
          <CollapsibleTrigger className="flex w-full items-center justify-between text-left">
            <Text size="body" weight="medium">
              {typeof p.title === "string" ? p.title : "Details"}
            </Text>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            {renderChildren(el.children)}
          </CollapsibleContent>
        </Collapsible>
      );
    default:
      return undefined;
  }
}
