// Records a short silent demo clip of a live page with headless Chrome (screencast over the
// debugging port) and encodes it with ffmpeg. Nothing to install: Chrome, ffmpeg and Node 22.
//
//   node tools/clip.mjs open-brain <scratch-dir>
//   node tools/clip.mjs vault <scratch-dir>
//   node tools/clip.mjs build-a-book <scratch-dir>
//
// Writes assets/clips/<name>.webm, .mp4 and -poster.webp. The scratch dir holds the throwaway
// browser profile and the raw frames; keep it outside the repo.
// Rules for any new recipe: public pages only, no sign-in, never press a button that places a
// call, sends a message or places an order.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const W = 1280, H = 800, PORT = 9377;

const recipes = {
  "open-brain": {
    url: "https://open-brain-five.vercel.app",
    settle: 6000,
    async run(b) {
      await b.sleep(1200);
      await b.ev(`document.querySelector('textarea[aria-label="Chat composer"]').focus()`);
      for (const ch of "What did OpenAI ship this week?") { await b.send("Input.insertText", { text: ch }); await b.sleep(55); }
      await b.sleep(500);
      await b.ev(`document.querySelector('button[aria-label="Send message"]').click()`);
      await b.sleep(13500);
    },
  },
  // Vault's public demo: seeded positions and illustrative prices, no sign-in. Only range
  // buttons and one position link are pressed; b.click refuses anything on the FORBIDDEN list.
  vault: {
    url: "https://vault-training.vercel.app/demo",
    settle: 6000,
    async run(b) {
      await b.sleep(1500);
      await b.click("button", "1Y");
      await b.sleep(1400);
      await b.click("button", "1W");
      await b.sleep(1200);
      await b.scrollTo(`[...document.querySelectorAll("h2,h3")].find((e) => e.textContent.trim() === "Positions")`, 1500);
      await b.sleep(1900);
      await b.click("table a", "NVDA");
      await b.sleep(3600);
      await b.click("button", "1M");
      await b.sleep(1500);
      await b.click("button", "1Y");
      await b.sleep(2600);
    },
  },
  // Build a Book's public home page. Making a book needs an account, so this only scrolls:
  // nothing is pressed. `prepare` runs before recording so lazy images are already loaded.
  "build-a-book": {
    url: "https://buildabook.org",
    settle: 6000,
    poster: "first",
    async prepare(b) {
      await b.ev(`new Promise((done) => { let y = 0; const t = setInterval(() => { y += 600; scrollTo(0, y); if (y > document.documentElement.scrollHeight) { clearInterval(t); scrollTo(0, 0); setTimeout(done, 1200); } }, 250); })`);
    },
    async run(b) {
      const h = (text) => `[...document.querySelectorAll("h2")].find((e) => e.textContent.trim().startsWith(${JSON.stringify(text)}))`;
      const img = (part) => `document.querySelector('img[src*="${part}"]')`;
      await b.sleep(1500);
      await b.scrollTo(img("demo-covers"), 1200);
      await b.sleep(2400);
      await b.scrollTo(h("From idea to upload"), 1500);
      await b.sleep(2200);
      await b.scrollTo(h("Not a toy demo"), 1500);
      await b.sleep(2200);
      await b.scrollTo(img("series-demo"), 1500);
      await b.sleep(3600);
    },
  },
};

// Text of any control a recording must never press: orders, alerts, watchlists, calls, messages.
const FORBIDDEN = /buy|sell|order|alert|watchlist|call|send|run task|sign|submit|delete|save/i;

const name = process.argv[2], scratch = process.argv[3];
const recipe = recipes[name];
if (!recipe || !scratch) { console.error("usage: node tools/clip.mjs <" + Object.keys(recipes).join("|") + "> <scratch-dir>"); process.exit(2); }

const frames = join(scratch, "frames-" + name);
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
const proc = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(scratch, "clip-profile")}`, `--window-size=${W},${H}`, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 40 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); } catch { await sleep(250); } }
if (!tabs) { proc.kill(); throw new Error("Chrome did not open its debugging port"); }
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const shots = [];
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { pending.get(d.id)?.(d.result ?? d); pending.delete(d.id); return; }
  if (d.method === "Page.screencastFrame") {
    const f = join(frames, String(shots.length).padStart(5, "0") + ".jpg");
    writeFileSync(f, Buffer.from(d.params.data, "base64"));
    shots.push({ f, t: d.params.metadata.timestamp });
    send("Page.screencastFrameAck", { sessionId: d.params.sessionId });
  }
});
const ev = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
const b = {
  send, sleep, ev,
  // Clicks the first visible element matching the selector whose text is exactly `text`.
  async click(selector, text) {
    if (FORBIDDEN.test(text)) throw new Error(`refusing to press "${text}"`);
    const r = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.trim() === ${JSON.stringify(text)} && e.offsetParent); if (!e) return "missing"; if (${FORBIDDEN}.test(e.getAttribute("aria-label") || "")) return "forbidden"; e.click(); return "ok"; })()`);
    if (r !== "ok") throw new Error(`click ${selector} "${text}": ${r}`);
  },
  // Eased scroll that brings the element a little below the top of the window.
  async scrollTo(elExpr, ms) {
    await ev(`new Promise((done) => { const e = ${elExpr}; const from = scrollY, to = Math.max(0, from + e.getBoundingClientRect().top - 90), t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / ${ms}), q = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, from + (to - from) * q); k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); })`);
  },
};

try {
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: recipe.url });
  await sleep(recipe.settle);
  if (recipe.prepare) await recipe.prepare(b);
  await send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const t0 = Date.now();
  await recipe.run(b);
  await send("Page.stopScreencast");
  const secs = (Date.now() - t0) / 1000;
  if (shots.length < 10) throw new Error(`only ${shots.length} frames captured`);

  // Frames arrive only when the page repaints, so each one is held until the next.
  const list = shots.map((s, i) => `file '${s.f.replace(/\\/g, "/")}'\nduration ${(((shots[i + 1]?.t ?? shots[0].t + secs) - s.t) || 0.04).toFixed(3)}`).join("\n") + `\nfile '${shots.at(-1).f.replace(/\\/g, "/")}'\n`;
  const concat = join(frames, "list.txt");
  writeFileSync(concat, list);
  const out = join(root, "assets/clips");
  mkdirSync(out, { recursive: true });
  const ff = (args) => { const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", ...args], { stdio: "inherit" }); if (r.status !== 0) throw new Error("ffmpeg failed"); };
  const src = ["-f", "concat", "-safe", "0", "-i", concat, "-t", "18", "-vf", "fps=15,scale=960:600:flags=lanczos:out_range=tv,format=yuv420p", "-an"];
  // out_range=tv matters: the JPEG frames are full-range, and Chrome refused to decode the full-range VP9 file (checked 2026-12-07).
  ff([...src, "-c:v", "libvpx-vp9", "-crf", "38", "-b:v", "0", "-g", "60", join(out, name + ".webm")]);
  ff([...src, "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-movflags", "+faststart", join(out, name + ".mp4")]);
  ff(["-i", (recipe.poster === "first" ? shots[0] : shots.at(-1)).f, "-vf", "scale=960:600:flags=lanczos", "-q:v", "80", join(out, name + "-poster.webp")]);
  for (const e of [".webm", ".mp4", "-poster.webp"]) console.log(name + e, statSync(join(out, name + e)).size, "bytes");
  console.log(`frames=${shots.length} seconds=${secs.toFixed(1)}`);
} finally {
  try { ws.close(); } catch {}
  proc.kill();
}
