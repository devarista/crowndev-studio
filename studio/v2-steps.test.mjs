// V2 deterministic steps with real FFmpeg; the aligner, the cloud renderer and the publisher are stand-ins.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approve, done, guard, newJob, next, reopen, setStyle, setVoice } from "./lib.mjs";
import { runStep } from "./v2/steps.mjs";
import { report } from "./metrics.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = path.join(repo, "studio", "presets", "flat-industrial-2d", "fixture");
const fx = (f) => JSON.parse(readFileSync(path.join(fixture, f), "utf8"));
const ffmpeg = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
const SECONDS = fx("voice.json").seconds;

function studio(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-steps-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const f of ["studio/pipeline.json", "studio/pipeline-v2.json", "studio/presets", "studio/styles/flat-industrial-2d/kit/look", "studio/styles/flat-industrial-2d/kit/fonts", "studio/styles/flat-industrial-2d/kit/index.html", "studio/assets/LICENSES.md", "studio/assets/sfx"])
    cpSync(path.join(repo, f), path.join(root, f), { recursive: true });
  mkdirSync(path.join(root, "studio", "jobs"), { recursive: true });
  newJob(root, "Steps test", "", { version: "v2" });
  const recording = path.join(root, "recording.wav");
  ffmpeg("-f", "lavfi", "-i", `sine=frequency=220:duration=${SECONDS}`, "-ar", "44100", recording);
  return { root, recording };
}
const dir = (root) => path.join(root, next(root).folder);
const put = (root, file, text) => {
  const p = path.join(dir(root), file);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, text);
};
function agent(root, files) {
  const n = next(root);
  guard(root, n.agent);
  for (const o of n.write) {
    const rel = o.slice(n.folder.length + 1);
    put(root, rel, files[rel] ?? "VERDICT: PASS\n");
  }
  return done(root);
}
const storyboard = () => {
  const s = fx("storyboard.json");
  s.assets = [{ id: "box", file: "3b-assets/icons/box.svg", licence: "CC0", source: "https://example.org/box" }];
  s.sfx = [{ at: 1, file: "swipe-whoosh.mp3", gainDb: -12 }];
  return JSON.stringify(s);
};
const LINES = fx("voice.json").words.map((w) => w.word).join(" ");

// A fake cloud renderer: writes what cloud.mjs would download.
function deps(calls = []) {
  return {
    calls,
    align: (wav, lines, out) => { calls.push("align"); copyFileSync(path.join(fixture, "voice.json"), out); },
    cloud: (args) => {
      calls.push(`cloud ${args[0]}`);
      const out = args[args.indexOf("--out") + 1];
      if (args[0] === "stills") {
        mkdirSync(out, { recursive: true });
        for (const f of args[2].split(",")) writeFileSync(path.join(out, `f${f.padStart(4, "0")}.png`), "png");
      } else ffmpeg("-f", "lavfi", "-i", `testsrc2=size=1080x1920:rate=30:duration=${SECONDS}`, "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", out);
    },
    publish: (args) => { calls.push("publish " + args.filter((a) => a.startsWith("--")).join(" ")); return { status: 0, stdout: JSON.stringify({ title: "t", description: "d", caption: "c" }), stderr: "" }; },
  };
}

function toPreview(root, recording) {
  agent(root, { "2-script/script.md": "# s", "2-script/claims.json": JSON.stringify(fx("claims.json")), "2-script/voice-lines.txt": LINES });
  agent(root, {});
  approve(root);
  setVoice(root, "own", recording);
}
function toGate2(root, recording, d) {
  toPreview(root, recording);
  runStep(root, d);
  setStyle(root, "saved", "flat-industrial-2d");
  put(root, "3b-assets/icons/box.svg", readFileSync(path.join(fixture, "icons", "box.svg"), "utf8"));
  agent(root, { "3-storyboard/storyboard.json": storyboard() });
  agent(root, { "3-storyboard/assembly.md": "ok" });
  runStep(root, d);
  agent(root, {});
}

