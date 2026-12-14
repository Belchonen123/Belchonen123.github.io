"""Backlog item 11 check: the Writing page exists, is wired into the site, and every
number in it still matches its source on this computer.

Run: python tools/check_writing.py   (exit 0 = all pass)
Rendering (widths, themes, console errors, sideways scroll) is checked in a browser, not here.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
results = []
def check(name, ok):
    results.append((name, bool(ok)))
def read(p):
    p = ROOT / p
    return p.read_text(encoding="utf-8") if p.exists() else ""
def text_of(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))

page = read("writing.html")
check("writing.html exists", page)
notes = re.findall(r'<section id="([a-z0-9-]+)" class="cs-block note[^"]*">(.*?)</section>', page, re.S)
check(f"three to five notes ({len(notes)})", 3 <= len(notes) <= 5)
for nid, body in notes:
    words = len(text_of(body).split())
    check(f"{nid}: 150 to 420 words ({words})", 150 <= words <= 420)
    check(f"{nid}: has a title", re.search(r"<h2>.+?</h2>", body, re.S))
    check(f"{nid}: names its source", 'class="note-src"' in body)
    check(f"{nid}: says what was not checked or not finished", 'class="honest"' in body)
check("index of notes links to every note", all(f'href="#{nid}"' in page for nid, _ in notes))
check("page says these are notes, not published articles or talks", "not published articles" in page)
check("canonical and preview tags", 'rel="canonical" href="https://belchonen123.github.io/writing.html"' in page and 'property="og:image"' in page)

# Internal links resolve
for href in set(re.findall(r'href="([^"#:]+\.html)(?:#[^"]*)?"', page)):
    check(f"link target exists: {href}", (ROOT / href).exists())

# Privacy and truth guards
low = text_of(page).lower()
for banned in ("interline", "axg", " ags ", "@gmail", "testimonial", "keynote", "as seen in"):
    check(f"does not contain '{banned.strip()}'", banned not in low)
check("no phone number", not re.search(r"\(?\d{3}\)?[ -.]\d{3}[ -.]\d{4}", low))

# Wired into the site
for f in ["index.html", "speaking.html", "games.html", "404.html"] + sorted(str(p.relative_to(ROOT)).replace("\\", "/") for p in (ROOT / "work").glob("*.html")):
    check(f"{f} links to the Writing page", re.search(r'href="(?:\.\./|/)?writing\.html"', read(f)))
check("sitemap lists the page", "https://belchonen123.github.io/writing.html" in read("sitemap.xml"))

# Numbers match their sources
t = text_of(page)
clip = read("tools/clip.mjs")
check("video note: recorder really uses out_range=tv", "out_range=tv" in clip and "out_range=tv" in t)
check("video note: checker really tests color range", "color_range" in read("tools/check_clip.py"))
cases = read("tools/cases.mjs")
check("escrow note: 56 contract tests matches the case study", "56 Foundry tests" in cases and re.search(r"\b56\b", t))
check("escrow note: says not deployed and not audited", "not been deployed" in t and "audited" in t)
check("fact-check note: 97 matches the case study", '"97"' in cases and re.search(r"\b97\b", t))
data = read("data.js")
live = len(set(re.findall(r'live: "([^"]+)"', data)))
m = re.search(r"(\d+) live (?:products|apps)", t)
check(f"fact-check note: live count equals data.js ({live})", m and int(m.group(1)) == live)
report = ROOT.parent / "nightly" / "reports" / "2026-12-05-vault.md"
if report.exists():
    rep = report.read_text(encoding="utf-8")
    check("deploy note: 212 days matches the build report", "212 days" in rep and "212 days" in t)
    check("deploy note: staged-build command matches the report", "--skip-domain" in rep and "--skip-domain" in t)

for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
passed = sum(ok for _, ok in results)
print(f"{passed}/{len(results)}")
sys.exit(0 if passed == len(results) else 1)
