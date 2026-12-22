#!/usr/bin/env python3
"""What of misty-docs's editor isn't in @misty/ui/docs yet. Usage: port_coverage.py <misty-docs checkout>"""
import json, os, re, sys
from html.parser import HTMLParser

LEFT_OUT = re.compile(r"^(site_|analytics|brand|ai_|ocr_|plugin_|share_chrome|share_flow|embed_element|embed_define|embed_host_demo|marketing|playground|addin_proofing|fidelity|home-embed)")
DROPPED_MARKUP = {"aiHeaderBtn", "settingsTabAi", "settingsAiSection", "homeAiGroup", "reviewAddinsBtn", "selAiMenu",
                  "pluginPanelMenu", "pluginPanel", "addinsMenu", "pluginsDialog", "pluginGrantDialog", "selAiDivider", "selAiBtn"}
LEFT_OUT_EXPORTS = {"about_dialog": {"renderBrandIdentity"}, "collab_presence": {"agentView"}, "host_contract": {"AI_METHODS"},
                    "pdf_commands": {"recogniseRefusal"}, "pdf_import": {"OCR_END_MARK", "OCR_START_MARK"}}
FOCUS_CHECK = re.compile(r"activeElement|body: document\.body")
WHOLE_PAGE = re.compile(r"document\.(getElementById|querySelector|querySelectorAll|body\b|documentElement\b)")
LOOSE = re.compile(r"(:\s*any\b|<any>|\bas any\b|@ts-ignore|@ts-nocheck|@ts-expect-error)")
EXPORT = re.compile(r"^export\s+(?:async\s+)?(?:function\*?|const|let|class|var)\s+([A-Za-z_$][\w$]*)", re.M)
EXPORT_LIST = re.compile(r"^export\s*\{([^}]*)\}", re.M)

def exports(src):
    names = set(EXPORT.findall(src))
    for group in EXPORT_LIST.findall(src):
        for part in group.split(","):
            part = part.strip()
            if part: names.add(part.split(" as ")[-1].strip())
    return names

class DroppedIds(HTMLParser):
    VOID = {"area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr"}
    def __init__(self):
        super().__init__(); self.depth = 0; self.ids = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        inside = self.depth > 0 or a.get("id") in DROPPED_MARKUP or "brand" in (a.get("class") or "").split()
        if inside and a.get("id"): self.ids.add(a["id"])
        if inside and tag not in self.VOID: self.depth += 1
    def handle_endtag(self, tag):
        if self.depth > 0 and tag not in self.VOID: self.depth -= 1

def main():
    up = os.path.join(sys.argv[1], "webapp")
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    port = os.path.join(here, "src")
    problems = []
    for f in sorted(os.listdir(os.path.join(up, "src"))):
        if not f.endswith((".mjs", ".js")) or LEFT_OUT.match(f): continue
        base = os.path.splitext(f)[0]
        if base == "chrome_wiring": base = "main"
        target = os.path.join(port, base + ".ts")
        if not os.path.exists(target):
            problems.append(f"missing module: {f} -> src/{base}.ts"); continue
        if base == "main": continue
        missing = exports(open(os.path.join(up, "src", f), encoding="utf-8").read()) - exports(open(target, encoding="utf-8").read())
        missing -= LEFT_OUT_EXPORTS.get(base, set())
        if missing: problems.append(f"exports lost in src/{base}.ts: {', '.join(sorted(missing))}")
    for f in sorted(os.listdir(port)):
        if not f.endswith(".ts"): continue
        s = open(os.path.join(port, f), encoding="utf-8").read()
        for n, line in enumerate(s.split("\n"), 1):
            stripped = line.strip()
            if stripped.startswith(("//", "*", "/*")): continue
            if WHOLE_PAGE.search(line) and not FOCUS_CHECK.search(line): problems.append(f"whole-page lookup: src/{f}:{n}: {stripped[:100]}")
            if LOOSE.search(line): problems.append(f"loose typing: src/{f}:{n}: {stripped[:100]}")
        for spec in re.findall(r'(?:from\s+|import\(\s*)"(\.[^"]+)"', s):
            base = os.path.normpath(os.path.join(port, spec))
            if not any(os.path.exists(base + ext) for ext in ("", ".ts", ".tsx", ".d.ts", ".js")):
                problems.append(f"unresolved import in src/{f}: {spec}")
    html = open(os.path.join(up, "editor.html"), encoding="utf-8").read()
    body = re.sub(r"<!--.*?-->", "", html[html.find("<body"):], flags=re.S)
    ids = set(re.findall(r'\bid="([^"]+)"', body))
    dropped = DroppedIds(); dropped.feed(body)
    markup = ""
    for root, _, files in os.walk(os.path.join(here, "ui")):
        for f in files:
            if f.endswith(".tsx"): markup += open(os.path.join(root, f), encoding="utf-8").read()
    have = set(re.findall(r'\bid="([^"]+)"', markup))
    gone = sorted(ids - have - dropped.ids)
    if gone: problems.append(f"markup ids not in ui ({len(gone)}): {', '.join(gone[:40])}")
    print("\n".join(problems) if problems else "nothing left to port in stage 1")
    print(f"{len(problems)} problem(s)")

