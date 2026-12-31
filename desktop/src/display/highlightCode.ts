/**
 * A small syntax highlighter for the code a design doc shows: TypeScript/TSX, CSS, shell and JSON.
 * It splits code into tokens by kind; `CodeBlock` colors each kind with the theme's tones, so
 * no color here is new.
 */

export type CodeLanguage =
  | "tsx"
  | "ts"
  | "js"
  | "jsx"
  | "css"
  | "bash"
  | "json"
  | "go"
  | "rust"
  | "python"
  | "sql"
  | "html"
  | "yaml"
  | "diff";

export type CodeTokenKind =
  | "plain"
  | "comment"
  | "string"
  | "number"
  | "keyword"
  | "function"
  | "type"
  | "property"
  | "tag"
  | "punctuation";

export interface CodeToken {
  kind: CodeTokenKind;
  text: string;
}

const scriptKeywords = new Set(
  "import export from default const let var function return if else for while switch case break continue new typeof instanceof as type interface extends implements class async await try catch finally throw in of void null undefined true false this satisfies".split(
    " ",
  ),
);
const shellKeywords = new Set("npm npx git cd ls echo export claude node pnpm yarn if then fi for do done".split(" "));
const goKeywords = new Set(
  "break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false iota".split(
    " ",
  ),
);
const rustKeywords = new Set(
  "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while".split(
    " ",
  ),
);
const pythonKeywords = new Set(
  "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield".split(
    " ",
  ),
);
const sqlKeywords = new Set(
  "select from where join left right inner outer on and or not in is null as order by group having limit offset insert into values update set delete create alter drop table index view trigger function returns begin end commit rollback transaction distinct union all case when then else asc desc exists primary key foreign references unique check default constraint".split(
    " ",
  ),
);
const cssAtRules = /^@[\w-]+/;

type Rule = [RegExp, CodeTokenKind | ((match: string) => CodeTokenKind)];

const scriptRules: Rule[] = [
  [/^\/\/[^\n]*|^\/\*[\s\S]*?\*\//, "comment"],
  [/^`(?:\\[\s\S]|[^`\\])*`|^"(?:\\.|[^"\\\n])*"|^'(?:\\.|[^'\\\n])*'/, "string"],
  [/^<\/?[A-Z][\w.]*|^<\/?[a-z][\w-]*/, "tag"],
  [/^\d[\d_.]*/, "number"],
  [
    /^[A-Za-z_$][\w$-]*/,
    (word) => (scriptKeywords.has(word) ? "keyword" : /^[A-Z]/.test(word) ? "type" : "plain"),
  ],
  [/^[{}()[\];,.:<>=+\-*/!?&|%]+/, "punctuation"],
];

const goRules: Rule[] = [
  [/^\/\/[^\n]*|^\/\*[\s\S]*?\*\//, "comment"],
  [/^`[^`]*`|^"(?:\\.|[^"\\\n])*"|^'(?:\\.|[^'\\\n])*'/, "string"],
  [/^\d[\d_.xXa-fA-F]*/, "number"],
  [
    /^[A-Za-z_][\w]*/,
    (word) => (goKeywords.has(word) ? "keyword" : /^[A-Z]/.test(word) ? "type" : "plain"),
  ],
  [/^[{}()[\];,.:<>=+\-*/!?&|%]+/, "punctuation"],
];

