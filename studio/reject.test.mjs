import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { done, guard, next, reject, steps } from "./lib.mjs";

const STEPS = steps(fileURLToPath(new URL("..", import.meta.url)));
const FINAL_CUT_GATE = STEPS.findIndex((s) => s.stage === "6-post" && s.kind === "ceo");
const ANIMATION = STEPS.findIndex((s) => s.stage === "5-animation");

// A job waiting at a gate, with the state.json shape that jobs already on disk have.
function jobAt(t, step, revisions = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-reject-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "studio", "jobs", "old-job");
  mkdirSync(path.join(dir, "reviews"), { recursive: true });
  for (const f of ["pipeline.json", "lib.mjs", "styles.mjs", "studio.mjs"])
    copyFileSync(fileURLToPath(new URL(f, import.meta.url)), path.join(root, "studio", f));
  writeFileSync(path.join(root, "studio", "jobs", ".current"), "old-job");
  writeFileSync(path.join(dir, "request.md"), "# Old job\n");
  const stateFile = path.join(dir, "state.json");
  writeFileSync(stateFile, JSON.stringify({ title: "Old job", step, inflight: null, revisions, history: [] }));
  return {
    root,
    state: () => JSON.parse(readFileSync(stateFile, "utf8")),
    notes: (stage) => path.join(dir, "reviews", `${stage}--ceo.md`),
    cli: (...args) => spawnSync(process.execPath, [path.join(root, "studio", "studio.mjs"), ...args], { encoding: "utf8" }),
  };
}

// Plays the agent that `next` asks for, and returns its name.
function runAgent(root) {
  const { agent, write } = next(root);
  guard(root, agent);
  for (const f of write) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), "VERDICT: PASS\n");
  }
  done(root);
  return agent;
}

test("rejecting the final cut can send the job back to animation", (t) => {
  const job = jobAt(t, FINAL_CUT_GATE);
  const after = reject(job.root, "The camera barely moves", "5-animation");
  assert.equal(after.status, "SPAWN");
  assert.equal(after.agent, "studio-motion-designer");
  assert.equal(after.step, `${ANIMATION + 1}/${STEPS.length}`);
  assert.match(readFileSync(job.notes("5-animation"), "utf8"), /The camera barely moves/);
  assert.equal(existsSync(job.notes("6-post")), false);
  assert.deepEqual(job.state().revisions, { "5-animation": 1 });
});

test("every later step runs again before the CEO sees the gate again", (t) => {
  const { root } = jobAt(t, FINAL_CUT_GATE);
  reject(root, "The camera barely moves", "5-animation");
  const ran = [];
  while (next(root).status === "SPAWN") ran.push(runAgent(root));
  assert.deepEqual(ran, STEPS.slice(ANIMATION, FINAL_CUT_GATE).map((s) => `studio-${s.role}`));
  assert.equal(next(root).status, "WAIT_FOR_CEO");
  assert.equal(next(root).step, `${FINAL_CUT_GATE + 1}/${STEPS.length}`);
});

test("without a stage, a rejection redoes the stage at the gate", (t) => {
  const job = jobAt(t, FINAL_CUT_GATE);
  assert.equal(reject(job.root, "Too loud").agent, "studio-sound-designer");
  assert.match(readFileSync(job.notes("6-post"), "utf8"), /Too loud/);
  assert.deepEqual(job.state().revisions, { "6-post": 1 });
});

test("a stage that is unknown or later than the gate is refused and changes nothing", (t) => {
  const job = jobAt(t, FINAL_CUT_GATE);
  const before = job.state();
  assert.throws(() => reject(job.root, "Redo", "animation"), /5-animation/);
  assert.throws(() => reject(job.root, "Redo", "7-delivery"), /7-delivery/);
  assert.throws(() => reject(job.root, "", "5-animation"), /reason/);
  assert.deepEqual(job.state(), before);
  assert.equal(existsSync(job.notes("7-delivery")), false);
});

test("the revision limit counts against the stage being redone", (t) => {
  const { root } = jobAt(t, FINAL_CUT_GATE, { "5-animation": 3 });
  const after = reject(root, "Still flat", "5-animation");
  assert.equal(after.status, "ESCALATE_TO_CEO");
  assert.equal(after.stage, "Animation");
});

test("the command takes --stage before or after the reason", (t) => {
  for (const args of [["--stage", "5-animation", "Too flat"], ["Too flat", "--stage", "5-animation"]]) {
    const job = jobAt(t, FINAL_CUT_GATE);
    const run = job.cli("reject", ...args);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(JSON.parse(run.stdout).agent, "studio-motion-designer");
    assert.equal(readFileSync(job.notes("5-animation"), "utf8"), "\n- Too flat\n");
  }
});

test("the command refuses --stage with no stage id", (t) => {
  const job = jobAt(t, FINAL_CUT_GATE);
  const run = job.cli("reject", "Too flat", "--stage");
  assert.equal(run.status, 1);
  assert.match(run.stderr, /BLOCKED/);
  assert.equal(job.state().step, FINAL_CUT_GATE);
});
