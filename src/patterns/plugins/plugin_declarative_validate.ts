export const PLUGIN_UI_LIMITS = {
  maxNodes: 5000,
  maxDepth: 64,
  maxTreeBytes: 512 * 1024,
  maxTextLength: 16 * 1024,
  maxLabelLength: 1024,
  maxPropsPerNode: 32,
  maxSelectOptions: 500,
  maxRadioOptions: 50,
  maxTableColumns: 32,
  maxTableRows: 5000,
  maxTreeItems: 2000,
  maxTreeItemDepth: 16,
  maxKeyValueItems: 200,
  maxDocumentLength: 64 * 1024,
} as const;

export const PLUGIN_UI_TAGS = [
  "Stack",
  "Row",
  "Box",
  "Grid",
  "Toolbar",
  "Text",
  "Heading",
  "Badge",
  "Card",
  "Callout",
  "Separator",
  "Progress",
  "Spinner",
  "Skeleton",
  "EmptyState",
  "RelativeTime",
  "Link",
  "Code",
  "CodeView",
  "Markdown",
  "Image",
  "KeyValue",
  "List",
  "ListItem",
  "Table",
  "Tree",
  "Tabs",
  "Tab",
  "Collapsible",
  "Field",
  "Button",
  "IconButton",
  "Input",
  "Textarea",
  "Switch",
  "Checkbox",
  "RadioGroup",
  "Slider",
  "Select",
] as const;

export type PluginUiTag = (typeof PLUGIN_UI_TAGS)[number];

const ALLOWED_TAGS = new Set<string>(PLUGIN_UI_TAGS);
const CALLBACK_ID_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export type PluginUiCallback = { $callback: string };

export interface PluginUiElement {
  type: PluginUiTag;
  props?: Record<string, unknown>;
  children?: PluginUiNode[];
}

export type PluginUiNode = PluginUiElement | string | number | boolean | null;

export function isPluginUiCallback(value: unknown): value is PluginUiCallback {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof (value as Record<string, unknown>).$callback === "string" &&
    CALLBACK_ID_RE.test((value as Record<string, unknown>).$callback as string)
  );
}