const rustRules: Rule[] = [
  [/^\/\/[^\n]*|^\/\*[\s\S]*?\*\//, "comment"],
  [/^"(?:\\.|[^"\\])*"/, "string"],
  [/^\d[\d_.xXa-fA-F]*/, "number"],
  [/^'[A-Za-z_][\w]*/, "property"],
  [
    /^[A-Za-z_][\w]*!?/,
    (word) =>
      word.endsWith("!")
        ? "function"
        : rustKeywords.has(word)
          ? "keyword"
          : /^[A-Z]/.test(word)
            ? "type"
            : "plain",
  ],
  [/^[{}()[\];,.:<>=+\-*/!?&|%#]+/, "punctuation"],
];

const pythonRules: Rule[] = [
  [/^#[^\n]*/, "comment"],
  [/^"""[\s\S]*?"""|^'''[\s\S]*?'''|^"(?:\\.|[^"\\\n])*"|^'(?:\\.|[^'\\\n])*'/, "string"],
  [/^@[\w.]+/, "property"],
  [/^\d[\d_.]*/, "number"],
  [
    /^[A-Za-z_][\w]*/,
    (word) => (pythonKeywords.has(word) ? "keyword" : /^[A-Z]/.test(word) ? "type" : "plain"),
  ],
  [/^[{}()[\];,.:<>=+\-*/!?&|%]+/, "punctuation"],
];

const sqlRules: Rule[] = [
  [/^--[^\n]*|^\/\*[\s\S]*?\*\//, "comment"],
  [/^'(?:''|[^'])*'/, "string"],
  [/^\d[\d.]*/, "number"],
  [/^[A-Za-z_][\w$]*/, (word) => (sqlKeywords.has(word.toLowerCase()) ? "keyword" : "plain")],
  [/^[{}()[\];,.:<>=+\-*/!?&|%]+/, "punctuation"],
];

const htmlRules: Rule[] = [
  [/^<!--[\s\S]*?-->/, "comment"],
  [/^<\/?[A-Za-z][\w:-]*/, "tag"],
  [/^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, "string"],
  [/^[a-zA-Z_:][\w:.-]*(?=\s*=)/, "property"],
  [/^\/?>|^[=]/, "punctuation"],
];

const yamlRules: Rule[] = [
  [/^#[^\n]*/, "comment"],
  [/^"(?:\\.|[^"\\\n])*"|^'(?:''|[^'\n])*'/, "string"],
  [/^[A-Za-z_][\w.-]*(?=\s*:)/, "property"],
  [/^(?:true|false|null|~)\b/, "keyword"],
  [/^-?\d[\d.eE+-]*/, "number"],
  [/^[:-]+/, "punctuation"],
];

const diffRules: Rule[] = [
  [/^\+[^\n]*/, "string"],
  [/^-[^\n]*/, "tag"],
  [/^@@[^\n]*/, "keyword"],
  [/^[^\n]+/, "plain"],
];

const cssRules: Rule[] = [
  [/^\/\*[\s\S]*?\*\//, "comment"],
  [/^"(?:\\.|[^"\\\n])*"|^'(?:\\.|[^'\\\n])*'/, "string"],
  [cssAtRules, "keyword"],
  [/^--[\w-]+|^[a-z-]+(?=\s*:)/, "property"],
  [/^#[\da-fA-F]{3,8}\b|^\d[\d.]*(?:px|rem|em|%|ms|s)?/, "number"],
  [/^[a-z-]+(?=\()/, "function"],
  [/^[{}()[\];,.:>+*]+/, "punctuation"],
];

const shellRules: Rule[] = [
  [/^#[^\n]*/, "comment"],
  [/^"(?:\\.|[^"\\])*"|^'[^']*'/, "string"],
  [/^--?[A-Za-z][\w-]*/, "property"],
  [/^\d+/, "number"],
  [/^[A-Za-z_][\w./@-]*/, (word) => (shellKeywords.has(word) ? "keyword" : "plain")],
  [/^[|&;<>=$()]+/, "punctuation"],
];

const jsonRules: Rule[] = [
  [/^"(?:\\.|[^"\\\n])*"(?=\s*:)/, "property"],
  [/^"(?:\\.|[^"\\\n])*"/, "string"],
  [/^-?\d[\d.eE+-]*/, "number"],
  [/^(?:true|false|null)\b/, "keyword"],
  [/^[{}[\],:]+/, "punctuation"],
];

const rulesFor: Record<CodeLanguage, Rule[]> = {
  tsx: scriptRules,
  ts: scriptRules,
  js: scriptRules,
  jsx: scriptRules,
  css: cssRules,
  bash: shellRules,
  json: jsonRules,
  go: goRules,
  rust: rustRules,
  python: pythonRules,
  sql: sqlRules,
  html: htmlRules,
  yaml: yamlRules,
  diff: diffRules,
};

const languageAliases: Record<string, CodeLanguage> = {
  ts: "ts",
  typescript: "ts",
  tsx: "tsx",
  js: "js",
  javascript: "js",
  mjs: "js",
  cjs: "js",
  jsx: "jsx",
  css: "css",
  scss: "css",
  sh: "bash",
  shell: "bash",
  bash: "bash",
  zsh: "bash",
  json: "json",
  jsonc: "json",
  go: "go",
  golang: "go",
  rs: "rust",
  rust: "rust",
  py: "python",
  python: "python",
  sql: "sql",
  postgres: "sql",
  postgresql: "sql",
  html: "html",
  xml: "html",
  svg: "html",
  yml: "yaml",
  yaml: "yaml",
  diff: "diff",
  patch: "diff",
};

/** Maps a fenced block's info string (`typescript`, `rs`, `sh`, …) to a supported highlighter language. */
export function normalizeCodeLanguage(raw?: string): CodeLanguage | undefined {
  if (!raw) return undefined;
  const key = raw.trim().toLowerCase().split(/\s+/)[0];
  return key ? languageAliases[key] : undefined;
}

/** Splits `code` into tokens. Joined back together, the token texts are exactly `code`. */
export function highlightCode(code: string, language: CodeLanguage): CodeToken[] {
  const rules = rulesFor[language];
  const tokens: CodeToken[] = [];
  const push = (kind: CodeTokenKind, text: string) => {
    const last = tokens[tokens.length - 1];
    if (kind === "plain" && last?.kind === "plain" && /^\s*$/.test(text + last.text)) last.text += text;
    else tokens.push({ kind, text });
  };
  let rest = code;
  while (rest.length > 0) {
    let matched = false;
    for (const [pattern, kind] of rules) {
      const match = pattern.exec(rest);
      if (match && match[0].length > 0) {
        push(typeof kind === "function" ? kind(match[0]) : kind, match[0]);
        rest = rest.slice(match[0].length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      push("plain", rest[0]);
      rest = rest.slice(1);
    }
  }
  if (language === "tsx" || language === "ts" || language === "js" || language === "jsx" || language === "go" || language === "rust" || language === "python") {
    tokens.forEach((token, index) => {
      if (token.kind !== "plain" || !/^[A-Za-z_$]/.test(token.text)) return;
      const next = tokens[index + 1]?.text ?? "";
      if (next.startsWith("(")) token.kind = "function";
      else if (next.startsWith(":") || next.startsWith("=")) token.kind = "property";
    });
  }
  return tokens;
}
