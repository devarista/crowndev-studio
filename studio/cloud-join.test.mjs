import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { lock, packFile, unlock } from "./cloud-pack.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ffmpeg = (...args) => assert.equal(spawnSync("ffmpeg", ["-y", "-v", "error", ...args], { encoding: "utf8" }).status, 0);
const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

// Uneven parts are not whole milliseconds long. 12 and 14 machines both failed on the 1414-frame trailer draft.
for (const [machines, draft] of [[12, false], [12, true], [14, true]]) test(`${draft ? "draft" : "full"} parts from ${machines} machines join into an exact 30 fps video`, { skip: !hasFfmpeg && "ffmpeg is not installed" }, (t) => {
  const d = mkdtempSync(path.join(os.tmpdir(), "studio-join-"));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const total = 1414, id = "r-test-join", key = randomBytes(32).toString("base64");
  for (const f of ["render-job", "parts", "src"]) mkdirSync(path.join(d, f));
  const at = (...p) => path.join(d, ...p);
  ffmpeg("-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", "2", at("src", "voice.wav"));
  writeFileSync(at("render-job", "meta.json"), JSON.stringify({ id, machines, demoKey: key }));
  writeFileSync(at("render-job", "job.enc"), lock({ task: { kind: "video", draft }, files: [packFile(at("src", "voice.wav"), "2b-voice/voice.wav")] }, key, `${id}:job`));
  const made = new Map();
  for (let i = 0; i < machines; i++) {
    const from = Math.floor((i * total) / machines), to = Math.floor(((i + 1) * total) / machines) - 1, n = to - from + 1;
    if (!made.has(n)) {
      made.set(n, at("src", `${n}.mp4`));
      // The same encoder settings as render.mjs, which draws every second frame for a draft.
      const rate = draft ? 15 : 30, drawn = draft ? Math.ceil(n / 2) : n;
      ffmpeg("-f", "lavfi", "-i", `color=c=navy:s=1080x1920:r=${rate}:d=${drawn / rate}`, "-vf", `${draft ? "fps=30," : ""}format=yuv420p`, "-t", (n / 30).toFixed(4), "-frames:v", String(n),
        "-c:v", "libx264", "-preset", draft ? "veryfast" : "medium", "-movflags", "+faststart", made.get(n));
    }
    writeFileSync(at("src", "report.json"), JSON.stringify({ frames: total, from, to }));
    const files = [packFile(made.get(n), "part.mp4"), packFile(at("src", "report.json"), "report.json")];
    writeFileSync(at("parts", `part-${i + 1}.enc`), lock({ ok: true, files }, key, `${id}:part-${i + 1}`));
  }
  const r = spawnSync(process.execPath, [path.join(here, "cloud-runner.mjs"), "join"], { cwd: d, encoding: "utf8" });
  const result = unlock(readFileSync(at("result.enc")), key, `${id}:result`);
  assert.equal(r.status, 0, result.log);
  // Each part states its own exact length, so FFmpeg never places the next one from a duration rounded in the file.
  const lengths = [...readFileSync(at("work", "join", "list.txt"), "utf8").matchAll(/^duration (.+)$/gm)].map((m) => Number(m[1]));
  assert.equal(lengths.length, machines);
  assert.ok(Math.abs(lengths.reduce((a, b) => a + b) - total / 30) < 1e-4);
  assert.match(result.log, /1414 frames, 1080x1920, 30 fps/);
});