export function safePluginHref(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function safePluginImageSrc(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2 * 1024 * 1024) return null;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "misty-plugin:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export type PluginUiValidation =
  | { ok: true; tree: PluginUiNode }
  | { ok: false; error: string };

function countTreeItems(items: unknown, depth: number): { count: number; error?: string } {
  if (!Array.isArray(items)) return { count: 0 };
  if (depth > PLUGIN_UI_LIMITS.maxTreeItemDepth) {
    return { count: 0, error: `Tree nesting exceeds ${PLUGIN_UI_LIMITS.maxTreeItemDepth}.` };
  }
  let count = 0;
  for (const item of items) {
    count += 1;
    if (count > PLUGIN_UI_LIMITS.maxTreeItems) {
      return { count, error: `Tree items exceed ${PLUGIN_UI_LIMITS.maxTreeItems}.` };
    }
    if (item && typeof item === "object" && "children" in item) {
      const sub = countTreeItems((item as Record<string, unknown>).children, depth + 1);
      if (sub.error) return sub;
      count += sub.count;
      if (count > PLUGIN_UI_LIMITS.maxTreeItems) {
        return { count, error: `Tree items exceed ${PLUGIN_UI_LIMITS.maxTreeItems}.` };
      }
    }
  }
  return { count };
}

export function validatePluginUiTree(raw: unknown): PluginUiValidation {
  let nodes = 0;
  let approxBytes = 0;

  function addBytes(n: number): string | null {
    approxBytes += n;
    if (approxBytes > PLUGIN_UI_LIMITS.maxTreeBytes) {
      return `UI tree exceeds ${PLUGIN_UI_LIMITS.maxTreeBytes} byte budget.`;
    }
    return null;
  }

  function walk(node: unknown, depth: number): string | null {
    if (depth > PLUGIN_UI_LIMITS.maxDepth) {
      return `UI tree depth exceeds ${PLUGIN_UI_LIMITS.maxDepth}.`;
    }
    if (node === null || node === undefined || typeof node === "boolean" || typeof node === "number") {
      return addBytes(8);
    }
    if (typeof node === "string") {
      if (node.length > PLUGIN_UI_LIMITS.maxTextLength) {
        return `Text node exceeds ${PLUGIN_UI_LIMITS.maxTextLength} characters.`;
      }
      return addBytes(node.length * 2 + 8);
    }
    if (typeof node !== "object" || Array.isArray(node)) {
      return "UI tree contains an invalid node.";
    }
    nodes += 1;
    if (nodes > PLUGIN_UI_LIMITS.maxNodes) {
      return `UI tree exceeds ${PLUGIN_UI_LIMITS.maxNodes} nodes.`;
    }
    const el = node as Record<string, unknown>;
    if (typeof el.type !== "string" || !ALLOWED_TAGS.has(el.type)) {
      return `Unsupported UI component: ${String(el.type)}`;
    }
    const baseErr = addBytes(32 + el.type.length * 2);
    if (baseErr) return baseErr;

    if (el.props !== undefined) {
      if (!el.props || typeof el.props !== "object" || Array.isArray(el.props)) {
        return `Invalid props on ${el.type}.`;
      }
      const entries = Object.entries(el.props as Record<string, unknown>);
      if (entries.length > PLUGIN_UI_LIMITS.maxPropsPerNode) {
        return `${el.type} exceeds ${PLUGIN_UI_LIMITS.maxPropsPerNode} props.`;
      }
      for (const [key, value] of entries) {
        if (key === "__proto__" || key === "constructor" || key === "prototype") {
          return `Unsafe prop name ${key}.`;
        }
        if (typeof value === "string") {
          const limit =
            (el.type === "Markdown" && key === "content") || (el.type === "CodeView" && key === "code")
              ? PLUGIN_UI_LIMITS.maxDocumentLength
              : PLUGIN_UI_LIMITS.maxTextLength;
          if (value.length > limit) return `${el.type}.${key} exceeds ${limit} characters.`;
          const err = addBytes(key.length * 2 + value.length * 2 + 16);
          if (err) return err;
        } else if (value && typeof value === "object" && !Array.isArray(value) && "$callback" in value) {
          if (!isPluginUiCallback(value)) return `Invalid callback id on ${el.type}.${key}.`;
          const err = addBytes(64);
          if (err) return err;
        } else {
          const err = addBytes(key.length * 2 + 24);
          if (err) return err;
        }
      }
      const p = el.props as Record<string, unknown>;
      if (el.type === "Select" && Array.isArray(p.options) && p.options.length > PLUGIN_UI_LIMITS.maxSelectOptions) {
        return `Select exceeds ${PLUGIN_UI_LIMITS.maxSelectOptions} options.`;
      }
      if (el.type === "RadioGroup" && Array.isArray(p.options) && p.options.length > PLUGIN_UI_LIMITS.maxRadioOptions) {
        return `RadioGroup exceeds ${PLUGIN_UI_LIMITS.maxRadioOptions} options.`;
      }
      if (el.type === "Table") {
        if (Array.isArray(p.columns) && p.columns.length > PLUGIN_UI_LIMITS.maxTableColumns) {
          return `Table exceeds ${PLUGIN_UI_LIMITS.maxTableColumns} columns.`;
        }
        if (Array.isArray(p.rows) && p.rows.length > PLUGIN_UI_LIMITS.maxTableRows) {
          return `Table exceeds ${PLUGIN_UI_LIMITS.maxTableRows} rows.`;
        }
      }
      if (el.type === "Tree" && p.items !== undefined) {
        const res = countTreeItems(p.items, 1);
        if (res.error) return res.error;
      }
      if (el.type === "KeyValue" && Array.isArray(p.items) && p.items.length > PLUGIN_UI_LIMITS.maxKeyValueItems) {
        return `KeyValue exceeds ${PLUGIN_UI_LIMITS.maxKeyValueItems} items.`;
      }
    }

    if (el.children !== undefined) {
      if (!Array.isArray(el.children)) return `Invalid children on ${el.type}.`;
      for (const child of el.children) {
        const err = walk(child, depth + 1);
        if (err) return err;
      }
    }
    return null;
  }

  const error = walk(raw, 0);
  if (error) return { ok: false, error };
  return { ok: true, tree: raw as PluginUiNode };
}
