import { CircleAlert, File, Folder, Info, Lightbulb, SquarePen, TriangleAlert, type LucideIcon } from "lucide-react";
import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { Pressable } from "../controls/Pressable";
import { CodeBlock, type CodeLanguage } from "../display/CodeBlock";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { createUiMemory } from "../lib/ui_memory";

const calloutKinds: Record<DocsCalloutKind, { icon: LucideIcon; label: string; iconClass: string }> = {
  note: { icon: Info, label: "Note", iconClass: "text-cream-muted" },
  tip: { icon: Lightbulb, label: "Tip", iconClass: "text-cream-muted" },
  warning: { icon: TriangleAlert, label: "Warning", iconClass: "text-tone-amber" },
  danger: { icon: CircleAlert, label: "Danger", iconClass: "text-tone-red" },
};

export type DocsCalloutKind = "note" | "tip" | "warning" | "danger";

/**
 * Something a docs page wants read before the reader goes on, set apart from the prose on a card
 * with its kind's glyph: a `note` (the default) or `tip` for what helps, a `warning` for what can
 * go wrong (an amber glyph and a stronger edge), and `danger` for what loses data or can't be undone.
 * `title` leads it in bright text; without one the glyph says its kind. Keep it to a few lines:
 * a page full of callouts reads as a page of nothing but. Docs only; a reply's callouts are
 * `ProseCallout`.
 *
 * ```tsx
 * <DocsCallout kind="warning" title="Keep a copy of your secrets">Without them nobody can sign in.</DocsCallout>
 * ```
 */
export function DocsCallout({
  kind = "note",
  title,
  children,
}: {
  kind?: DocsCalloutKind;
  title?: string;
  children?: ReactNode;
}) {
  const { icon: Icon, label, iconClass } = calloutKinds[kind];
  return (
    <Surface
      as="aside"
      tone="card"
      edge={kind === "warning" || kind === "danger" ? "strong" : "hairline"}
      radius="xl"
      aria-label={title ?? label}
      data-slot="docs-callout"
      data-kind={kind}
      className="my-6 flex gap-3 px-4 py-3.5"
    >
      <Icon aria-hidden="true" className={cn("mt-0.75 shrink-0", iconClass)} />
      <div className="grid min-w-0 flex-1 gap-1 text-control leading-[1.65] [&_p]:m-0 [&_p+p]:mt-2">
        {title ? (
          <Text size="control" weight="semibold" tone="bright" wrap>
            {title}
          </Text>
        ) : null}
        {children}
      </div>
    </Surface>
  );
}

/**
 * A task done in order, as numbered steps down one hairline: each `DocsStep` has its number in a
 * small ring on the line, its title, and what to do under it (prose, a `CodeBlock`, a table). The
 * numbers count themselves. Use it where the order matters (installing, setting up); a list of
 * things that can be done in any order is a plain list.
 *
 * ```tsx
 * <DocsSteps>
 *   <DocsStep title="Get the code">…</DocsStep>
 *   <DocsStep title="Start it">…</DocsStep>
 * </DocsSteps>
 * ```
 */
export function DocsSteps({ children }: { children: ReactNode }) {
  return (
    <ol
      data-slot="docs-steps"
      className="my-6 ms-3.5 list-none border-l border-charcoal-border p-0 [counter-reset:docs-step]"
    >
      {children}
    </ol>
  );
}

/** One step of `DocsSteps`: its title, then what to do. */
export function DocsStep({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <li
      className={cn(
        "relative m-0 ps-8 pb-8 last:pb-0 [counter-increment:docs-step]",
        "before:absolute before:-start-3.5 before:top-0 before:grid before:size-7 before:place-items-center",
        "before:rounded-full before:border before:border-charcoal-border-strong before:bg-charcoal-card",
        "before:text-caption before:font-semibold before:text-cream-bright before:content-[counter(docs-step)]",
      )}
    >
      <h3 className="m-0 flex min-h-7 items-center text-body font-semibold text-cream-bright">{title}</h3>
      <div className="mt-1.5 min-w-0 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
    </li>
  );
}

const tabMemory = createUiMemory<string>({
  scope: "docs-tabs",
  normalize: (stored) => (typeof stored === "string" ? stored : undefined),
  limit: 50,
});

