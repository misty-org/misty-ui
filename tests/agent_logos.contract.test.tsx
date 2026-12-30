// @vitest-environment node
// No agent is ever shown without its own logo: every one has artwork on the computer and the phone,
// and no component names one beside a stand-in icon or nothing at all.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { agentMarksByHand, agentsWithoutLogo } from "../scripts/agent_logos";
import { AgentLogo } from "../src/icons/AgentLogo";
import { marks } from "../src/icons/Mark";

const root = fileURLToPath(new URL("..", import.meta.url));
const agentMarks = Object.values(marks).filter((mark) => mark.kinds.includes("engine"));
/** "Continue" and "Cursor" are also ordinary words in the app. */
const names = new Set(agentMarks.map((mark) => mark.name).filter((name) => !/^(Continue|Cursor)$/.test(name)));
const ids = agentMarks.flatMap((mark) =>
  (mark.aliases ?? []).filter((alias) => alias.startsWith("engine:")).map((alias) => alias.slice(7)),
);

const problemsIn = (source: string) => agentsWithoutLogo("sample.tsx", source, names).map((item) => item.problem);

/** In the Office a name is under its figure, whose laptop shows the logo, or on the card the figure opens. */
const besideItsDesk = /^(src\/patterns\/office\/Office|site\/examples\/patterns\/Office)\.tsx:/;

describe("agent logos", () => {
  it("draws artwork for every agent, never an initial", () => {
    expect(ids.length).toBeGreaterThan(40);
    for (const id of ids) {
      const drawn = renderToStaticMarkup(<AgentLogo agent={id} />);
      expect(drawn, id).toMatch(/data-mark="[a-z0-9-]+"/);
      expect(drawn, id).not.toContain("data-logo-initial");
    }
  });

  it("shows the initial of an agent with no artwork yet, not a blank", () => {
    expect(renderToStaticMarkup(<AgentLogo agent="brand-new" name="Zebra" />)).toContain('data-logo-initial="Z"');
  });

  it("has every agent's artwork on the phone too", () => {
    const art = readFileSync(`${root}native/src/mark_art.ts`, "utf8");
    const pictures = readFileSync(`${root}native/src/icons/Mark.tsx`, "utf8");
    const missing = ids.filter((id) => !art.includes(`"engine:${id}"`) && !pictures.includes(`"engine:${id}": `));
    expect(missing).toEqual([]);
    for (const [, file] of pictures.matchAll(/from "\.\.\/\.\.\/(assets\/[^"]+)"/g))
      expect(existsSync(`${root}native/${file}`), file).toBe(true);
  });

  it("names no agent without its logo, in any component", () => {
    const problems = ["src", "native/src", "site"].flatMap((folder) =>
      readdirSync(root + folder, { recursive: true, encoding: "utf8" })
        .filter((file) => /\.tsx?$/.test(file) && !/\.test\./.test(file) && !file.includes("node_modules"))
        .flatMap((file) => {
          const path = `${folder}/${file}`;
          const source = readFileSync(root + path, "utf8");
          return [
            ...agentsWithoutLogo(path, source, names).map((item) => `${path}:${item.line} ${item.problem}: ${item.shown}`),
            ...(file !== "icons/AgentLogo.tsx" && folder === "src" ? agentMarksByHand(source).map((line) => `${path}:${line} use AgentLogo`) : []),
          ];
        }),
    );
    expect(problems.filter((problem) => !besideItsDesk.test(problem))).toEqual([]);
  });
});

describe("the rule that finds an agent without its logo", () => {
  it.each([
    ["a robot on a menu's trigger", `const A = () => <MenuTrigger label={engine.name} icon={Bot} />`],
    ["a robot on a bar's item", `const items = [{ id: "agent", icon: Bot, label: engine.name }]`],
    ["a chip through a variable", `const A = () => { const icon = Cpu; return <Row icon={icon} label={ENGINE_NAMES[id]} /> }`],
    ["an agent's name written out", `const A = () => <Row icon={Bot} label="Codex" />`],
  ])("finds %s", (_, source) => expect(problemsIn(source)).toEqual(["a stand-in icon"]));

  it.each([
    ["a bare list", `const A = () => engines.map(({ id, name }) => <MenuRadioItem value={id} label={name} />)`],
    ["options", `const o = engines.map((id) => ({ value: id, label: engineDisplayName(id) }))`],
    ["a hook's list", `const A = () => { const { choices } = useDefaultEngine(); return choices.map((item) => <Row label={item.name} />) }`],
    ["a name in a variable", `const A = ({ id }) => { const name = engineName(id); return <Text>{name}</Text> }`],
    ["a name with its model", `const A = () => <Row label="Agent" value={[engineName(id), model].join(", ")} />`],
  ])("finds %s without one", (_, source) => expect(problemsIn(source)).toEqual(["no logo"]));

  it.each([
    ["its logo", `const A = () => engines.map(({ id, name }) => <MenuRadioItem icon={<AgentLogo agent={id} />} label={name} />)`],
    ["its logo in a variable", `const A = () => { const logo = <AgentLogo agent={engine.id} />; return <MenuTrigger icon={logo} label={engine.name} /> }`],
    ["its logo beside the name", `const A = () => <li><AgentLogo agent={id} /><Text>{engineName(id)}</Text></li>`],
    ["a sentence", "const A = () => <Box placeholder={`Ask ${engine.name} about this page`}><b>Edit {engineName(id)}’s settings</b></Box>"],
  ])("accepts %s", (_, source) => expect(problemsIn(source)).toEqual([]));

  it("finds a mark drawn by hand", () => {
    expect(agentMarksByHand("<Mark of={`engine:${id}`} />")).toEqual([1]);
    expect(agentMarksByHand("hasMark(key) ? <Mark of={key} /> : <Bot />")).toEqual([1]);
    expect(agentMarksByHand('<Mark of="github" />')).toEqual([]);
  });
});
