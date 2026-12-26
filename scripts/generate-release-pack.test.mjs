import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "generate-release-pack.mjs");

// A one-second project with one credited font and one model nobody credited.
function setup(t, { source = "testsrc2=s=180x320:r=30:d=1", audio = "none" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "release-pack-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const at = (...parts) => path.join(dir, ...parts);
  fs.mkdirSync(at("project"));
  fs.writeFileSync(at("project", "index.html"), '<title>Demo</title><div data-composition-id="demo" data-duration="1" data-width="180" data-height="320"></div>');
  fs.writeFileSync(at("project", "release.json"), JSON.stringify({ audio }));
  fs.writeFileSync(at("project", "credits.json"), JSON.stringify([{ files: ["a.woff2"], name: "A", creator: "B", source: "C", licence: "OFL-1.1", attribution: "None" }]));
  fs.writeFileSync(at("project", "a.woff2"), "x");
  fs.writeFileSync(at("project", "mystery.glb"), "x");
  if (source) {
    const made = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", source, "-pix_fmt", "yuv420p", at("video.mp4")]);
    assert.equal(made.status, 0, String(made.stderr));
  }
  const env = { ...process.env, GITHUB_STEP_SUMMARY: at("summary.md") };
  const result = spawnSync(process.execPath, [script, "--project", at("project"), "--video", at("video.mp4"), "--out", at("pack")], { env, encoding: "utf8" });
  return { status: result.status, at, read: (name) => fs.readFileSync(at("pack", name), "utf8") };
}

test("a good video passes, and an asset without a licence is flagged", (t) => {
  const { status, at, read } = setup(t);
  assert.equal(status, 0);
  assert.match(read("review-gates.md"), /All 7 automated gates passed/);
  assert.match(read("licenses-and-credits.md"), /mystery\.glb: no source or licence/);
  assert.doesNotMatch(read("licenses-and-credits.md"), /a\.woff2: no source/);
  const sha = createHash("sha256").update(fs.readFileSync(at("video.mp4"))).digest("hex");
  assert.equal(JSON.parse(read("render-manifest.json")).video.sha256, sha);
  assert.equal(JSON.parse(read("metadata.json")).aspectRatio, "9:16");
  assert.match(fs.readFileSync(at("summary.md"), "utf8"), /All 7 automated gates passed/);
});

test("a blank first frame, a wrong length and missing sound each fail", (t) => {
  const { status, read } = setup(t, { source: "color=black:s=180x320:r=30:d=2", audio: "required" });
  assert.equal(status, 1);
  for (const name of ["Duration", "First frame is not blank", "Audio stream"])
    assert.match(read("review-gates.md"), new RegExp(`\\| ${name} \\|.*\\| FAIL \\|`));
});

test("a missing video still produces the whole pack", (t) => {
  const { status, at } = setup(t, { source: null });
  assert.equal(status, 1);
  assert.deepEqual(fs.readdirSync(at("pack")).sort(), ["licenses-and-credits.md", "metadata.json", "render-manifest.json", "review-gates.md", "upload-plan.md"]);
});