/**
 * Which of a set of tabs is open. With a `group`, every set of tabs sharing that group follows the
 * same choice, on this page and the next, and it is kept for the device: pick pnpm once and every
 * install command shows pnpm. Without one, each set keeps its own.
 */
function useChosenTab(labels: string[], group: string | undefined) {
  const remembered = tabMemory.useEntry(group);
  const [own, setOwn] = useState(labels[0]);
  const wanted = group ? remembered : own;
  const chosen = labels.includes(wanted ?? "") ? (wanted as string) : labels[0];
  const choose = (label: string) => (group ? tabMemory.set(group, label) : setOwn(label));
  return [chosen, choose] as const;
}

/**
 * The row of tabs a docs block opens with: the chosen one filled and bright, the rest muted.
 * The arrow keys, Home and End move between them, as a tablist's do, so only the chosen tab is a
 * stop for Tab.
 */
function DocsTabList({
  labels,
  chosen,
  onChoose,
  label,
  idOf,
}: {
  labels: string[];
  chosen: string;
  onChoose: (label: string) => void;
  label: string;
  idOf: (label: string, part: "tab" | "panel") => string;
}) {
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = labels.indexOf(chosen);
    const to =
      event.key === "ArrowRight" ? (at + 1) % labels.length
      : event.key === "ArrowLeft" ? (at - 1 + labels.length) % labels.length
      : event.key === "Home" ? 0
      : event.key === "End" ? labels.length - 1
      : -1;
    if (to < 0) return;
    event.preventDefault();
    onChoose(labels[to]);
    tabs.current[to]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {labels.map((name, index) => (
        <Pressable
          key={name}
          ref={(element) => {
            tabs.current[index] = element;
          }}
          role="tab"
          id={idOf(name, "tab")}
          aria-selected={name === chosen}
          aria-controls={idOf(name, "panel")}
          tabIndex={name === chosen ? 0 : -1}
          wash="control"
          onClick={() => onChoose(name)}
          className={cn(
            "flex h-7 shrink-0 items-center rounded-md px-2.5 text-meta",
            name === chosen ? "bg-control-active font-medium text-cream-bright" : "text-cream-muted",
          )}
        >
          {name}
        </Pressable>
      ))}
    </div>
  );
}

export interface DocsCodeTab {
  /** The tab's name: a package manager, a system or a language ("npm", "macOS"). */
  label: string;
  /** The code, exactly as it should be copied. */
  code: string;
  language?: CodeLanguage;
}

/**
 * The same code in a few forms, one tab each, in one framed block: an install command for npm,
 * pnpm and bun, or a step for macOS and Windows. The copy button copies the open tab. Give sets
 * that hold the same choices one `group` ("package-manager") and they all follow the reader's pick.
 * One piece of code with nothing to choose is a `CodeBlock` with a `header`.
 *
 * ```tsx
 * <DocsCodeTabs group="package-manager" tabs={[{ label: "npm", code: "npm i @misty/sdk", language: "bash" }, …]} />
 * ```
 */
export function DocsCodeTabs({ tabs, group, label = "Code" }: { tabs: DocsCodeTab[]; group?: string; label?: string }) {
  const base = useId();
  const labels = tabs.map((tab) => tab.label);
  const [chosen, choose] = useChosenTab(labels, group);
  const open = tabs.find((tab) => tab.label === chosen) ?? tabs[0];
  if (!open) return null;
  const idOf = (name: string, part: "tab" | "panel") => `${base}-${part}-${labels.indexOf(name)}`;
  return (
    <div data-slot="docs-code-tabs" className="my-6">
      <CodeBlock
        code={open.code}
        language={open.language}
        header={<DocsTabList labels={labels} chosen={open.label} onChoose={choose} label={label} idOf={idOf} />}
        role="tabpanel"
        id={idOf(open.label, "panel")}
        aria-labelledby={idOf(open.label, "tab")}
      />
    </div>
  );
}

const TabsContext = createContext<{ chosen: string; idOf: (label: string, part: "tab" | "panel") => string } | null>(null);

