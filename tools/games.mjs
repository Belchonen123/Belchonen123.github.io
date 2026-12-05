// Builds games.html.  Run:  node tools/games.mjs
// Every number here was read from the game's own project folder on 2026-12-05
// (source files, build folders, and the verification reports each build wrote).
// "Checks" are the totals those reports state; they were not re-run for this page.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SITE = "https://belchonen123.github.io/";

export const games = [
  {
    id: "windhaven", name: "Windhaven", engine: "Unity 6", lang: "C#",
    lede: "An original fantasy RPG in three parts: an isometric market town, a turn-based tile dungeon and a settlement you grow season by season.",
    shots: [
      ["g-windhaven-town", "The market town, with quests on the right"],
      ["g-windhaven-combat", "Turn-based dungeon combat against a spider"],
      ["g-windhaven-inventory", "Paper-doll inventory with enchanted gear"],
      ["g-windhaven-valley", "Valley of Peace, the settlement mode"],
    ],
    facts: [
      "Tactical combat built on Focus, Guard and attacks the enemy telegraphs a turn ahead",
      "Paper-doll inventory with equipment slots, carry weight and enchanted gear",
      "Shops, quests, a journal and a world map that opens new chapters",
      "A settlement mode with eight building types, three ages and raids to survive",
      "All of the art is generated in Blender by Python scripts: 24 generator scripts, no bought asset packs",
    ],
    evidence: [
      ["30", "versioned builds, v0.3 to v0.32, between 9 October and 4 November 2026"],
      ["139,828", "rule checks reported by the v0.32 build's own verification run"],
      ["136", "C# files, with no third-party packages"],
    ],
    honest: "v0.14 is the last release that passed every gate. Later builds pass the automated checks but still wait on a hands-on input and visual review. v0.33 exists as source only. Townsfolk dialogue can optionally call a cloud AI model; the game rules do not depend on it.",
  },
  {
    id: "trilion", name: "Tri-LioN²", engine: "Unity 6", lang: "C#",
    lede: "A third-person science-reasoning game. You run a research institute: fund one of three hypotheses, buy evidence on a tight budget, build a claim and defend it to a council of three lions who do not agree with each other.",
    shots: [
      ["g-trilion-station", "Choosing which hypothesis to fund"],
      ["g-trilion-debrief", "The debrief: five dimensions, never one score"],
    ],
    facts: [
      "Three evidence credits to spend across five fragments, so you cannot see everything",
      "One simulation, then a claim built on a relationship graph you rearrange by hand",
      "Your belief before and after the evidence is recorded and shown back to you",
      "Replay, debrief and fail-forward paths, so a wrong call still teaches something",
      "Every scenario is labelled fictional, with no treatment claims",
    ],
    evidence: [
      ["29", "versions, v0.2.0 to v0.26.0, between 2 September and 9 October 2026"],
      ["11,510", "assertions in 35 suites, as stated in the v0.26.0 release report"],
      ["1", "mission implemented: Restore Cellular Energy"],
    ],
    honest: "One mission. The release report marks it as sealed for local use, with science, teaching and accessibility reviews by people still open. The test figures are quoted from that report; I could not recount them, because the full source project was not on the machine this page was built from.",
  },
  {
    id: "catacomb", name: "Catacomb Sovereign", engine: "Unity 6", lang: "C#",
    lede: "A dungeon crawl and a base defence in one. Recover a forge core from two six-room floors, put workers to building turrets and barricades, then hold the sanctuary through a three-night siege that ends with a boss.",
    shots: [
      ["g-catacomb-siege", "Night three of the siege"],
      ["g-catacomb-sanctuary", "The sanctuary on day one"],
      ["g-catacomb-title", "Title screen"],
    ],
    facts: [
      "Top-down combat: attack, guard, dodge and a fire spell",
      "Workers who take orders, craft, and raise shelters, a forge, turrets and barricades",
      "Three starting talents: Echo Architect, Provisioner and Flamekeeper",
      "A sanctuary heart to protect, ward fuel to manage, and a boss fought in phases",
    ],
    evidence: [
      ["2", "builds, v0.1.0 and v0.1.1, both on 11 October 2026"],
      ["21", "Unity tests passing in the test report: 18 edit-mode, 3 play-mode"],
      ["31", "3D models, generated in Blender by one script"],
    ],
    honest: "A first-chapter prototype: no full campaign and no procedural layouts. It ships with an optional gateway for AI-written dialogue and plain-language worker orders, but the test report says that path was never run live. Enemies and the boss follow fixed rules.",
  },
  {
    id: "manhattan", name: "Manhattan: After Hours", engine: "Unreal Engine 5.8", lang: "C++",
    lede: "A driving and on-foot sandbox on a compressed, Manhattan-inspired island that is generated when you press Play.",
    shots: [
      ["g-manhattan-hero", "The coupe on a wet street at night"],
      ["g-manhattan-route", "A checkpoint race through Midtown"],
      ["g-manhattan-contract", "A story contract with its route on the minimap"],
    ],
    facts: [
      "901 procedural buildings and a day and night cycle",
      "Five vehicle types, each with its own handling profile",
      "Eight story contracts in sequence, plus taxi, courier, checkpoint-race and landmark-tour side jobs",
      "Wanted levels one to five, a garage, shops and local saves",
      "Car bodies modelled in Blender by script; road textures and the sky are CC0 from Poly Haven",
    ],
    evidence: [
      ["5", "packaged Windows builds on 21 and 22 October 2026"],
      ["133", "runtime checks with no failures in the last build's verification file"],
      ["3,170", "lines of C++ in 20 files"],
    ],
    honest: "Arcade handling, not a physics simulation. The city is not street-accurate and there is no multiplayer. The campaign was checked by a scripted run, which is not the same as a person playing it start to finish.",
  },
  {
    id: "skyline", name: "Skyline Sprint", engine: "Unreal Engine 5.8", lang: "C++",
    lede: "A three-lane endless runner. A robot courier sprints along tram tracks at sunset: jump, slide, change lanes, and take the ramps up onto the tram roofs.",
    shots: [
      ["g-skyline-roof", "Running the tram roofs"],
      ["g-skyline-run", "Patrol 08 gives chase"],
      ["g-skyline-space", "The second world, set in space"],
    ],
    facts: [
      "Four difficulty levels, from Easy to Crazy Hard",
      "A second world set in space, chosen from the title screen",
      "Power-ups: magnet, shield, hoverboard, rocket boots and jetpack",
      "Family Relay: two to four players take 60-second turns on one PC",
      "Missions, badges and a local top-ten leaderboard",
    ],
    evidence: [
      ["14", "packaged builds on 25 and 26 October 2026"],
      ["479", "packaged checks with no failures, reported for release 0.13"],
      ["3,767", "lines of C++ in 23 files"],
    ],
    honest: "Release 0.13 is the last verified one; a 0.14 build exists without a verification report. No VR, and it has not been tested with a physical controller. The title poster and the sky backdrops are AI-generated images; the 3D models are original.",
  },
  {
    id: "rafi", name: "Rafi's Quest", engine: "Unreal Engine 5.8", lang: "C++",
    lede: "A jungle action-adventure. Gather and trade, fight with sword and bow, recruit a squad, then push out into a wilderness that keeps generating as you go.",
    shots: [
      ["g-rafi-sword", "Whirlwind, one of three sword skills"],
      ["g-rafi-allies", "A companion and recruited allies"],
      ["g-rafi-village", "Riverfolk Village"],
    ],
    facts: [
      "Sword, a shield that blocks and reflects, and a bow with six arrow types",
      "A hired companion plus up to six recruited allies",
      "An endless procedural wilderness, and 30 castle challenge levels with a dragon on every fifth",
      "A horse, a glider, shelters to build and a forge",
      "Local saves with auto-save",
    ],
    evidence: [
      ["14", "packaged builds between 25 October and 25 November 2026"],
      ["703", "checks passed and none failed in the v14 verification file"],
      ["5,216", "lines of C++ in 32 files"],
    ],
    honest: "The first builds used only original art. The later ones use CC0 character and plant models from Quaternius and Poly Haven. No VR. All three screenshots come from the same village scene; I have no captures of the wilderness or the castles yet.",
  },
  {
    id: "dov", name: "Dov's Adventure", engine: "Unreal Engine 5.8", lang: "C++",
    lede: "A bike racer where the pedalling is automatic and everything else is up to you: ollie, hit the ramps, land a 720, and knock a rival off to take a faster bike.",
    shots: [
      ["g-dov-air", "Big air over a monster"],
      ["g-dov-race", "The start, with four AI rivals"],
      ["g-dov-bike", "Taking a rival's faster bike"],
    ],
    facts: [
      "Four AI rivals: Pip, Nova, Ziggy and Jet",
      "Three courses unlocked in order: Sunny Meadow, Candy Canyon and Moonlight Mayhem",
      "Air tricks, boost pads, a blaster, and a sword once you are on foot",
      "A bike shop for upgrades, and one rule: one hit means restart",
    ],
    evidence: [
      ["2", "releases, v1.0.0 and v1.1, both on 25 October 2026"],
      ["134", "checks passed in the editor and again in the packaged game"],
      ["1,035", "lines of C++ in 8 files"],
    ],
    honest: "The smallest game here. The art is built from the engine's basic shapes and the audio is synthesized.",
  },
  {
    id: "hq", name: "Actualizers HQ", engine: "Unreal Engine 5.8", lang: "C++ and Python",
    lede: "A walkable six-room office where you talk with AI characters. Type, or record a turn of speech, and hear a spoken reply.",
    shots: [
      ["lounge", "The office from above"],
    ],
    facts: [
      "Six rooms, 20 character profiles and a dashboard of sample projects",
      "Typed chat with each character, answered by a language model",
      "Push-to-talk voice: speech is transcribed on the PC with Whisper, and the reply is spoken with Piper",
      "An Unreal C++ client talking to a Python service",
    ],
    evidence: [
      ["0", "packaged builds: it runs as a preview inside the Unreal editor"],
      ["82", "service checks passed, as stated in the checks file"],
      ["5,484", "lines of code: 1,435 C++ and 4,049 Python"],
    ],
    honest: "A preview, not a game you can download. Voice is turn-based, up to 30 seconds a turn, and every character shares one synthetic voice. It was tested with synthetic audio, not yet with a real microphone. The characters do not carry out any real work.",
  },
];

