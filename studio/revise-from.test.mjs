import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { done, guard, next, steps } from "./lib.mjs";
import { learn } from "./styles.mjs";

const STEPS = steps(fileURLToPath(new URL("..", import.meta.url)));
const at = (stage, role) => STEPS.findIndex((s) => s.stage === stage && s.role === role);

function jobAt(t, step, extra = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-from-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "studio", "jobs", "job");
  mkdirSync(path.join(dir, "reviews"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("pipeline.json", import.meta.url)), path.join(root, "studio", "pipeline.json"));
  writeFileSync(path.join(root, "studio", "jobs", ".current"), "job");
  writeFileSync(path.join(dir, "request.md"), "# Job\n");
  writeFileSync(path.join(dir, "state.json"), JSON.stringify({ title: "Job", step, inflight: null, revisions: {}, history: [], ...extra }));
  return { root, dir };
}

// Plays the agent that `next` asks for, writing `text` into each of its files.
function play(root, text = "ok\n") {
  const { agent, write } = next(root);
  guard(root, agent);
  for (const f of write) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), text);
  }
  return { agent, after: done(root) };
}

test("a send-back that names the last owner runs only that owner again", (t) => {
  const { root } = jobAt(t, at("7-delivery", "senior-editor"));
  assert.equal(play(root, "VERDICT: REVISE\nFROM: producer\n\n1. stale\n").after.agent, "studio-producer");
  assert.equal(play(root).after.agent, "studio-senior-editor");
});

test("naming an earlier owner runs the later owners too, since they build on it", (t) => {
  const { root } = jobAt(t, at("7-delivery", "senior-editor"));
  assert.equal(play(root, "VERDICT: REVISE\r\n\r\nFROM: studio-packaging-designer\r\n").after.agent, "studio-packaging-designer");
  assert.equal(play(root).after.agent, "studio-producer");
});

test("without a usable FROM line the whole stage runs again", (t) => {
  for (const text of ["VERDICT: REVISE\n\n1. fix\n", "VERDICT: REVISE\nFROM: motion-designer\n", "VERDICT: REVISE\n\n1. fix\nFROM: producer\n"]) {
    const { root } = jobAt(t, at("7-delivery", "senior-editor"));
    assert.equal(play(root, text).after.agent, "studio-packaging-designer", text);
  }
});

test("FROM cannot bring back the voice director when the CEO recorded the voice", (t) => {
  const { root } = jobAt(t, at("2b-voice", "senior-editor"), { voiceSource: { kind: "own", file: "2b-voice/ceo-audio.mp3" } });
  assert.equal(play(root, "VERDICT: REVISE\nFROM: voice-director\n").after.agent, "studio-sound-designer");
});

test("a style's history records the findings, not the FROM line", (t) => {
  const { root, dir } = jobAt(t, 0);
  const style = path.join(root, "studio", "styles", "some-look");
  mkdirSync(style, { recursive: true });
  writeFileSync(path.join(style, "STYLE.md"), "# Some look\n");
  writeFileSync(path.join(dir, "request.md"), "Style: some-look\n");
  writeFileSync(path.join(dir, "reviews", "3b-assets--art-director.round1.md"), "VERDICT: REVISE\nFROM: 3d-artist\n\nThe camera cuts the parcel off.\n");
  learn(root, { id: "job", dir });
  const history = readFileSync(path.join(style, "history.md"), "utf8");
  assert.match(history, /camera cuts the parcel/);
  assert.doesNotMatch(history, /FROM:/);
});
