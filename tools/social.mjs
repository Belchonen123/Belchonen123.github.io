// Builds the link-preview images in assets/og/ (1200x630, the size social sites expect).
// Run:  node tools/social.mjs
//   site.png     drawn from the HTML below with headless Chrome
//   <slug>.jpg   each case study's home screenshot, cropped from the top
//   games.jpg    the games page's lead screenshot
// Needs Chrome and ffmpeg on this PC. Re-run after changing a hero screenshot.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { cases } from "./cases.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "assets", "og");
mkdirSync(out, { recursive: true });

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const shotUrl = (id) => pathToFileURL(join(root, "assets", "shots", id + ".webp")).href;

// ---- the site card ----
const strip = ["actualizer", "build-a-book", "chapterai", "open-brain"];
const card = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@500&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{background:#f3efe6;color:#16140f;font-family:"Geist",system-ui,sans-serif;position:relative}
.top{position:absolute;left:64px;top:52px;right:64px;display:flex;justify-content:space-between;align-items:center}
.name{font:400 30px/1 "Instrument Serif",Georgia,serif}
.eyebrow{font:500 15px/1 "Geist Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:#6a655a;display:flex;align-items:center;gap:12px}
.dot{width:10px;height:10px;border-radius:50%;background:#d93a12;box-shadow:0 0 0 5px rgb(217 58 18 / .22)}
h1{position:absolute;left:58px;top:112px;font:400 176px/.86 "Instrument Serif",Georgia,serif;letter-spacing:-.035em}
h1 em{color:#d93a12}
.sub{position:absolute;left:64px;top:434px;font-size:25px;color:#6a655a}
.strip{position:absolute;left:64px;right:-140px;top:490px;display:flex;gap:18px}
.strip img{width:300px;height:188px;object-fit:cover;object-position:top;border-radius:12px;border:1px solid #d8d2c3;box-shadow:0 18px 40px -18px rgb(22 20 15 / .35)}
</style></head><body>
<div class="top"><span class="name">Ben Tzion Elchonen</span><span class="eyebrow"><i class="dot"></i>belchonen123.github.io</span></div>
<h1>Software,<br><em>shipped.</em></h1>
<p class="sub">AI agents, healthcare software, publishing tools and games. Live products you can open.</p>
<div class="strip">${strip.map((s) => `<img src="${shotUrl(s)}" alt="">`).join("")}</div>
</body></html>`;
const tmp = join(tmpdir(), "pf-og-card.html");
writeFileSync(tmp, card);
const sitePng = join(out, "site.png");
if (existsSync(sitePng)) rmSync(sitePng);
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  "--window-size=1200,630", "--virtual-time-budget=8000", `--screenshot=${sitePng}`, pathToFileURL(tmp).href], { stdio: "ignore" });
if (!existsSync(sitePng)) throw new Error("Chrome did not write site.png");
console.log("built assets/og/site.png");

// ---- per-page photos: scale to 1200 wide, keep the top 630 rows ----
const crop = (src, name) => {
  execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-i", src, "-vf", "scale=1200:-2,crop=1200:630:0:0", "-frames:v", "1", "-q:v", "4", join(out, name)]);
  console.log("built assets/og/" + name);
};
for (const c of cases) crop(join(root, "assets", "shots", c.shot + ".webp"), c.slug + ".jpg");
crop(join(root, "assets", "shots", "open-brain.webp"), "open-brain.jpg");
crop(join(root, "assets", "games", "g-windhaven-town.webp"), "games.jpg");
