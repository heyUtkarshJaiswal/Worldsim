"""Package the browser demo and its data into one local HTML document."""
from pathlib import Path
from base64 import b64encode
import json
import re
import sys

root = Path(__file__).parent / "docs"


def read(name):
    return (root / name).read_text(encoding="utf-8")


def inline(name):
    source = re.sub(r'^import \{[^}]*\} from "\./\w+.js";', '', read(name), flags=re.M)
    source = re.sub(r'^export \{.*?\};', '', source, flags=re.M)
    return re.sub(r'^export ', '', source, flags=re.M)


html = read("index.html").replace("logo.svg", "data:image/svg+xml;base64," +
                                   b64encode((root / "logo.svg").read_bytes()).decode())
html = html.replace('<link rel="stylesheet" href="style.css" />',
                    '<style>' + read("style.css") + '</style>')
assets = {f"{name}.json": json.loads(read(f"{name}.json"))
          for name in ("model", "results", "study")}
data = json.dumps(assets, separators=(',', ':')).replace("<", r"\u003c")
app, count = re.subn(r'await \(\s*await fetch\("([a-z]+\.json)"\)\s*\)\.json\(\)',
                     r'assets["\1"]', inline("app.js"))
assert count == len(assets) and "fetch(" not in app
app = app.replace("URL.revokeObjectURL(a.href);",
                  "setTimeout(() => URL.revokeObjectURL(a.href), 30000);")
script = f"""
(() => {{
"use strict";
const assets = {data};
{inline("engine.js")}
{inline("render.js")}
(() => {{
{app}
}})();
for (const link of document.querySelectorAll("a[download]")) {{
  const name = link.getAttribute("href");
  link.download = name;
  link.href = URL.createObjectURL(new Blob([JSON.stringify(assets[name])],
    {{type: "application/json"}}));
}}
}})();
"""
assert "</script" not in script.lower()
html = html.replace('<script type="module" src="app.js"></script>',
                    '<script>' + script + '</script>')
assert 'src="app.js"' not in html and script in html
Path(sys.argv[1] if len(sys.argv)>1 else "WorldSim.html").write_text(html, encoding="utf-8")
