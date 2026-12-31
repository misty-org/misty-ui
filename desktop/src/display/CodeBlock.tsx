import * as React from "react";

import { cn } from "../classNames";
import { CopyButton } from "../controls/CopyButton";
import {
  highlightCode,
  normalizeCodeLanguage,
  type CodeLanguage,
  type CodeTokenKind,
} from "./highlightCode";
import { Text, type TextTone } from "./Text";

export { normalizeCodeLanguage, type CodeLanguage } from "./highlightCode";

/** Each kind of token wears a tone the theme already has: nothing here is a new color. */
const tokenClass: Partial<Record<CodeTokenKind, string>> = {
  comment: "text-cream-muted italic",
  string: "text-tone-green",
  number: "text-tone-orange",
  keyword: "text-tone-violet",
  function: "text-tone-blue",
  type: "text-tone-amber",
  property: "text-tone-teal",
  tag: "text-tone-pink",
  punctuation: "text-cream-muted",
};

/** Editor decorations and static code blocks share the same theme roles. */
export function codeTokenClass(kind: CodeTokenKind): string {
  return tokenClass[kind] ?? "";
}

export interface CodeBlockProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The code, exactly as it should be copied. */
  code: string;
  /**
   * Long lines wrap onto the next line instead of scrolling sideways. Off by default, since code
   * reads by its lines; turn it on for a command or a path a person should see whole.
   */
  wrap?: boolean;
  /**
   * Colors the code by what each part is (keywords, strings, calls, properties), in the theme's
   * tones. Leave it out for output and plain text, which stay one color.
   */
  language?: CodeLanguage;
  /**
   * A title bar over the code, as a docs page shows a terminal or a file: the label at the start
   * (`true` names the language) and the copy button at the end, always visible. For code a page
   * is about; a command in a sentence stays bare. Any other node stands in the label's place, such
   * as the tabs of `DocsCodeTabs`.
   */
  header?: boolean | string | React.ReactElement;
  /** Shows the copy button. On by default. */
  copy?: boolean;
  /** The copy button's name and tooltip. Defaults to "Copy". */
  copyLabel?: string;
}

/**
 * Code to read and copy: a framed block in the code font at the meta size, scrolling sideways
 * (or wrapping with `wrap`), with a copy button in its corner that shows while the block is
 * hovered or holds focus and always on touch screens. With `language` it colors keywords, strings,
 * calls and properties in the theme's tones. `className` is for layout only.
 *
 * ```tsx
 * <CodeBlock language="bash" code={`claude mcp add misty -- ${command}`} wrap />
 * ```
 */
export function CodeBlock({
  code,
  language,
  header,
  wrap = false,
  copy = true,
  copyLabel = "Copy",
  className,
  ...props
}: CodeBlockProps) {
  return (
    <div
      {...props}
      data-slot="code-block"
      data-wrap={wrap || undefined}
      className={cn(
        "group/code misty-scrollbar-rounded relative min-w-0 rounded-lg bg-charcoal-card",
        className,
      )}
    >
      {header ? (
        <div className="flex h-10 items-center gap-2 border-b border-charcoal-border pr-2 pl-3">
          {React.isValidElement(header) ? (
            <div className="flex min-w-0 flex-1 items-center">{header}</div>
          ) : (
            <Text size="meta" tone="muted" className="min-w-0 flex-1">
              {typeof header === "string" ? header : (language ?? "code")}
            </Text>
          )}
          {copy ? <CopyButton value={code} label={copyLabel} size="sm" /> : null}
        </div>
      ) : null}
      <pre
        className={cn(
          "m-0 min-w-0 px-3 py-2 font-mono text-meta text-cream [tab-size:2]",
          wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "overflow-x-auto whitespace-pre",
          copy && !header && "pr-10",
        )}
      >
        <code>
          {language
            ? highlightCode(code, language).map((token, index) => (
                <span key={index} className={codeTokenClass(token.kind)}>
                  {token.text}
                </span>
              ))
            : code}
        </code>
      </pre>
      {copy && !header ? (
        <CopyButton
          value={code}
          label={copyLabel}
          size="sm"
          className={cn(
            "absolute top-1.5 right-1.5 opacity-0 transition-opacity",
            "group-hover/code:opacity-100 group-focus-within/code:opacity-100",
            "data-[confirmed]:opacity-100 [@media(hover:none)]:opacity-100",
          )}
        />
      ) : null}
    </div>
  );
}

/** The code sizes: micro 12, caption 13, meta 14. */
export type CodeTextSize = "micro" | "caption" | "meta";

const codeSizeClass: Record<CodeTextSize, string> = {
  micro: "text-micro",
  caption: "text-caption",
  meta: "text-meta",
};

export interface CodeTextProps extends React.HTMLAttributes<HTMLPreElement> {
  /** Defaults to caption. */
  size?: CodeTextSize;
  /** One of `Text`'s tones; leave it out to keep the surrounding color. */
  tone?: TextTone;
  ref?: React.Ref<HTMLPreElement>;
}

/**
 * Code with no frame of its own, in the code font: a command, a tool's raw output, a step's text
 * output inside something that already frames it. It keeps its line breaks and wraps long lines
 * rather than scrolling sideways. `className` is for layout only (padding, line height, a max
 * height that scrolls). Code to read and copy by itself is a CodeBlock.
 *
 * ```tsx
 * <CodeText tone="muted" className="max-h-60 overflow-auto px-3">{output}</CodeText>
 * ```
 */
export function CodeText({ size = "caption", tone, className, children, ...props }: CodeTextProps) {
  return (
    <pre
      {...props}
      data-slot="code-text"
      className={cn(
        "m-0 min-w-0 font-mono whitespace-pre-wrap [overflow-wrap:anywhere]",
        codeSizeClass[size],
        className,
      )}
    >
      <Text as="code" bare tone={tone}>
        {children}
      </Text>
    </pre>
  );
}