test("a V2 job runs every deterministic step and ends with a checked final cut and a publish command", (t) => {
  const { root, recording } = studio(t);
  const d = deps();
  toGate2(root, recording, d);
  const job = dir(root);
  const rate = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", path.join(job, "2b-voice", "voice.wav")]).toString().trim();
  assert.equal(rate, "48000");
  assert.equal(readFileSync(path.join(job, "2b-voice", "voice-lines.txt"), "utf8"), LINES);
  assert.match(readFileSync(path.join(job, "4-animatic", "preview.md"), "utf8"), /shot-01/);
  assert.ok(existsSync(path.join(job, "4-animatic", "src", "topic", "story.js")));
  assert.deepEqual(d.calls, ["align", "cloud stills", "cloud video"]);

  assert.equal(next(root).status, "WAIT_FOR_CEO");
  approve(root);
  runStep(root, d);
  runStep(root, d);
  const qa = readFileSync(path.join(job, "6-post", "qa.md"), "utf8");
  assert.match(qa, /1080x1920/);
  const lufs = Number(qa.match(/loudness (-?[\d.]+) LUFS/)[1]), peak = Number(qa.match(/true peak (-?[\d.]+) dB/)[1]);
  assert.ok(lufs > -15.5 && lufs < -12.5, `${lufs}`);
  assert.ok(peak <= -1, `${peak}`);

  agent(root, {});
  approve(root);
  ffmpeg("-f", "lavfi", "-i", "color=black:size=1080x1920", "-frames:v", "1", path.join(job, "7-delivery", "thumbnail.png"));
  const n = next(root);
  guard(root, n.agent);
  put(root, "7-delivery/packaging.md", "packaging");
  ffmpeg("-f", "lavfi", "-i", "color=black:size=1080x1920", "-frames:v", "1", path.join(job, "7-delivery", "thumbnail.png"));
  done(root);
  assert.equal(runStep(root, d).status, "DELIVERED");
  const delivery = readFileSync(path.join(job, "7-delivery", "delivery.md"), "utf8");
  assert.match(delivery, /--confirm-approved/);
  assert.match(delivery, /steps-test-<YYYY-MM-DD>/);
  assert.equal(d.calls.filter((c) => c.startsWith("publish")).join(), "publish --packaging --publish-date --dry-run");

  const r = report(root, path.basename(job), { transcripts: null });
  assert.equal(r.agentRuns, 7);
  assert.ok(r.stages["6-post"]);
});

test("unchanged inputs are not aligned or rendered again, and a camera change names only its shot", (t) => {
  const { root, recording } = studio(t);
  const d = deps();
  toGate2(root, recording, d);
  reopen(root, "3-storyboard", "one camera change");
  const s = JSON.parse(storyboard());
  s.scenes[2].camera = "hold";
  agent(root, { "3-storyboard/storyboard.json": JSON.stringify(s) });
  agent(root, { "3-storyboard/assembly.md": "ok" });
  d.calls.length = 0;
  runStep(root, d);
  assert.deepEqual(d.calls, ["cloud stills", "cloud video"]);
  assert.match(readFileSync(path.join(dir(root), "4-animatic", "preview.md"), "utf8"), /Changed since the last preview: shot-03\n/);

  reopen(root, "3-storyboard", "no change");
  agent(root, { "3-storyboard/storyboard.json": JSON.stringify(s) });
  agent(root, { "3-storyboard/assembly.md": "ok" });
  d.calls.length = 0;
  runStep(root, d);
  assert.deepEqual(d.calls, []);
});

test("a render that is still running is not sent twice", (t) => {
  const { root, recording } = studio(t);
  const d = deps();
  toPreview(root, recording);
  runStep(root, d);
  setStyle(root, "saved", "flat-industrial-2d");
  put(root, "3b-assets/icons/box.svg", "<svg/>");
  agent(root, { "3-storyboard/storyboard.json": storyboard() });
  agent(root, { "3-storyboard/assembly.md": "ok" });
  const slow = { ...d, cloud: (args) => { d.calls.push(`cloud ${args[0]}`); if (args[0] !== "collect") { const e = new Error("STILL RENDERING"); e.pending = true; throw e; } } };
  d.calls.length = 0;
  assert.throws(() => runStep(root, slow), /STILL RENDERING/);
  assert.throws(() => runStep(root, slow), /STILL RENDERING/);
  assert.deepEqual(d.calls, ["cloud stills", "cloud collect"]);
});

test("a packaging file the publisher refuses goes back to the packaging designer", (t) => {
  const { root, recording } = studio(t);
  const d = deps();
  toGate2(root, recording, d);
  approve(root);
  runStep(root, d);
  runStep(root, d);
  agent(root, {});
  approve(root);
  const job = dir(root);
  const n = next(root);
  guard(root, n.agent);
  put(root, "7-delivery/packaging.md", "bad");
  ffmpeg("-f", "lavfi", "-i", "color=black:size=1080x1920", "-frames:v", "1", path.join(job, "7-delivery", "thumbnail.png"));
  done(root);
  const out = runStep(root, { ...d, publish: () => ({ status: 1, stdout: "", stderr: "no YouTube title" }) });
  assert.equal(out.agent, "studio-packaging-designer");
  assert.match(readFileSync(path.join(job, "reviews", "7-delivery--checks.md"), "utf8"), /no YouTube title/);
});