main()

def stage2():
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    port = os.path.join(here, "src")
    lookups = re.compile(r"\b(byId|query|queryAll|bodyEl|htmlEl)\s*(<[^>]*>)?\(")
    builds = re.compile(r"\bcreateElement(NS)?\(")
    module_let = re.compile(r"^let\s+\w+", re.M)
    left = []
    for f in sorted(os.listdir(port)):
        if not f.endswith(".ts"): continue
        s = open(os.path.join(port, f), encoding="utf-8").read()
        code = "\n".join(l for l in s.split("\n") if not l.strip().startswith(("//", "*", "/*")))
        a, b, c = len(lookups.findall(code)), len(builds.findall(code)), len(module_let.findall(code))
        if a or b or c: left.append((a, b, c, f))
    marks = 0
    for root, _, files in os.walk(os.path.join(here, "ui")):
        for f in files:
            if f.endswith(".tsx"): marks += len(re.findall(r"data-i18n", open(os.path.join(root, f), encoding="utf-8").read()))
    for a, b, c, f in sorted(left, reverse=True): print(f"  {f}: {a} lookups, {b} elements built, {c} module-level lets")
    print(f"stage 2: {len(left)} module(s) left; {sum(x[0] for x in left)} lookups, {sum(x[1] for x in left)} built elements, "
          f"{sum(x[2] for x in left)} module-level lets; {marks} data-i18n marks in ui/")

if len(sys.argv) > 2 and sys.argv[2] == "--stage2":
    stage2()

def integrity():
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    problems = []
    files = {}
    for root, _, names in os.walk(here):
        if "/node_modules" in root or "/pkg" in root: continue
        for f in names:
            if f.endswith((".ts", ".tsx")): files[os.path.join(root, f)] = open(os.path.join(root, f), encoding="utf-8").read()
    for path, s in files.items():
        for spec in re.findall(r'(?:from\s+|import\(\s*)"(\.[^"]+)"', s):
            base = os.path.normpath(os.path.join(os.path.dirname(path), spec))
            if not any(os.path.exists(base + ext) for ext in ("", ".ts", ".tsx", ".d.ts", ".js", ".css", ".json")):
                problems.append(f"unresolved import in {os.path.relpath(path, here)}: {spec}")
    ui = {p: s for p, s in files.items() if p.endswith(".tsx")}
    for path in ui:
        name = os.path.splitext(os.path.basename(path))[0]
        if name in ("EditorMarkup", "index"): continue
        users = [p for p, s in files.items() if p != path and re.search(r'from\s+"[^"]*/' + re.escape(name) + r'"', s)]
        if not users: problems.append(f"component never imported: {os.path.relpath(path, here)}")
    strings = files.get(os.path.join(here, "src", "en_strings.ts"), "")
    known = set(re.findall(r'^\s*"([^"]+)":', strings, re.M))
    try:
        known |= set(json.load(open(os.path.join(here, "locales", "en.json"), encoding="utf-8")).keys())
    except Exception:
        pass
    for path, s in ui.items():
        for key in re.findall(r'\bt\(\s*"([^"]+)"', s):
            if key not in known: problems.append(f"unknown string key in {os.path.relpath(path, here)}: {key}")
    for kind in ("defineSlice", "defineLocal", "defineModal", "definePopover"):
        seen = {}
        for path, s in files.items():
            for key in re.findall(kind + r'(?:<[^>]*>)?\(\s*"([^"]+)"', s):
                seen.setdefault(key, []).append(os.path.relpath(path, here))
        for key, where in seen.items():
            if len(where) > 1: problems.append(f"{kind} key {key!r} defined {len(where)} times: {', '.join(where)}")
    print("\n".join(problems) if problems else "integrity: no problems")
    print(f"{len(problems)} integrity problem(s)")

if len(sys.argv) > 2 and sys.argv[2] == "--integrity":
    integrity()
