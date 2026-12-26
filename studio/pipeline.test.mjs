import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approve, cancel, done, guard, newJob, next, reject, release, setVoice, unblock } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PIPELINE = {
  maxRevisions: 2,
  stages: [
    { id: "1-brief", name: "Brief", owners: [{ role: "producer", outputs: ["1-brief/brief.md", "1-brief/quote.md"] }], reviewers: ["creative-director"], ceoGate: "Scope agreed" },
    { id: "2-script", name: "Script", owners: [{ role: "scriptwriter", outputs: ["2-script/script.md"] }], reviewers: [] },
  ],
};

// A throwaway studio, so no real job is ever touched.
function studio(t, { job = true } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-pipeline-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio", "jobs"), { recursive: true });
  writeFileSync(path.join(root, "studio", "pipeline.json"), JSON.stringify(PIPELINE));
  if (job) newJob(root, "Pipeline test");
  return root;
}
const write = (root, file, text = "content") => writeFileSync(path.join(root, next(root).folder, file), text);
function age(root, ...files) {
  const hourAgo = Date.now() / 1000 - 3600;
  for (const f of files) utimesSync(path.join(root, next(root).folder, f), hourAgo, hourAgo);
}
function owner(root) {
  guard(root, "studio-producer");
  write(root, "1-brief/brief.md");
  write(root, "1-brief/quote.md");
  return done(root);
}
function review(root, verdict) {
  guard(root, "studio-creative-director");
  write(root, "reviews/1-brief--creative-director.md", `VERDICT: ${verdict}\n1. Finding`);
  return done(root);
}
function toGate(root) { owner(root); return review(root, "PASS"); }

// --- Stale outputs ---

test("a redone step is refused while one of its outputs is left from the earlier round", (t) => {
  const root = studio(t);
  owner(root);
  review(root, "REVISE");
  age(root, "1-brief/brief.md", "1-brief/quote.md");
  guard(root, "studio-producer");
  write(root, "1-brief/brief.md", "new brief");

  assert.throws(() => done(root), (e) => /1-brief\/quote\.md/.test(e.message) && !/1-brief\/brief\.md/.test(e.message));
  assert.equal(next(root).status, "RUNNING");

  write(root, "1-brief/quote.md", "new quote");
  assert.equal(done(root).agent, "studio-creative-director");
});

test("a review left from the earlier round does not count as a new verdict", (t) => {
  const root = studio(t);
  owner(root);
  review(root, "REVISE");
  owner(root);
  age(root, "reviews/1-brief--creative-director.md");
  guard(root, "studio-creative-director");
  assert.throws(() => done(root), /1-brief--creative-director\.md/);
  assert.equal(next(root).status, "RUNNING");
});

test("a step closes only with every output present and not empty", (t) => {
  const root = studio(t);
  guard(root, "studio-producer");
  write(root, "1-brief/brief.md");
  assert.throws(() => done(root), /Missing or empty output: 1-brief\/quote\.md/);
  write(root, "1-brief/quote.md", "");
  assert.throws(() => done(root), /Missing or empty output: 1-brief\/quote\.md/);
});

test("a step cannot be closed when its agent was never started", (t) => {
  const root = studio(t);
  write(root, "1-brief/brief.md");
  write(root, "1-brief/quote.md");
  assert.throws(() => done(root), /never spawned/);
});