const builds = games.reduce((n, g) => n + (g.id === "hq" ? 0 : Number(g.evidence[0][0])), 0);

const shot = ([img, cap], g, eager) =>
  `<figure><button type="button" class="shot" data-zoom="assets/games/${img}.webp" data-caption="${esc(g.name)} · ${esc(cap)}" aria-label="Enlarge screenshot: ${esc(cap)}">` +
  `<img src="assets/games/${img}.webp" alt="In-game screenshot of ${esc(g.name)}: ${esc(cap)}" width="1280" height="720"${eager ? "" : ' loading="lazy"'} decoding="async"></button>` +
  `<figcaption>${esc(cap)}</figcaption></figure>`;

const section = (g, i) => `
  <section id="${g.id}" class="cs-block gm reveal">
    <header>
      <p class="eyebrow">${String(i + 1).padStart(2, "0")} · ${esc(g.engine)}</p>
      <h2>${esc(g.name)}</h2>
      <p class="gm-lang">${esc(g.lang)}</p>
    </header>
    <div class="cs-body">
      <p>${esc(g.lede)}</p>
      <div class="gallery gm-gallery${g.shots.length === 1 ? " one" : ""}">${g.shots.map((s, j) => shot(s, g, i === 0 && j === 0)).join("")}</div>
      <ul class="facts">${g.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <ul class="evidence">${g.evidence.map(([b, s]) => `<li><b>${esc(b)}</b><span>${esc(s)}</span></li>`).join("")}</ul>
      <p class="honest"><b>Honest status.</b> ${esc(g.honest)}</p>
    </div>
  </section>`;

