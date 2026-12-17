// Adapted from Orca shared/skills/discovery/skill-metadata.ts at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
type FrontmatterValue = string | string[];

// Captures the optional indentation indicator, which YAML allows before or after the chomping one.
const BLOCK_SCALAR_HEADER = /^[|>](?:([1-9])[+-]?|[+-]([1-9])?)?(?:\s+#.*)?$/;
const NESTED_MAPPING_KEY = /^[A-Za-z0-9_-]+:(?:\s|$)/;
const DOUBLE_QUOTED_SCALAR = /^"((?:[^"\\]|\\[\s\S])*)"(?:\s+#[\s\S]*)?$/;
const SINGLE_QUOTED_SCALAR = /^'((?:[^']|'')*)'(?:\s+#[\s\S]*)?$/;

const unescapeMalformedDoubleQuoted = (inner: string): string =>
  inner.replace(/\n/g, " ").replace(/\\(["\\])/g, "$1");

// Resolve the quoted strings we generate. Other YAML escapes stay literal
// in this display-only summary. The complete file is always shown beneath it.
function decodeDoubleQuoted(inner: string): string {
  try {
    return JSON.parse('"' + inner + '"');
  } catch {
    return unescapeMalformedDoubleQuoted(inner);
  }
}

const unescapeSingleQuoted = (inner: string): string =>
  inner.replace(/''/g, "'");

function stripQuotePair(value: string): string {
  const trimmed = value.trim();
  const doubleQuoted = DOUBLE_QUOTED_SCALAR.exec(trimmed);
  if (doubleQuoted) {
    return decodeDoubleQuoted(doubleQuoted[1]);
  }
  const singleQuoted = SINGLE_QUOTED_SCALAR.exec(trimmed);
  if (singleQuoted) {
    return unescapeSingleQuoted(singleQuoted[1]);
  }
  // Malformed quoting (e.g. 'Don't do this') keeps the lenient outer-quote strip.
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return unescapeMalformedDoubleQuoted(trimmed.slice(1, -1));
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return unescapeSingleQuoted(trimmed.slice(1, -1));
  }
  return trimmed.replace(/\n/g, " ");
}

function parseYamlFrontmatter(raw: string): Record<string, FrontmatterValue> {
  const lines = raw.replace(/\r\n/g, "\n").replace(/\r$/, "").split("\n");
  const data: Record<string, FrontmatterValue> = Object.create(null);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) {
      index += 1;
      continue;
    }

    const key = match[1];
    let value = match[2].trim();
    if (value === "" || value.startsWith("#")) {
      const items: string[] = [];
      index += 1;
      // YAML allows blank and comment lines between a key and its next-line value.
      while (index < lines.length && /^\s*(?:#.*)?$/.test(lines[index])) {
        index += 1;
      }
      while (index < lines.length) {
        // A sequence dash needs whitespace or end of line after it, so `--flag` stays a scalar.
        const itemMatch = /^\s*-(?:\s(.*))?$/.exec(lines[index]);
        if (!itemMatch) {
          break;
        }
        items.push(stripQuotePair(itemMatch[1] ?? ""));
        index += 1;
      }
      if (items.length > 0) {
        data[key] = items;
        continue;
      }
      if (
        index >= lines.length ||
        !/^\s/.test(lines[index]) ||
        NESTED_MAPPING_KEY.test(lines[index].trim())
      ) {
        data[key] = "";
        continue;
      }
      value = lines[index].trim();
    }

    const blockHeader = BLOCK_SCALAR_HEADER.exec(value);
    if (blockHeader) {
      const block: string[] = [];
      // YAML takes the body indent from the indicator, else from the first non-blank line. The body
      // ends at a column-0 line or a less-indented comment; other less-indented lines are
      // invalid YAML and stay in the body so a mistyped indent never empties the description.
      let bodyIndent = Number(blockHeader[1] ?? blockHeader[2] ?? 0);
      index += 1;
      while (index < lines.length) {
        const indent = lines[index].search(/\S/);
        if (indent !== -1) {
          bodyIndent ||= indent;
          if (
            indent === 0 ||
            (indent < bodyIndent && lines[index][indent] === "#")
          ) {
            break;
          }
        }
        block.push(lines[index]);
        index += 1;
      }
      data[key] = block.join(" ").replace(/\s+/g, " ").trim();
      continue;
    }

    const isPlainScalar = !/^["']/.test(value);
    const folded: string[] = [];
    let segment: string | null = value;
    // YAML folds a scalar's more-indented continuation lines into one space-joined value; a plain
    // scalar ends at an inline ' #' comment. A double-quoted value keeps its line breaks so yaml
    // can tell a plain break from an escaped one.
    while (segment !== null) {
      const commentStart: number = isPlainScalar ? segment.search(/\s#/) : -1;
      folded.push(
        commentStart === -1 ? segment : segment.slice(0, commentStart),
      );
      index += 1;
      segment =
        commentStart === -1 &&
        index < lines.length &&
        /^\s+[^\s#]/.test(lines[index])
          ? lines[index].trim()
          : null;
    }
    data[key] = stripQuotePair(folded.join(value.startsWith('"') ? "\n" : " "));
  }
  return data;
}

const fields = [
  ["name", "Name"],
  ["description", "Description"],
  ["argument-hint", "Argument hint"],
  ["model", "Model"],
  ["context", "Context"],
  ["agent", "Agent"],
  ["allowed-tools", "Allowed tools"],
  ["hooks", "Hooks"],
  ["disable-model-invocation", "Disable automatic invocation"],
  ["user-invocable", "User invocable"],
] as const;

export function manifestSummary(source: string) {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines[0].trimEnd() !== "---") return [];
  const end = lines.findIndex(
    (line, index) => index > 0 && line.trimEnd() === "---",
  );
  if (end < 0) return [];
  const parsed = parseYamlFrontmatter(lines.slice(1, end).join("\n"));
  return fields.flatMap(([key, label]) => {
    const item = parsed[key];
    if (item === undefined) return [];
    const value = Array.isArray(item) ? item.join(", ") : item;
    return [{ label, value: value || "See source" }];
  });
}

export interface ProjectSkillDraft {
  destination: "agents" | "claude";
  name: string;
  description: string;
  instructions: string;
  preview: string;
}

const bytes = (text: string) => new TextEncoder().encode(text).length;

export function projectManifest(
  input: Omit<ProjectSkillDraft, "preview">,
): ProjectSkillDraft | string {
  const name = input.name.trim();
  const description = input.description.trim();
  const instructions = input.instructions.replace(/\r\n?/g, "\n").trim();
  // Orca's skill-bundle-install-contract, plus portable directory checks.
  if (
    !/^[a-z0-9][a-z0-9-]{0,63}$/.test(name) ||
    name.includes("--") ||
    name.endsWith("-") ||
    /^(?:prn|nul|aux|con|(?:lpt|com)[0-9])$/.test(name)
  ) {
    return "Choose a name up to 64 characters using lowercase letters and numbers separated by single hyphens. Avoid reserved file names.";
  }
  if (!description || bytes(description) > 1024 || /\p{Cc}/u.test(description))
    return "Enter a single-line description up to 1 KB.";
  if (!instructions || instructions.includes("\0"))
    return "Enter plain-text instructions.";
  const preview =
    "---\nname: " +
    name +
    "\ndescription: " +
    JSON.stringify(description) +
    "\ndisable-model-invocation: true\n---\n\n" +
    instructions +
    "\n";
  if (bytes(preview) > 256 * 1024)
    return "Shorten the instructions to keep the file under 256 KB.";
  return {
    destination: input.destination,
    name,
    description,
    instructions,
    preview,
  };
}
