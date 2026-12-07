// Records a short silent demo clip of a live page with headless Chrome (screencast over the
// debugging port) and encodes it with ffmpeg. Nothing to install: Chrome, ffmpeg and Node 22.
//
//   node tools/clip.mjs open-brain <scratch-dir>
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
};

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
const b = { send, sleep, ev: async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value };

try {
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: recipe.url });
  await sleep(recipe.settle);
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
  ff(["-i", shots.at(-1).f, "-vf", "scale=960:600:flags=lanczos", "-q:v", "80", join(out, name + "-poster.webp")]);
  for (const e of [".webm", ".mp4", "-poster.webp"]) console.log(name + e, statSync(join(out, name + e)).size, "bytes");
  console.log(`frames=${shots.length} seconds=${secs.toFixed(1)}`);
} finally {
  try { ws.close(); } catch {}
  proc.kill();
}