const sectionLinks = `<a href="index.html#work">Work</a>
    <a href="games.html" aria-current="page">Games</a>
    <a href="index.html#more">More</a>
    <a href="speaking.html">Speaking</a>
    <a href="index.html#about">About</a>`;

const desc = "Eight games built in Unity 6 and Unreal Engine 5, with real in-game screenshots, build counts and an honest note on what is unfinished.";
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Games — Ben Tzion Elchonen</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${SITE}games.html">
<meta property="og:type" content="website">
<meta property="og:title" content="Games — Ben Tzion Elchonen">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${SITE}assets/games/g-windhaven-town.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2316140f'/%3E%3Ctext x='16' y='23' font-family='Georgia,serif' font-size='20' font-style='italic' text-anchor='middle' fill='%23ff6a3d'%3EB%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
<script>try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body>
<a class="skip" href="#${games[0].id}">Skip to the games</a>

<header class="nav">
  <a class="brand" href="index.html">Ben Tzion Elchonen</a>
  <nav aria-label="Sections">
    ${sectionLinks}
  </nav>
  <div class="nav-end">
    <button class="theme" type="button" aria-label="Switch color theme"><span aria-hidden="true"></span></button>
    <a class="btn small" href="https://github.com/Belchonen123" target="_blank" rel="noopener">GitHub ↗</a>
  </div>