test("reusing unchanged voice audio still counts as output of the voice step", (t) => {
  const root = studio(t, { job: false });
  const outputs = ["2b-voice/voice.wav", "2b-voice/voice.json"];
  writeFileSync(path.join(root, "studio", "pipeline.json"), JSON.stringify({
    maxRevisions: 2,
    stages: [{ id: "2b-voice", name: "Voice direction and Voice-over", owners: [{ role: "sound-designer", outputs }], reviewers: ["senior-editor"] }],
  }));
  for (const f of ["lib.mjs", "styles.mjs", "tts.mjs"]) cpSync(path.join(here, f), path.join(root, "studio", f));
  newJob(root, "Voice test");
  setVoice(root, "api");
  const config = '{"voice_id":"test"}';
  writeFileSync(path.join(root, "studio", "voice.json"), config);
  write(root, "2b-voice/voice-lines.txt", "Hello.");
  write(root, "2b-voice/voice.wav", "approved audio");
  write(root, "2b-voice/voice.json", JSON.stringify({ hash: createHash("sha256").update("Hello." + config).digest("hex") }));
  age(root, ...outputs);
  guard(root, "studio-sound-designer");

  // The unreachable address makes sure a broken cache check can never spend quota.
  const env = { ...process.env, SPEECHIFY_API_KEY: "test", SPEECHIFY_API_URL: "http://127.0.0.1:9" };
  const r = spawnSync(process.execPath, [path.join(root, "studio", "tts.mjs")], { env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(path.join(root, next(root).folder, "2b-voice/voice.wav"), "utf8"), "approved audio");
  assert.equal(done(root).agent, "studio-senior-editor");
});

// --- Reviews, the CEO gate and the revision limit ---

test("a review without a verdict line is refused", (t) => {
  const root = studio(t);
  owner(root);
  guard(root, "studio-creative-director");
  write(root, "reviews/1-brief--creative-director.md", "Looks good to me");
  assert.throws(() => done(root), /VERDICT/);
});

test("agents cannot start or close anything while the CEO gate waits", (t) => {
  const root = studio(t);
  assert.equal(toGate(root).status, "WAIT_FOR_CEO");
  assert.throws(() => guard(root, "studio-scriptwriter"), /WAIT_FOR_CEO/);
  assert.throws(() => done(root), /no agent step/);
  assert.equal(approve(root).agent, "studio-scriptwriter");
});

test("a CEO rejection records the reason and repeats the owner and the review", (t) => {
  const root = studio(t);
  toGate(root);
  assert.equal(reject(root, "Price is too high").agent, "studio-producer");
  assert.match(readFileSync(path.join(root, next(root).folder, "reviews/1-brief--ceo.md"), "utf8"), /Price is too high/);
  assert.equal(owner(root).agent, "studio-creative-director");
  assert.equal(review(root, "PASS").status, "WAIT_FOR_CEO");
});

test("a CEO rejection needs a reason", (t) => {
  const root = studio(t);
  toGate(root);
  assert.throws(() => reject(root, ""), /reason/);
  assert.equal(next(root).status, "WAIT_FOR_CEO");
});

test("approve and reject are refused when no gate is waiting", (t) => {
  const root = studio(t);
  assert.throws(() => approve(root), /Nothing is waiting/);
  assert.throws(() => reject(root, "No"), /Nothing is waiting/);
  assert.equal(next(root).agent, "studio-producer");
});

test("passing the revision limit stops the stage until the CEO unblocks it", (t) => {
  const root = studio(t);
  for (let round = 1; round <= 2; round++) {
    owner(root);
    assert.equal(review(root, "REVISE").status, "SPAWN", `round ${round} is within the limit`);
  }
  owner(root);
  assert.equal(review(root, "REVISE").status, "ESCALATE_TO_CEO");
  assert.throws(() => guard(root, "studio-producer"), /ESCALATE_TO_CEO/);

  assert.equal(unblock(root, "Keep it short").agent, "studio-producer");
  owner(root);
  assert.equal(review(root, "REVISE").status, "SPAWN", "the count restarts after an unblock");
});

test("CEO rejections count toward the same revision limit as reviews", (t) => {
  const root = studio(t);
  owner(root);
  review(root, "REVISE");
  toGate(root);
  assert.equal(reject(root, "Again").status, "SPAWN");
  toGate(root);
  assert.equal(reject(root, "Still wrong").status, "ESCALATE_TO_CEO");
});

test("each review round is kept as its own file", (t) => {
  const root = studio(t);
  owner(root);
  review(root, "REVISE");
  toGate(root);
  const reviews = path.join(root, next(root).folder, "reviews");
  assert.match(readFileSync(path.join(reviews, "1-brief--creative-director.round1.md"), "utf8"), /REVISE/);
  assert.match(readFileSync(path.join(reviews, "1-brief--creative-director.round2.md"), "utf8"), /PASS/);
});

// --- Claude hook, run as Claude Code runs it: JSON on stdin, exit code 2 blocks ---

function hookStudio(t, options) {
  const root = studio(t, options);
  for (const f of ["lib.mjs", "styles.mjs", "hooks/claude-guard.mjs"]) cpSync(path.join(here, f), path.join(root, "studio", f));
  return root;
}
function hook(root, input) {
  const stdin = typeof input === "string" ? input : JSON.stringify({ tool_name: "Task", tool_input: input });
  const r = spawnSync(process.execPath, [path.join(root, "studio", "hooks", "claude-guard.mjs")], { input: stdin, encoding: "utf8" });
  return { code: r.status, message: r.stderr };
}

test("the Claude hook starts the next agent once and blocks a second start", (t) => {
  const root = hookStudio(t);
  assert.equal(hook(root, { subagent_type: "studio-producer" }).code, 0);
  assert.equal(next(root).status, "RUNNING");
  const second = hook(root, { subagent_type: "studio-producer" });
  assert.equal(second.code, 2);
  assert.match(second.message, /already running/);
  release(root);
  assert.equal(hook(root, { subagent_type: "studio-producer" }).code, 0);
});

test("the Claude hook blocks other agents and background starts during a job", (t) => {
  const root = hookStudio(t);
  for (const [input, message] of [
    [{ subagent_type: "studio-scriptwriter" }, /Wrong agent/],
    [{ subagent_type: "general-purpose" }, /Wrong agent/],
    [{ subagent_type: "studio-producer", run_in_background: true }, /Background/],
  ]) {
    const r = hook(root, input);
    assert.equal(r.code, 2);
    assert.match(r.message, message);
  }
  assert.equal(next(root).status, "SPAWN");
});

test("the Claude hook blocks every agent at a CEO gate", (t) => {
  const root = hookStudio(t);
  toGate(root);
  assert.equal(hook(root, { subagent_type: "studio-scriptwriter" }).code, 2);
});

test("without an open job the Claude hook blocks only studio agents", (t) => {
  const root = hookStudio(t, { job: false });
  assert.equal(hook(root, { subagent_type: "studio-producer" }).code, 2);
  assert.equal(hook(root, { subagent_type: "general-purpose" }).code, 0);
  assert.ok(!existsSync(path.join(root, "studio", "jobs", ".current")));

  newJob(root, "Cancelled");
  cancel(root);
  assert.equal(hook(root, { subagent_type: "studio-producer" }).code, 2);
  assert.equal(hook(root, { subagent_type: "general-purpose" }).code, 0);
});

test("the Claude hook blocks when its input cannot be read", (t) => {
  assert.equal(hook(hookStudio(t), "not json").code, 2);
});
