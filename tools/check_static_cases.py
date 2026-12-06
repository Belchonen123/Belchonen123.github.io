"""T-037 check (written before the fix): Selected Work has plain links without JavaScript.

Codex's QA (M-0351) found zero Selected Work links with JS off, because main.js draws the cards.
Run: python tools/check_static_cases.py   (exit 0 = all pass)
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
html = (ROOT / "index.html").read_text(encoding="utf-8")

# Featured slugs and names straight from data.js, so the fallback cannot drift from the cards.
out = subprocess.run(
    ["node", "-e",
     "global.window={};eval(require('fs').readFileSync(process.argv[1],'utf8'));"
     "console.log(JSON.stringify(window.PORTFOLIO.featured.map(p=>[p.slug,p.name])))",
     str(ROOT / "data.js")],
    capture_output=True, text=True, check=True)
featured = __import__("json").loads(out.stdout)

results = []
def check(name, ok):
    results.append((name, bool(ok)))

section = re.search(r'<section id="work".*?</section>', html, re.S)
check("Selected Work section found", section)
sec = section.group(0) if section else ""
fallback = re.search(r"<noscript>(.*?)</noscript>", sec, re.S)
check("Selected Work has a <noscript> fallback", fallback)
fb = fallback.group(1) if fallback else ""
links = re.findall(r'<a[^>]*href="work/([a-z0-9-]+)\.html"[^>]*>([^<]+)</a>', fb)
check(f"fallback has exactly {len(featured)} case links", len(links) == len(featured))
check("fallback links follow data.js featured order", [s for s, _ in links] == [s for s, _ in featured])
check("fallback link text matches each product name", [n for _, n in links] == [n for _, n in featured])
check("every linked case page exists", all((ROOT / "work" / f"{s}.html").exists() for s, _ in links))
check("JS still draws the cards into #cases", 'id="cases"' in sec)

for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
passed = sum(ok for _, ok in results)
print(f"{passed}/{len(results)}")
sys.exit(0 if passed == len(results) else 1)