</header>
<nav class="gm-mobile-sections" aria-label="Sections">
  ${sectionLinks}
</nav>

<main id="top">
  <section class="cs-hero">
    <a class="crumb" href="index.html">← Home</a>
    <h1>Worlds built for <em>the fun of it.</em></h1>
    <p class="eyebrow"><span class="dot"></span> Games · Unity and Unreal Engine</p>
    <p class="hero-lede" style="margin-top:22px">Eight games, made between September and November 2026 with AI coding agents, the same way I build everything else on this site. Each one went through the same loop many times: build, run the checks, package, repeat. The numbers on this page are counted from the project folders.</p>
    <dl class="cs-meta">
      <div><dt>Games</dt><dd>${games.length}<small>five in Unreal Engine, three in Unity</small></dd></div>
      <div><dt>Versioned builds</dt><dd>${builds}<small>across seven of the games</small></dd></div>
      <div><dt>Code</dt><dd>C++ and C#<small>no gameplay Blueprints in the Unreal projects</small></dd></div>
      <div><dt>Screenshots</dt><dd>In-game<small>captured from the running games</small></dd></div>
    </dl>
    <p class="honest">None of these is on a store, and there is nothing to download here yet. The check counts are the totals each game's own verification report states; I did not re-run them for this page.</p>
    <nav class="gm-jump" aria-label="Jump to a game">${games.map((g) => `<a class="chip" href="#${g.id}">${esc(g.name)}</a>`).join("")}</nav>
  </section>
${games.map(section).join("\n")}

  <nav class="cs-next" aria-label="See the work">
    <a href="index.html#work"><small>The products</small><b>Selected work →</b></a>
  </nav>
</main>

<footer class="foot">
  <span>© <span id="year">2026</span> Ben Tzion Elchonen</span>
  <span class="foot-links"><a href="index.html">Home</a><a href="speaking.html">Speaking</a><a href="#top">Back to top ↑</a></span>
</footer>

<dialog class="lightbox" id="lightbox" aria-label="Screenshot">
  <button type="button" class="lightbox-close" aria-label="Close">×</button>
  <img alt="">
  <p></p>
</dialog>

<script src="case.js"></script>
</body>
</html>
`;
writeFileSync(join(root, "games.html"), html);
console.log(`games.html written: ${games.length} games, ${builds} builds, ${games.reduce((n, g) => n + g.shots.length, 0)} screenshots`);
