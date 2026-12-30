// The rule that an agent is never shown without its logo, read from the source itself. A test in each
// repo runs it over every component (`tests/agent_logos.contract.test.ts` here).
//
// Wherever an agent's name is shown by itself (a label, a title, a value, the text of a row), its own
// logo must be there too: in that element's icon, or beside it in the same function. A name inside a
// sentence ("Ask Codex about this page") needs none.
import ts from "typescript";

export interface MissingLogo {
  line: number;
  /** What was shown, such as `label={engine.name}`. */
  shown: string;
  problem: "a stand-in icon" | "no logo";
}

/** The functions and tables an agent's name comes from. */
const nameCalls =
  /^(engineName|providerName|engineDisplayName|terminalAgentName|workspaceAgentName|agentName|engineLabel|providerLabel)$/;
const nameTables = /^(ENGINE_NAMES|PROVIDER_NAMES|AGENT_NAMES|engineNames|providerNames|agentNames)$/;
/** Things that are an agent: `engine.name`, `choice.name`, `agent.label`. */
const holders = /^(engine|provider|agent|cli)$|(Engine|Provider|Agent|Cli)$/;
const lists = /(engines|providers|agents|clis|agent_help)$/i;
const shownIn = new Set(["label", "title", "name", "value", "heading", "text"]);
const iconIn = new Set(["icon", "leading", "start", "image", "picture", "logo", "mark"]);
/** What draws an agent's own logo, or the face it has as a member or a Bot. */
const logos = /^(AgentLogo|AgentAvatar|engineIcon)$/;
/** They take an agent and draw its logo themselves, so naming it to them is enough. */
const drawsItsOwn = /^(AgentLogo|Mark|LogoInitial)$/;

const named = (node: ts.Node | undefined): string =>
  !node
    ? ""
    : ts.isIdentifier(node)
      ? node.text
      : ts.isPropertyAccessExpression(node)
        ? node.name.text
        : "";

const isFunction = (node: ts.Node): node is ts.FunctionLikeDeclaration =>
  ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node);

/** The variable or parameter an identifier refers to, from the nearest scope that declares it. */
function declarationOf(use: ts.Identifier): ts.VariableDeclaration | ts.BindingElement | ts.ParameterDeclaration | undefined {
  const within = (name: ts.BindingName): ts.BindingElement | true | undefined => {
    if (ts.isIdentifier(name)) return name.text === use.text ? true : undefined;
    for (const element of name.elements) {
      if (ts.isOmittedExpression(element)) continue;
      const hit = within(element.name);
      if (hit) return hit === true ? element : hit;
    }
    return undefined;
  };
  for (let scope: ts.Node | undefined = use.parent; scope; scope = scope.parent) {
    const statements = ts.isBlock(scope) || ts.isSourceFile(scope) ? scope.statements : [];
    for (const statement of statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const declaration of statement.declarationList.declarations) {
        const hit = within(declaration.name);
        if (hit) return hit === true ? declaration : hit;
      }
    }
    if (isFunction(scope))
      for (const parameter of scope.parameters) {
        const hit = within(parameter.name);
        if (hit) return hit === true ? parameter : hit;
      }
  }
  return undefined;
}

/** Whether this function is given each agent of a list, as in `engines.map(({ id, name }) => …)`. */
function overAgents(fn: ts.Node | undefined): boolean {
  const call = fn?.parent;
  if (!call || !ts.isCallExpression(call) || !ts.isPropertyAccessExpression(call.expression)) return false;
  let list: ts.Expression = call.expression.expression;
  while (ts.isCallExpression(list) && ts.isPropertyAccessExpression(list.expression))
    list = list.expression.expression;
  if (lists.test(named(list))) return true;
  // `const { choices } = useDefaultEngine()`
  if (!ts.isIdentifier(list)) return false;
  let owner: ts.Node | undefined = declarationOf(list);
  while (owner && !ts.isVariableDeclaration(owner)) owner = ts.isParameter(owner) ? undefined : owner.parent;
  const from = owner?.initializer;
  return Boolean(from && ts.isCallExpression(from) && /(Engine|Agent|Provider)s?$/.test(named(from.expression)));
}

/** `{name}` between words, as in `<Title>Edit {name}’s settings</Title>`. */
const amongWords = (node: ts.JsxExpression) =>
  (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent)) &&
  node.parent.children.some((child) => ts.isJsxText(child) && /[a-z]/i.test(child.text));

