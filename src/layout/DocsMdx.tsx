import {
  Children,
  isValidElement,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from "react";

import { cn } from "../class_names";
import { CodeBlock, type CodeLanguage } from "../display/CodeBlock";
import { ProseTable } from "../display/Prose";
import {
  DocsCallout,
  DocsCards,
  DocsCodeTabs,
  DocsFileTree,
  DocsPropsTable,
  DocsStep,
  DocsSteps,
  DocsTab,
  DocsTabs,
  type DocsCalloutKind,
} from "./DocsBlocks";
import { DocsCard, DocsHeading } from "./DocsLayout";

const languages: Record<string, CodeLanguage> = {
  tsx: "tsx",
  jsx: "tsx",
  ts: "ts",
  typescript: "ts",
  js: "ts",
  javascript: "ts",
  css: "css",
  bash: "bash",
  sh: "bash",
  shell: "bash",
  json: "json",
};

/** The plain text of a heading or a quote's first line, for an anchor id or a callout's kind. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** An anchor id from a heading's words: "Before you start" is `before-you-start`. */
export const docsSlug = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

function Heading({ level, children }: { level: 2 | 3; children?: ReactNode }) {
  return (
    <DocsHeading id={docsSlug(textOf(children))} level={level}>
      {children}
    </DocsHeading>
  );
}

function Pre({ children }: { children?: ReactNode }) {
  const code = Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>;
  const language = /language-(\S+)/.exec(code.props.className ?? "")?.[1]?.toLowerCase();
  const known = language ? languages[language] : undefined;
  const header = known === "bash" ? "Terminal" : language;
  return (
    <div className="my-6">
      <CodeBlock code={textOf(code.props.children).replace(/\n$/, "")} language={known} header={header} />
    </div>
  );
}

const quoteKinds: Record<string, DocsCalloutKind> = {
  NOTE: "note",
  IMPORTANT: "note",
  TIP: "tip",
  WARNING: "warning",
  CAUTION: "danger",
};

/** A quote is a note, or the callout GitHub's `> [!WARNING]` names, its marker left out. */
function Quote({ children }: { children?: ReactNode }) {
  const parts = Children.toArray(children).filter((child) => !(typeof child === "string" && !child.trim()));
  const first = parts[0];
  const marker = /^\s*\[!(\w+)\]\s*/.exec(textOf(first));
  const kind = marker ? quoteKinds[marker[1].toUpperCase()] : undefined;
  if (!kind || !isValidElement<{ children?: ReactNode }>(first)) return <DocsCallout>{children}</DocsCallout>;
  const lead = Children.toArray(first.props.children);
  const rest = typeof lead[0] === "string" ? [lead[0].replace(/^\s*\[!\w+\]\s*/, ""), ...lead.slice(1)] : lead.slice(1);
  return (
    <DocsCallout kind={kind}>
      {rest.some((part) => textOf(part).trim()) ? <p>{rest}</p> : null}
      {parts.slice(1)}
    </DocsCallout>
  );
}

const textClass = "text-body leading-[1.75]";

/**
 * Every element and block a docs page written in MDX or Markdown is drawn with, for `@mdx-js`'
 * `components` prop: headings anchored for "On this page", code fences as `CodeBlock`s colored by
 * language, quotes as `DocsCallout`s (`> [!WARNING]` picks the kind), tables as `ProseTable`s, and
 * the running text at the docs' own measure. Pages also reach the blocks by short names:
 * `Callout`, `Steps`, `Step`, `CodeTabs`, `Tabs`, `Tab`, `Cards`, `Card`, `FileTree`, `PropsTable`.
 * A page's `# Title` is the site's `DocsTitle`, so a stray `h1` draws nothing. `link` replaces `a`,
 * so a site that routes itself can open its own pages in place.
 *
 * ```tsx
 * <Page components={docsMdxComponents({ link: SiteLink })} />
 * ```
 */
export function docsMdxComponents({
  link: Link,
}: {
  link?: (props: ComponentPropsWithoutRef<"a">) => ReactNode;
} = {}) {
  return {
    h1: () => null,
    h2: ({ children }: { children?: ReactNode }) => <Heading level={2}>{children}</Heading>,
    h3: ({ children }: { children?: ReactNode }) => <Heading level={3}>{children}</Heading>,
    h4: ({ children }: { children?: ReactNode }) => (
      <h4 className="mt-6 mb-2 text-body font-semibold text-cream-bright">{children}</h4>
    ),
    p: ({ children }: { children?: ReactNode }) => <p className={cn("my-4", textClass)}>{children}</p>,
    ul: ({ children }: { children?: ReactNode }) => (
      <ul className="my-4 grid list-disc gap-2 ps-6 marker:text-cream-muted">{children}</ul>
    ),
    ol: ({ children }: { children?: ReactNode }) => (
      <ol className="my-4 grid list-decimal gap-2 ps-6 marker:text-cream-muted">{children}</ol>
    ),
    li: ({ children }: { children?: ReactNode }) => (
      <li className={cn("ps-1 [&>p]:my-0 [&>ul]:my-2 [&>ol]:my-2", textClass)}>{children}</li>
    ),
    strong: ({ children }: { children?: ReactNode }) => (
      <strong className="font-semibold text-cream-bright">{children}</strong>
    ),
    a: (props: ComponentPropsWithoutRef<"a">) => {
      const look =
        "font-medium text-cream-bright underline decoration-charcoal-border-strong underline-offset-[0.2em] hover:decoration-cream";
      return Link ? <Link {...props} className={look} /> : <a {...props} className={look} />;
    },
    code: ({ children }: { children?: ReactNode }) => (
      <code className="rounded-sm bg-control-hover px-1.5 py-px font-mono text-[0.875em] text-cream-bright">
        {children}
      </code>
    ),
    pre: Pre,
    blockquote: Quote,
    table: ({ children }: { children?: ReactNode }) => (
      <div className="my-6">
        <ProseTable>{children}</ProseTable>
      </div>
    ),
    hr: () => <hr className="my-10 border-0 border-t border-charcoal-border" />,
    img: (props: ComponentPropsWithoutRef<"img">) => (
      <img {...props} alt={props.alt ?? ""} className="my-6 w-full rounded-xl border border-charcoal-border" />
    ),
    Callout: DocsCallout,
    Steps: DocsSteps,
    Step: DocsStep,
    CodeTabs: DocsCodeTabs,
    Tabs: DocsTabs,
    Tab: DocsTab,
    Cards: DocsCards,
    Card: DocsCard,
    FileTree: DocsFileTree,
    PropsTable: DocsPropsTable,
  };
}
