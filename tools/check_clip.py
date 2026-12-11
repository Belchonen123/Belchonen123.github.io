"""Backlog item 4 check: each demo clip is small, silent, 10-20 s, and wired into its case study.
Vault's caption must also say the numbers are simulated. Build a Book's must say that it is the
public home page and that no book is generated in the recording.

Run: python tools/check_clip.py   (exit 0 = all pass). Needs ffprobe on PATH.
Playback itself is checked in a browser; this covers the files and the markup.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLIPS = ROOT / "assets" / "clips"
LIMIT = 3 * 1024 * 1024
CLIP_SLUGS = ["open-brain", "vault", "build-a-book"]
results = []
slug = ""
def check(name, ok):
    results.append((f"{slug}: {name}", bool(ok)))

def probe(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(p)],
                         capture_output=True, text=True)
    return json.loads(out.stdout or "{}")

for slug in CLIP_SLUGS:
    for ext in ("webm", "mp4"):
        f = CLIPS / f"{slug}.{ext}"
        check(f"{f.name} exists", f.exists())
        if not f.exists():
            continue
        check(f"{f.name} is under 3 MB ({f.stat().st_size} bytes)", f.stat().st_size < LIMIT)
        info = probe(f)
        dur = float(info.get("format", {}).get("duration", 0))
        kinds = [s.get("codec_type") for s in info.get("streams", [])]
        check(f"{f.name} runs 10 to 20 seconds ({dur:.1f})", 10 <= dur <= 20)
        check(f"{f.name} is silent (no audio track)", kinds == ["video"])
        rng = [s.get("color_range") for s in info.get("streams", [])]
        check(f"{f.name} is limited-range video (Chrome would not decode the full-range WebM)", rng == ["tv"])
    check("poster image exists", (CLIPS / f"{slug}-poster.webp").exists())

    html = (ROOT / "work" / f"{slug}.html").read_text(encoding="utf-8")
    video = re.search(r"<video\b[^>]*>.*?</video>", html, re.S)
    check("case study has a <video>", video)
    v = video.group(0) if video else ""
    tag = v.split(">", 1)[0]
    check("video has controls, muted and playsinline", all(a in tag for a in ("controls", "muted", "playsinline")))
    check("video does not autoplay", "autoplay" not in tag)
    check("video does not download until asked (preload=none)", 'preload="none"' in tag)
    check("video has the poster", f'poster="../assets/clips/{slug}-poster.webp"' in tag)
    check("video has width and height (no layout shift)", 'width="960"' in tag and 'height="600"' in tag)
    check("video is labelled", "aria-label=" in tag)
    srcs = re.findall(r'<source src="([^"]+)" type="([^"]+)"', v)
    check("WebM source first, MP4 second", srcs == [(f"../assets/clips/{slug}.webm", "video/webm"), (f"../assets/clips/{slug}.mp4", "video/mp4")])
    check("fallback link for browsers without video", f'<a href="../assets/clips/{slug}.mp4"' in v)
    fig = re.search(r'<figure class="clip">.*?<figcaption>([^<]*)</figcaption>', html, re.S)
    cap = fig.group(1) if fig else ""
    check("caption says when and where it was recorded", re.search(r"Recorded[^<]*live site", cap))
    if slug == "vault":
        check("caption says the numbers are simulated", "simulated" in cap.lower())
        recipe = (ROOT / "tools" / "clip.mjs").read_text(encoding="utf-8")
        check("recorder refuses order, alert and watchlist buttons", "FORBIDDEN" in recipe and "buy" in recipe.lower())
    if slug == "build-a-book":
        check("caption says it is the public home page", "public home page" in cap)
        check("caption says no book is generated in the recording", "No book is generated" in cap)
        check("caption says generating needs an account", "account" in cap)
        check("caption says the price on the page is not charged", "not charged" in cap)
        recipe = (ROOT / "tools" / "clip.mjs").read_text(encoding="utf-8")
        body = recipe.split('"build-a-book": {', 1)[-1].split("\n  },", 1)[0] if '"build-a-book": {' in recipe else "b.click"
        check("recipe only scrolls (presses nothing)", "b.click" not in body and ".click()" not in body)
        check("poster is the opening frame, not the pricing section", 'poster: "first"' in body)

for name, ok in results:
    print(("PASS " if ok else "FAIL ") + name)
passed = sum(ok for _, ok in results)
print(f"{passed}/{len(results)}")
sys.exit(0 if passed == len(results) else 1)
