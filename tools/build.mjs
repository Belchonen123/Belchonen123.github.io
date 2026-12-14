// Builds work/<slug>.html from tools/cases.mjs.  Run:  node tools/build.mjs
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cases } from "./cases.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SITE = "https://belchonen123.github.io/";

// ---- architecture diagram (grid layout: c = column, r = row) ----
function diagram(d, name) {
  const CW = 212, RH = 108, BW = 170, BH = 62, PAD = 22;
  const cols = Math.max(...d.nodes.map((n) => n.c)) + 1;
  const rows = Math.max(...d.nodes.map((n) => n.r)) + 1;
  const W = PAD * 2 + (cols - 1) * CW + BW, H = PAD * 2 + (rows - 1) * RH + BH;
  const pos = Object.fromEntries(d.nodes.map((n) => [n.id, { x: PAD + n.c * CW, y: PAD + n.r * RH, ...n }]));
  const edges = d.edges.map(([a, b, lbl]) => {
    let label = lbl;
    const A = pos[a], B = pos[b];
    if (!A || !B) throw new Error(`${name}: bad edge ${a} -> ${b}`);
    let path, lx, ly;
    const ay = A.y + BH / 2, by = B.y + BH / 2, acx = A.x + BW / 2, bcx = B.x + BW / 2;
    if (A.r === B.r) {
      const fwd = B.c > A.c, x1 = fwd ? A.x + BW : A.x, x2 = fwd ? B.x - 5 : B.x + BW + 5;
      path = `M${x1} ${ay}H${x2}`; lx = (x1 + x2) / 2; ly = ay;
      if (Math.abs(B.c - A.c) === 1) label = null; // no room between neighbours
    } else if (A.c === B.c) {
      const down = B.r > A.r, y1 = down ? A.y + BH : A.y, y2 = down ? B.y - 5 : B.y + BH + 5;
      path = `M${acx} ${y1}V${y2}`; lx = acx; ly = (y1 + y2) / 2;
    } else {
      const down = B.r > A.r, y1 = down ? A.y + BH : A.y, fwd = B.c > A.c;
      const x2 = fwd ? B.x - 5 : B.x + BW + 5;
      path = `M${acx} ${y1}V${by}H${x2}`; lx = acx; ly = (y1 + by) / 2 + (down ? 4 : -4);
    }
    const lw = label ? label.length * 6.5 + 12 : 0;
    return `<path class="edge" d="${path}" marker-end="url(#arr)"/>` +
      (label ? `<rect class="edge-bg" x="${lx - lw / 2}" y="${ly - 9}" width="${lw}" height="18" rx="4"/><text class="edge-l" x="${lx}" y="${ly + 3.5}" text-anchor="middle">${esc(label)}</text>` : "");
  }).join("");
  const nodes = d.nodes.map((n) => {
    const p = pos[n.id];
    return `<g class="node${n.key ? " key" : ""}"><rect x="${p.x}" y="${p.y}" width="${BW}" height="${BH}" rx="10"/>` +
      `<text class="t" x="${p.x + BW / 2}" y="${p.y + (n.s ? 27 : 36)}" text-anchor="middle">${esc(n.t)}</text>` +
      (n.s ? `<text class="s" x="${p.x + BW / 2}" y="${p.y + 45}" text-anchor="middle">${esc(n.s)}</text>` : "") + `</g>`;
  }).join("");
  return `<div class="diagram"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Architecture diagram of ${esc(name)}. The numbered steps below describe the same flow.">` +
    `<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>` +
    edges + nodes + `</svg></div><p class="diagram-note">Swipe the diagram sideways to see all of it.</p>`;
}

const browser = (src, host, caption, eager) =>
  `<button type="button" class="browser" data-zoom="${src}" data-caption="${esc(caption)}" aria-label="Enlarge screenshot: ${esc(caption)}">` +
  `<div class="browser-bar"><i></i><i></i><i></i><span>${esc(host)}</span></div>` +
  `<img src="${src}" alt="Screenshot: ${esc(caption)}" width="1440" height="900"${eager ? "" : ' loading="lazy"'} decoding="async"></button>`;