/**
 * Content that differs by the reader's situation, one tab each, such as steps for macOS and
 * Windows: the tab row over a hairline, then the open `DocsTab`'s content. `items` names the tabs
 * in order and each `DocsTab`'s `value` is one of them. `group` works as `DocsCodeTabs`' does.
 * For code alone use `DocsCodeTabs`; for a choice in an app, `ChoiceGroup`.
 *
 * ```tsx
 * <DocsTabs items={["macOS", "Windows"]} group="system">
 *   <DocsTab value="macOS">…</DocsTab>
 *   <DocsTab value="Windows">…</DocsTab>
 * </DocsTabs>
 * ```
 */
export function DocsTabs({
  items,
  group,
  label = "Choices",
  children,
}: {
  items: string[];
  group?: string;
  label?: string;
  children: ReactNode;
}) {
  const base = useId();
  const [chosen, choose] = useChosenTab(items, group);
  const idOf = (name: string, part: "tab" | "panel") => `${base}-${part}-${items.indexOf(name)}`;
  return (
    <Surface tone="none" edge="hairline" radius="xl" data-slot="docs-tabs" className="my-6 overflow-hidden">
      <div className="flex h-10 items-center border-b border-charcoal-border px-2">
        <DocsTabList labels={items} chosen={chosen} onChoose={choose} label={label} idOf={idOf} />
      </div>
      <TabsContext.Provider value={{ chosen, idOf }}>
        <div className="px-4 py-3.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
      </TabsContext.Provider>
    </Surface>
  );
}

/** One tab's content in `DocsTabs`, shown while its `value` is the open tab. */
export function DocsTab({ value, children }: { value: string; children?: ReactNode }) {
  const tabs = useContext(TabsContext);
  if (!tabs || tabs.chosen !== value) return null;
  return (
    <div role="tabpanel" id={tabs.idOf(value, "panel")} aria-labelledby={tabs.idOf(value, "tab")} className="contents">
      {children}
    </div>
  );
}

/**
 * Cards that each open a page, in a grid: three to a row on a wide article, two on a narrower one,
 * one on a phone. Each child is a `DocsCard`. `columns` caps the row (2 for a pair of big choices,
 * 4 for a row of quick starts).
 */
