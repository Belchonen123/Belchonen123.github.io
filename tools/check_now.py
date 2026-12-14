"""Backlog item 12 check: the home page "Now" strip lists only work that was released,
and every entry is backed by a row in the nightly log (written before the build).

Run: python tools/check_now.py   (exit 0 = all pass)
The log is read from ../nightly/LOG.md, or from the path in the NIGHTLY_LOG variable.
Rendering (widths, themes, console errors, sideways scroll) is checked in a browser, not here.
"""
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://belchonen123.github.io/"
LOG = Path(os.environ.get("NIGHTLY_LOG") or ROOT.parent / "nightly" / "LOG.md")
results = []
def check(name, ok):
    results.append((name, bool(ok)))
def text_of(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()

html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")
block = re.search(r"<!-- now:start[^>]*-->(.*?)<!-- now:end -->", html, re.S)
check("index.html has the generated Now block", block)
body = block.group(1) if block else ""
check("block is an aside, not a numbered section", '<aside class="now"' in body and "<section" not in body)
check("strip sits between the screenshot reel and the team section",
      block and html.find('class="reel-wrap"') < block.start() < html.find('id="team"'))
check("strip says it lists released work only", "only work that is live" in text_of(body).lower())
check("styles exist for the strip", ".now-list" in css)

rows = []
if LOG.exists():
    for line in LOG.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 4 and re.fullmatch(r"\d{4}-\d\d-\d\d", cells[0]):
            rows.append({"date": cells[0], "project": cells[1], "result": " | ".join(cells[2:-1]), "pr": cells[-1]})
check(f"nightly log found with dated rows ({len(rows)})", rows)

items = re.findall(r"<li>(.*?)</li>", body, re.S)
check(f"three to six entries ({len(items)})", 3 <= len(items) <= 6)
dates = []
RELEASED = re.compile(r"\bmerged\b|\breleased\b|confirmed live|checked live|\blive\b", re.I)
HELD = re.compile(r"not pushed|local only|not merged|PR open", re.I)
def head(result):  # only the part of a row before its "Not done" list says what state the work is in
    return re.split(r"Not done|Not checked", result)[0]
BANNED = re.compile(r"interline|axg|ags\b|@|\bcrm\b|secret|password|api key|anyone can|\(\d{3}\)|\d{3}-\d{4}", re.I)
for i, li in enumerate(items, 1):
    d = re.search(r'<time datetime="(\d{4}-\d\d-\d\d)">', li)
    proj = re.search(r"<b>([^<]+)</b>", li)
    said = re.search(r"<span>(.*?)</span>", li, re.S)
    href = re.search(r'<a class="link quiet" href="([^"]+)"', li)
    ok_shape = d and proj and said and href
    check(f"entry {i}: has date, project, sentence and link", ok_shape)
    if not ok_shape:
        continue
    date, project, sentence, link = d.group(1), proj.group(1), text_of(said.group(1)), href.group(1)
    dates.append(date)
    full = link if link.startswith("http") else SITE + link
    same = [r for r in rows if r["date"] == date and r["project"] == project]
    backing = [r for r in same if full in r["pr"] and RELEASED.search(head(r["result"])) and not HELD.search(head(r["result"]))]
    check(f"entry {i} ({date} {project}): a released log row carries its link", backing)
    logged = " ".join(r["result"] for r in same)
    nums = re.findall(r"\d+", sentence)
    check(f"entry {i}: every number in the sentence is in that day's log rows {nums}",
          all(re.search(rf"(?<!\d){n}(?!\d)", logged) for n in nums))
    check(f"entry {i}: sentence is short and plain ({len(sentence)} chars)", 30 <= len(sentence) <= 170)
    check(f"entry {i}: no private or sensitive wording", not BANNED.search(sentence))
    if not link.startswith("http"):
        check(f"entry {i}: link target exists ({link})", (ROOT / link.split("#")[0]).exists())
    else:
        check(f"entry {i}: outside link opens in a new tab safely", re.search(r'target="_blank" rel="noopener"', li))
check("entries are newest first", dates == sorted(dates, reverse=True))

# Nothing held back for review may appear: no entry is newer than the newest released row
check("no entry describes a build the log marks local only",
      not any(re.search(r"local only|not pushed", " ".join(head(r["result"]) for r in rows if r["date"] == dt and full_ in r["pr"]), re.I)
              for dt, full_ in [(re.search(r'datetime="([^"]+)"', li).group(1),
                                 (lambda h: h if h.startswith("http") else SITE + h)(re.search(r'href="([^"]+)"', li).group(1)))
                                for li in items if 'datetime="' in li and 'href="' in li]))

for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
failed = sum(not ok for _, ok in results)
print(f"{len(results) - failed}/{len(results)} pass")
sys.exit(1 if failed else 0)