function page(c, i) {
  const next = cases[(i + 1) % cases.length];
  const desc = c.lede.replace(/<[^>]+>/g, "");
  let n = 0; // sections are numbered in the order they appear, so an optional one shifts the rest
  const block = (label, title, body) =>
    `<section class="cs-block reveal"><header><p class="eyebrow">${String(++n).padStart(2, "0")} · ${label}</p><h2>${title}</h2></header><div class="cs-body">${body}</div></section>`;
  // Optional demo clip (c.clip): files come from `node tools/clip.mjs <slug> <scratch-dir>`; python tools/check_clip.py checks them.
  const clip = (v) =>
    `<figure class="clip"><div class="browser"><div class="browser-bar"><i></i><i></i><i></i><span>${esc(v.host)}</span></div>` +
    `<video controls muted playsinline loop preload="none" width="960" height="600" poster="../assets/clips/${c.slug}-poster.webp" aria-label="${esc(v.label)}">` +
    `<source src="../assets/clips/${c.slug}.webm" type="video/webm"><source src="../assets/clips/${c.slug}.mp4" type="video/mp4">` +
    `<a href="../assets/clips/${c.slug}.mp4">Download the recording (MP4)</a></video></div><figcaption>${esc(v.cap)}</figcaption></figure>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.name)} — case study · Ben Tzion Elchonen</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}work/${c.slug}.html">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(c.name)} — case study">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}work/${c.slug}.html">
<meta property="og:site_name" content="Ben Tzion Elchonen">
<meta property="og:image" content="${SITE}assets/og/${c.slug}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Screenshot of ${esc(c.name)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}assets/og/${c.slug}.jpg">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f3efe6">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#100f0d">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2316140f'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='20' font-style='italic' text-anchor='middle' fill='%23ff6a3d'%3EB%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../styles.css">
<script>try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body>
<a class="skip" href="#story">Skip to the case study</a>

<header class="nav">
  <a class="brand" href="../index.html">Ben Tzion Elchonen</a>
  <nav aria-label="Sections">
    <a href="../index.html#work">Work</a>
    <a href="../games.html">Games</a>
    <a href="../index.html#more">More</a>
    <a href="../speaking.html">Speaking</a>
    <a href="../writing.html">Writing</a>
    <a href="../index.html#about">About</a>
  </nav>
  <div class="nav-end">
    <button class="theme" type="button" aria-label="Switch color theme"><span aria-hidden="true"></span></button>
    <a class="btn small" href="https://github.com/Belchonen123" target="_blank" rel="noopener">GitHub ↗</a>
  </div>
</header>
<nav class="gm-mobile-sections" aria-label="Sections">
    <a href="../index.html#work">Work</a>
    <a href="../games.html">Games</a>
    <a href="../index.html#more">More</a>
    <a href="../speaking.html">Speaking</a>
    <a href="../writing.html">Writing</a>
    <a href="../index.html#about">About</a>
  </nav>

<main id="top">
  <section class="cs-hero">
    <a class="crumb" href="../index.html#work">← Selected work</a>
    <h1>${esc(c.name)}</h1>
    <p class="eyebrow"><span class="dot"></span> Case study ${String(i + 1).padStart(2, "0")} · ${esc(c.kind)}</p>
    <p class="hero-lede" style="margin-top:22px">${c.lede}</p>
    <div class="hero-cta">
      ${c.live ? `<a class="btn" href="${c.live}" target="_blank" rel="noopener">Open it live ↗</a>` : ""}
      ${c.code ? `<a class="btn ghost" href="${c.code}" target="_blank" rel="noopener">Read the code ↗</a>` : ""}
    </div>
    <dl class="cs-meta">${c.meta.map((m) => `<div><dt>${esc(m.k)}</dt><dd>${esc(m.v)}${m.s ? `<small>${esc(m.s)}</small>` : ""}</dd></div>`).join("")}</dl>
  </section>

  <div class="cs-shot">${browser(`../assets/shots/${c.shot}.webp`, c.host, `${c.name}, home page`, true)}</div>

  <div id="story">
  ${block("The problem", c.problemTitle, c.problem.map((p) => `<p>${p}</p>`).join(""))}${c.clip ? "\n  " + block("Watch it", esc(c.clip.title), clip(c.clip)) : ""}
  ${block("What was hard", c.hardTitle, `<ol class="hard">${c.hard.map((h, k) => `<li><span>${String.fromCharCode(65 + k)}</span><div><h3>${h.h}</h3><p>${h.p}</p></div></li>`).join("")}</ol>`)}
  ${block("How it works", c.howTitle, diagram(c.diagram, c.name) + `<ol class="steps">${c.steps.map((s) => `<li>${s}</li>`).join("")}</ol>`)}
  ${block("Evidence", "What you can check.", `<ul class="evidence">${c.evidence.map((e) => `<li><b>${esc(e.n)}</b><span>${e.l}</span></li>`).join("")}</ul><div class="tags" style="margin-top:20px">${c.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div>${c.note ? `<p class="honest">${c.note}</p>` : ""}`)}
  ${c.shots.length ? block("Screens", "From the live app.", `<div class="gallery">${c.shots.map((s) => `<figure>${browser(`../assets/work/${s.file}.webp`, c.host + (s.path || ""), `${c.name}: ${s.cap}`)}<figcaption>${esc(s.cap)}</figcaption></figure>`).join("")}</div>`) : ""}
  </div>

  <nav class="cs-next" aria-label="Next case study">
    <a href="${next.slug}.html"><small>Next case study</small><b>${esc(next.name)} →</b></a>
  </nav>
</main>

<footer class="foot">
  <span>© <span id="year">2026</span> Ben Tzion Elchonen</span>
  <span class="foot-links"><a href="../speaking.html">Speaking</a><a href="#top">Back to top ↑</a></span>
</footer>

<dialog class="lightbox" id="lightbox" aria-label="Screenshot">
  <button type="button" class="lightbox-close" aria-label="Close">×</button>
  <img alt="">
  <p></p>
</dialog>

<script src="../case.js"></script>
</body>
</html>
`;
}

mkdirSync(join(root, "work"), { recursive: true });
cases.forEach((c, i) => {
  for (const s of c.shots) if (!existsSync(join(root, "assets/work", s.file + ".webp"))) throw new Error(`${c.slug}: missing screenshot ${s.file}`);
  if (!existsSync(join(root, "assets/shots", c.shot + ".webp"))) throw new Error(`${c.slug}: missing hero ${c.shot}`);
  if (c.clip) for (const e of [".webm", ".mp4", "-poster.webp"]) if (!existsSync(join(root, "assets/clips", c.slug + e))) throw new Error(`${c.slug}: missing clip file ${c.slug}${e}; run node tools/clip.mjs ${c.slug} <scratch-dir>`);
  if (!existsSync(join(root, "assets/og", c.slug + ".jpg"))) throw new Error(`${c.slug}: missing link-preview image; run node tools/social.mjs`);
  writeFileSync(join(root, "work", c.slug + ".html"), page(c, i));
  console.log("built work/" + c.slug + ".html");
});