/** Whether a value is an agent's name by itself, and not a sentence with one in it. */
function namesAgent(node: ts.Node, agents: ReadonlySet<string>, seen = new Set<ts.Node>()): boolean {
  if (seen.has(node)) return false;
  seen.add(node);
  const of = (next: ts.Node | undefined) => Boolean(next && namesAgent(next, agents, seen));
  if (ts.isStringLiteralLike(node)) return agents.has(node.text);
  if (ts.isTemplateExpression(node)) {
    const words = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join("");
    return !/[a-z]/i.test(words) && node.templateSpans.some((span) => of(span.expression));
  }
  if (ts.isElementAccessExpression(node)) return nameTables.test(named(node.expression));
  if (ts.isCallExpression(node)) {
    if (nameCalls.test(named(node.expression))) return true;
    // `nameOf(agent.id)`, where `nameOf` names other things too.
    if (named(node.expression) === "nameOf")
      return node.arguments.some((given) => ts.isPropertyAccessExpression(given) && holders.test(named(given.expression)));
    // `[name, model].filter(Boolean).join(" · ")`
    return ts.isPropertyAccessExpression(node.expression) && of(node.expression.expression);
  }
  if (ts.isPropertyAccessExpression(node)) {
    if (!/^(name|label)$/.test(node.name.text)) return false;
    const holder = node.expression;
    if (holders.test(named(holder))) return true;
    if (!ts.isIdentifier(holder)) return false;
    const declared = declarationOf(holder);
    return Boolean(declared && ts.isParameter(declared) && overAgents(declared.parent));
  }
  if (ts.isIdentifier(node)) {
    const declared = declarationOf(node);
    if (!declared) return false;
    if (ts.isVariableDeclaration(declared)) return of(declared.initializer);
    if (!ts.isBindingElement(declared) || named(declared.propertyName ?? declared.name) !== "name") return false;
    let owner: ts.Node = declared;
    while (ts.isBindingElement(owner) || ts.isObjectBindingPattern(owner) || ts.isArrayBindingPattern(owner))
      owner = owner.parent;
    if (ts.isVariableDeclaration(owner)) return holders.test(named(owner.initializer));
    return ts.isParameter(owner) && overAgents(owner.parent);
  }
  if (ts.isConditionalExpression(node)) return of(node.whenTrue) || of(node.whenFalse);
  if (ts.isBinaryExpression(node))
    return node.operatorToken.kind !== ts.SyntaxKind.PlusToken && (of(node.left) || of(node.right));
  if (ts.isArrayLiteralExpression(node)) return node.elements.some(of);
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node))
    return of(node.expression);
  return false;
}

/**
 * Whether an agent's logo is drawn somewhere in here, directly or through a variable. An agent's own `agent.icon` is
 * one: the rule looks at it where the agent is listed.
 */
function hasLogo(node: ts.Node, seen = new Set<ts.Node>()): boolean {
  if (seen.has(node)) return false;
  seen.add(node);
  if (ts.isPropertyAccessExpression(node) && node.name.text === "icon" && holders.test(named(node.expression)))
    return true;
  if (ts.isIdentifier(node)) {
    if (logos.test(node.text)) return true;
    const declared = declarationOf(node);
    if (declared && ts.isVariableDeclaration(declared) && declared.initializer)
      return hasLogo(declared.initializer, seen);
    // The file's own `<AgentRowLogo />`, which draws one.
    const own = node.getSourceFile().statements.find(
      (item) => ts.isFunctionDeclaration(item) && item.name?.text === node.text,
    );
    if (own && !declared) return hasLogo(own, seen);
  }
  return ts.forEachChild(node, (child) => hasLogo(child, seen) || undefined) ?? false;
}

/** The mark asked for by hand, which leaves what shows without artwork to whoever writes it. */
const byHand = /<Mark\s[^>]*?\bof=(?:\{`engine:|\{?"engine:)|\bhasMark\([^)]*\)\s*\?[^:]*:\s*(?:\(\s*)?(?:<(?:Bot|Cpu|Sparkles|Terminal)\b|(?:Bot|Cpu|Sparkles)\b)/g;

/** Every agent mark in a file that isn't drawn by `AgentLogo`. */
export const agentMarksByHand = (source: string): number[] =>
  [...source.matchAll(byHand)].map((hit) => source.slice(0, hit.index).split("\n").length);

/** Every place in a file that shows an agent's name without its logo. */
export function agentsWithoutLogo(
  path: string,
  source: string,
  /** The agents' own names, for the ones written out in the code. */
  agents: ReadonlySet<string> = new Set(),
): MissingLogo[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const missing: MissingLogo[] = [];
  const check = (site: ts.Node, shown: ts.Node, icon: ts.Node | undefined) => {
    let around: ts.Node = site;
    while (around.parent && !isFunction(around)) around = around.parent;
    if (icon ? hasLogo(icon) : hasLogo(around)) return;
    missing.push({
      line: file.getLineAndCharacterOfPosition(shown.getStart()).line + 1,
      shown: shown.getText().replace(/\s+/g, " ").slice(0, 80),
      problem: icon ? "a stand-in icon" : "no logo",
    });
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningLikeElement(node) && !drawsItsOwn.test(named(node.tagName)) && !hasLogo(node.tagName)) {
      const props = node.attributes.properties.filter(ts.isJsxAttribute);
      const valueOf = (prop: ts.JsxAttribute) =>
        prop.initializer && ts.isJsxExpression(prop.initializer)
          ? prop.initializer.expression
          : prop.initializer;
      const icon = props.find((prop) => iconIn.has(prop.name.getText()));
      for (const prop of props) {
        const value = valueOf(prop);
        if (shownIn.has(prop.name.getText()) && value && namesAgent(value, agents))
          check(node, prop, icon);
      }
    }
    if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent))
      if (!amongWords(node) && namesAgent(node.expression, agents)) check(node, node, undefined);
    if (ts.isJsxText(node) && agents.has(node.text.trim())) check(node, node, undefined);
    // An item described as data: `{ icon: Bot, label: engine.name }`.
    if (ts.isObjectLiteralExpression(node)) {
      const props = node.properties.filter(
        (prop): prop is ts.PropertyAssignment | ts.ShorthandPropertyAssignment =>
          ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop),
      );
      const valueOf = (prop: ts.PropertyAssignment | ts.ShorthandPropertyAssignment) =>
        ts.isPropertyAssignment(prop) ? prop.initializer : prop.name;
      const icon = props.find((prop) => iconIn.has(prop.name.getText()));
      const label = props.find((prop) => prop.name.getText() === "label");
      if (label && namesAgent(valueOf(label), agents)) check(node, label, icon);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return missing;
}
