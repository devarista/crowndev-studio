import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approve, done, guard, next, reject, setVoice, steps } from "./lib.mjs";

const at = (root, stage, kind) => steps(root).findIndex((s) => s.stage === stage && s.kind === kind);

// A job waiting at the script gate of the real pipeline.
function atScriptGate(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-voice-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "studio", "jobs", "job");
  for (const d of ["reviews", "2b-voice"]) mkdirSync(path.join(dir, d), { recursive: true });
  for (const f of ["pipeline.json", "lib.mjs", "styles.mjs", "studio.mjs", "tts.mjs", "voice.json"])
    copyFileSync(fileURLToPath(new URL(f, import.meta.url)), path.join(root, "studio", f));
  writeFileSync(path.join(root, "studio", "jobs", ".current"), "job");
  writeFileSync(path.join(dir, "request.md"), "# Job\n");
  const stateFile = path.join(dir, "state.json");
  writeFileSync(stateFile, JSON.stringify({ title: "Job", step: at(root, "2-script", "ceo"), inflight: null, revisions: {}, history: [] }));
  const recording = path.join(root, "my take 1.mp3");
  writeFileSync(recording, "ceo recording");
  const run = (script, ...args) => spawnSync(process.execPath, [path.join(root, "studio", script), ...args], {
    encoding: "utf8", env: { ...process.env, SPEECHIFY_API_KEY: "test", SPEECHIFY_API_URL: "http://127.0.0.1:9" }, // unreachable: never spends quota
  });
  return { root, dir, recording, run, state: () => JSON.parse(readFileSync(stateFile, "utf8")) };
}
function runAgent(root, verdict = "PASS") {
  const { agent, write } = next(root);
  guard(root, agent);
  for (const f of write) writeFileSync(path.join(root, f), `VERDICT: ${verdict}\n`);
  return done(root);
}
function toVoiceGate(root) { while (next(root).status === "SPAWN") runAgent(root); }

test("approving the script asks for the voice source before any voice agent can run", (t) => {
  const { root } = atScriptGate(t);
  assert.equal(approve(root).status, "ASK_VOICE_SOURCE");
  assert.throws(() => guard(root, "studio-voice-director"), /ASK_VOICE_SOURCE/);
});

test("choosing the API starts the voice stage", (t) => {
  const { root } = atScriptGate(t);
  approve(root);
  const n = setVoice(root, "api");
  assert.equal(n.agent, "studio-voice-director");
  assert.equal(n.voice, "api");
});

test("the CEO's own recording is copied into the job and named to the agents", (t) => {
  const { root, recording } = atScriptGate(t);
  approve(root);
  const n = setVoice(root, "own", recording);
  assert.equal(n.agent, "studio-sound-designer");
  assert.equal(n.voice, "own");
  assert.equal(n.audio, "studio/jobs/job/2b-voice/ceo-audio.mp3");
  assert.equal(readFileSync(path.join(root, n.audio), "utf8"), "ceo recording");
});

test("a choice without a usable recording is refused and keeps asking", (t) => {
  const { root } = atScriptGate(t);
  approve(root);
  const text = path.join(root, "notes.txt"), empty = path.join(root, "empty.wav");
  writeFileSync(text, "x");
  writeFileSync(empty, "");
  assert.throws(() => setVoice(root, "own"), /path/);
  assert.throws(() => setVoice(root, "own", path.join(root, "gone.wav")), /not found|empty/);
  assert.throws(() => setVoice(root, "own", empty), /not found|empty/);
  assert.throws(() => setVoice(root, "own", text), /audio file/);
  assert.throws(() => setVoice(root, "robot"), /api.*own/);
  assert.equal(next(root).status, "ASK_VOICE_SOURCE");
});

test("the choice can only be made in the voice stage, between agents", (t) => {
  const { root } = atScriptGate(t);
  assert.throws(() => setVoice(root, "api"), /voice stage/);
  approve(root);
  setVoice(root, "api");
  guard(root, "studio-voice-director");
  assert.throws(() => setVoice(root, "api"), /running/);
});

test("a reviewer's REVISE keeps the choice", (t) => {
  const { root } = atScriptGate(t);
  approve(root);
  setVoice(root, "api");
  runAgent(root);
  runAgent(root);
  const n = runAgent(root, "REVISE");
  assert.equal(n.agent, "studio-voice-director");
  assert.equal(n.voice, "api");
});

test("changing the choice during the stage starts the stage again", (t) => {
  const { root, recording } = atScriptGate(t);
  approve(root);
  setVoice(root, "api");
  runAgent(root);
  assert.equal(next(root).agent, "studio-sound-designer");
  assert.equal(setVoice(root, "own", recording).agent, "studio-sound-designer");
  assert.equal(setVoice(root, "api").agent, "studio-voice-director");
});

test("with the CEO's recording the sound designer saves the words, also after a REVISE", (t) => {
  const { root, dir, recording } = atScriptGate(t);
  approve(root);
  const lines = "studio/jobs/job/2b-voice/voice-lines.txt";
  assert.ok(setVoice(root, "own", recording).write.includes(lines));
  const { agent, write } = next(root);
  guard(root, agent);
  for (const f of write.filter((f) => f !== lines)) writeFileSync(path.join(root, f), "x");
  assert.throws(() => done(root), /voice-lines\.txt/);
  writeFileSync(path.join(dir, "2b-voice", "voice-lines.txt"), "Hello.");
  assert.equal(done(root).agent, "studio-senior-editor");
  const again = runAgent(root, "REVISE");
  assert.equal(again.agent, "studio-sound-designer");
  assert.ok(again.write.includes(lines));
});

test("a replacement recording can be the copy already in the job", (t) => {
  const { root, recording } = atScriptGate(t);
  approve(root);
  const { audio } = setVoice(root, "own", recording);
  setVoice(root, "own", path.join(root, audio));
  assert.equal(readFileSync(path.join(root, audio), "utf8"), "ceo recording");
});

test("a CEO rejection of the voice or the script asks again", (t) => {
  for (const stage of [undefined, "2-script"]) {
    const { root } = atScriptGate(t);
    approve(root);
    setVoice(root, "api");
    toVoiceGate(root);
    assert.equal(next(root).status, "WAIT_FOR_CEO");
    reject(root, "Not right", stage);
    if (stage) {
      mkdirSync(path.join(root, "studio/jobs/job/2-script"), { recursive: true });
      toVoiceGate(root);
      approve(root);
    }
    assert.equal(next(root).status, "ASK_VOICE_SOURCE");
  }
});

test("a job already past the voice stage is not asked", (t) => {
  const { root, dir, state } = atScriptGate(t);
  writeFileSync(path.join(dir, "state.json"), JSON.stringify({ ...state(), step: at(root, "3-storyboard", "owner"), look: "new" }));
  assert.equal(next(root).agent, "studio-storyboard-artist");
});

test("Speechify is refused before the choice and when the CEO supplied the audio", (t) => {
  const { root, dir, recording, run } = atScriptGate(t);
  writeFileSync(path.join(dir, "2b-voice", "voice-lines.txt"), "Hello.");
  approve(root);
  assert.match(run("tts.mjs").stderr, /CEO has not chosen/);
  setVoice(root, "own", recording);
  assert.match(run("tts.mjs", "--force").stderr, /own recording/);
  setVoice(root, "api");
  assert.match(run("tts.mjs").stderr, /fetch failed/); // reached the (unreachable) API
});

test("the command takes a file path with spaces", (t) => {
  const { root, recording, run } = atScriptGate(t);
  approve(root);
  const r = run("studio.mjs", "voice", "own", recording);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).voice, "own");
});
