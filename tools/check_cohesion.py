"""Checks for the M-0341 cohesion pass on the home page (written before the fix).

Run: python tools/check_cohesion.py   (exit 0 = all pass)
Rendering (cards actually drawn, no console errors, no sideways scroll) is checked in a browser, not here.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
data = (ROOT / "data.js").read_text(encoding="utf-8")
js = (ROOT / "main.js").read_text(encoding="utf-8")

results = []
def check(name, ok):
    results.append((name, bool(ok)))

# 1. Team blurbs match the Roster (Elon = sceptic/validation; Hermes runs scheduled check-ins)
check("Elon is not 'Admin: checklists'", "Admin: checklists" not in html)
check("Hermes is not 'working when I call on it'", "working when I call on it" not in html)
hermes = re.search(r"<strong>Hermes</strong>([^<]*)", html)
check("Hermes line mentions scheduled check-ins", hermes and "scheduled" in hermes.group(1))
elon = re.search(r"<strong>Elon</strong>([^<]*)", html)
check("Elon line names the sceptic role", elon and "sceptic" in elon.group(1).lower())

# 2. Every section eyebrow is numbered, 01..N in page order
eyebrows = re.findall(r'<section[^>]*>\s*(?:<div>\s*)?(?:<header[^>]*>\s*)?<p class="eyebrow">([^<]*)</p>', html)
nums = [m.group(1) for e in eyebrows if (m := re.match(r"(\d\d) · ", e))]
check(f"all {len(eyebrows)} section eyebrows numbered", len(eyebrows) >= 7 and len(nums) == len(eyebrows))
check("numbering is 01..N with no gaps", nums == [f"{i:02d}" for i in range(1, len(nums) + 1)])

# 3. Books say precisely what is live and what is a draft
books = re.search(r'<ul class="books-list">(.*?)</ul>', html, re.S).group(1)
check("no 'coming soon' in books", "coming soon" not in books.lower())
check("no 'second edition' claim", "second edition" not in books.lower())
line = next((l for l in books.split("<li>") if "The AI Receptionist" in l), "")
check("Receptionist / Follow-Up say published on Amazon, not drafts or in review",
      "The Follow-Up Engine" in line and "published on Amazon" in line and not re.search(r"draft|review", line, re.I))

# 4. Status honesty
check("hero no longer says 'almost everything on this page is live'", "Almost everything on this page is live" not in html)
check("cards without a live link are labelled", "Code only" in js)

# 5. Stats agree with data.js (repo count 30 checked against GitHub separately)
live = set(re.findall(r'live: "([^"]+)"', data))
stat = re.search(r"<dt>(\d+)</dt><dd>live", html)
check(f"live stat, if shown, equals unique live links in data.js ({len(live)})", not stat or int(stat.group(1)) == len(live))
cases = re.search(r'<ul class="cases-static">(.*?)</ul>', html, re.S).group(1).count("<li>")
shown = re.search(r"<dt>(\d+)</dt><dd>featured case studies", html)
check(f"featured stat equals the case links on the page ({cases})", bool(shown) and int(shown.group(1)) == cases)

# 6. One spine
check("hero eyebrow names the AI virtual workforce architect", "AI virtual workforce architect" in html)

for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
failed = sum(not ok for _, ok in results)
print(f"{len(results) - failed}/{len(results)} pass")
sys.exit(1 if failed else 0)