export function DocsCards({ columns = 3, children }: { columns?: 2 | 3 | 4; children: ReactNode }) {
  return (
    <div
      data-slot="docs-cards"
      className={cn(
        "my-6 grid gap-3 sm:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
        columns === 4 && "lg:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}

export interface DocsTreeItem {
  name: string;
  /** What is in a folder; a file has none. */
  children?: DocsTreeItem[];
  /** A few muted words after its name about what it holds. */
  note?: string;
}

function DocsTreeRows({ items, depth }: { items: DocsTreeItem[]; depth: number }) {
  return (
    <ul className={cn("m-0 list-none p-0", depth > 0 && "ms-2.5 border-l border-charcoal-border ps-2.5")}>
      {items.map((item) => {
        const Icon = item.children ? Folder : File;
        return (
          <li key={item.name} className="m-0">
            <div className="flex h-7 min-w-0 items-center gap-2">
              <Icon aria-hidden="true" className="shrink-0 text-cream-muted" />
              <Text size="meta" tone={item.children ? "bright" : "default"}>
                {item.name}
              </Text>
              {item.note ? (
                <Text size="meta" tone="muted" className="min-w-0">
                  {item.note}
                </Text>
              ) : null}
            </div>
            {item.children?.length ? <DocsTreeRows items={item.children} depth={depth + 1} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Folders and files as a small tree, for where a page says what goes where (a settings folder,
 * a repository's layout): each folder's contents set in a step beside a hairline, a few muted words
 * after a name with `note`. It shows, it doesn't open: Files in the app is `ColumnBrowser`.
 *
 * ```tsx
 * <DocsFileTree items={[{ name: ".env", children: [{ name: "misty.env", note: "hostname and sign-in" }] }]} />
 * ```
 */
export function DocsFileTree({ items, label = "Files" }: { items: DocsTreeItem[]; label?: string }) {
  return (
    <Surface tone="card" edge="hairline" radius="xl" role="figure" aria-label={label} data-slot="docs-file-tree" className="my-6 px-4 py-3">
      <DocsTreeRows items={items} depth={0} />
    </Surface>
  );
}

export interface DocsProp {
  name: string;
  /** Its type as written in code (`string`, `"note" | "tip"`). */
  type: string;
  /** What it is when left out. */
  default?: string;
  required?: boolean;
  description?: ReactNode;
}

/**
 * The props or options of a component or a call, for a reference page: each row its name and type
 * in the code font, whether it is required or what it is when left out, and what it does under
 * them. Rows keep the order given: the ones most people set first.
 *
 * ```tsx
 * <DocsPropsTable props={[{ name: "group", type: "string", description: "Tabs that share a choice." }]} />
 * ```
 */
export function DocsPropsTable({ props, label = "Props" }: { props: DocsProp[]; label?: string }) {
  return (
    <Surface tone="none" edge="hairline" radius="xl" data-slot="docs-props" className="my-6 overflow-x-auto">
      <table aria-label={label} className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-charcoal-border bg-charcoal-card">
            <th className="px-4 py-2.5 text-caption font-medium text-cream-muted">Name</th>
            <th className="px-4 py-2.5 text-caption font-medium text-cream-muted">Type</th>
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => (
            <tr key={prop.name} className="border-b border-charcoal-border align-top last:border-b-0">
              <td className="px-4 py-3 whitespace-nowrap">
                <code className="font-mono text-meta text-cream-bright">{prop.name}</code>
                {prop.required ? (
                  <Text size="caption" tone="muted" className="mt-0.5 block">
                    Required
                  </Text>
                ) : null}
              </td>
              <td className="grid gap-1.5 px-4 py-3">
                <code className="font-mono text-meta text-cream [overflow-wrap:anywhere]">{prop.type}</code>
                {prop.default !== undefined ? (
                  <Text size="caption" tone="muted" wrap>
                    Defaults to <code className="font-mono text-cream">{prop.default}</code>
                  </Text>
                ) : null}
                {prop.description ? (
                  <Text size="meta" tone="muted" wrap className="leading-[1.6]">
                    {prop.description}
                  </Text>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Surface>
  );
}

/**
 * The line under a docs page's title about the page itself: when it last changed and a link to
 * change it on GitHub, set off from the article by a hairline under it. `updated` is a date (or
 * anything `Date` reads), written out in the reader's own language. Either may be left out; with
 * neither it draws nothing.
 */
export function DocsPageMeta({ updated, editHref }: { updated?: string | Date; editHref?: string }) {
  if (!updated && !editHref) return null;
  const date = updated ? new Date(updated) : undefined;
  const when = date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(date)
    : undefined;
  return (
    <div data-slot="docs-page-meta" className="-mt-2 mb-8 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-charcoal-border pb-6">
      {when ? (
        <Text size="meta" tone="muted">
          Updated {when}
        </Text>
      ) : null}
      {editHref ? (
        <a href={editHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-meta text-cream-muted no-underline hover:text-cream-bright">
          <SquarePen aria-hidden="true" />
          Edit this page on GitHub
        </a>
      ) : null}
    </div>
  );
}

/**
 * "Was this page helpful?" at the end of a docs page, with Yes and No. A press calls `onAnswer`
 * once and the question thanks the reader in its place; what to do with the answer (count it,
 * open an issue for a No) is the site's.
 */
export function DocsFeedback({
  onAnswer,
  question = "Was this page helpful?",
}: {
  onAnswer: (helpful: boolean) => void;
  question?: string;
}) {
  const [answered, setAnswered] = useState(false);
  const answer = (helpful: boolean) => {
    setAnswered(true);
    onAnswer(helpful);
  };
  return (
    <div data-slot="docs-feedback" aria-live="polite" className="mt-10 flex min-h-8 flex-wrap items-center gap-3 border-t border-charcoal-border pt-6">
      <Text size="meta" tone="muted">
        {answered ? "Thanks for telling us." : question}
      </Text>
      {answered ? null : (
        <div className="flex gap-1.5">
          <Button size="sm" onClick={() => answer(true)}>
            Yes
          </Button>
          <Button size="sm" onClick={() => answer(false)}>
            No
          </Button>
        </div>
      )}
    </div>
  );
}
