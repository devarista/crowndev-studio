import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { cancel, current, guard, newJob, next, park, resume } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PIPELINE = {
  maxRevisions: 2,
  stages: [{ id: "1-brief", name: "Brief", owners: [{ role: "producer", outputs: ["1-brief/brief.md"] }], reviewers: [], ceoGate: "Scope agreed" }],
};

// A throwaway studio, so no real job is ever touched.
function studio(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-park-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio", "jobs", "_incoming"), { recursive: true }); // not a job: has no state.json
  writeFileSync(path.join(root, "studio", "pipeline.json"), JSON.stringify(PIPELINE));
  return root;
}
const stateOf = (root, id) => JSON.parse(readFileSync(path.join(root, "studio", "jobs", id, "state.json"), "utf8"));

test("park sets the job aside so another can be opened, and resume brings it back at the same step", (t) => {
  const root = studio(t);
  const first = newJob(root, "First");
  assert.deepEqual(park(root), { status: "PARKED", job: first });
  assert.equal(current(root), null);

  const second = newJob(root, "Second");
  cancel(root);
  const back = resume(root);
  assert.equal(back.job, first);
  assert.equal(back.step, "1/2");
  assert.equal(current(root).id, first);
  assert.ok(!stateOf(root, first).parked);
  assert.ok(!stateOf(root, second).parked);
});

test("park is refused while an agent is running", (t) => {
  const root = studio(t);
  const id = newJob(root, "Busy");
  guard(root, "studio-producer");
  assert.throws(() => park(root), /studio-producer is running/);
  assert.equal(current(root).id, id);
});

test("park is refused for a cancelled job", (t) => {
  const root = studio(t);
  newJob(root, "Gone");
  cancel(root);
  assert.throws(() => park(root), /no open job/i);
});

test("resume is refused while another job is open", (t) => {
  const root = studio(t);
  newJob(root, "First");
  park(root);
  const second = newJob(root, "Second");
  assert.throws(() => resume(root), new RegExp(`${second} is still open`));
  assert.equal(current(root).id, second);
});

test("with several parked jobs, resume needs the job name", (t) => {
  const root = studio(t);
  const first = newJob(root, "First");
  park(root);
  const second = newJob(root, "Second");
  park(root);
  assert.throws(() => resume(root), new RegExp(`${first}.*${second}`));
  assert.throws(() => resume(root, "nope"), /not parked/);
  assert.equal(resume(root, second).job, second);
});

test("with nothing open, next names the parked jobs and studio agents stay blocked", (t) => {
  const root = studio(t);
  const id = newJob(root, "First");
  park(root);
  assert.throws(() => next(root), new RegExp(`Parked: ${id}`));
  assert.throws(() => guard(root, "studio-producer"), /No open studio job/);
});

test("park and resume work from the command line", (t) => {
  const root = studio(t);
  for (const f of ["studio.mjs", "lib.mjs", "styles.mjs"]) cpSync(path.join(here, f), path.join(root, "studio", f));
  const id = newJob(root, "First");
  const run = (...args) => spawnSync(process.execPath, [path.join(root, "studio", "studio.mjs"), ...args], { encoding: "utf8" });
  assert.equal(JSON.parse(run("park").stdout).status, "PARKED");
  assert.ok(!existsSync(path.join(root, "studio", "jobs", ".current")));
  assert.equal(JSON.parse(run("resume", id).stdout).job, id);
});
