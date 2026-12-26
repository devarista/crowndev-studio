import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approve, done, guard, next, reject, setStyle, steps } from "./lib.mjs";

const at = (root, stage, kind) => steps(root).findIndex((s) => s.stage === stage && s.kind === kind);

// A job of the real pipeline at any step; by default waiting at the voice gate, just before the storyboard.
function job(t, { stage = "2b-voice", kind = "ceo", request = "# Job\n\nRenderer: studio\n", ...state } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-style-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "studio", "jobs", "job");
  for (const d of ["reviews", "2b-voice", "3-storyboard"]) mkdirSync(path.join(dir, d), { recursive: true });
  for (const s of ["neon", "paper"]) mkdirSync(path.join(root, "studio", "styles", s), { recursive: true });
  for (const f of ["pipeline.json", "lib.mjs", "styles.mjs", "studio.mjs"])
    copyFileSync(fileURLToPath(new URL(f, import.meta.url)), path.join(root, "studio", f));
  writeFileSync(path.join(root, "studio", "jobs", ".current"), "job");
  writeFileSync(path.join(dir, "request.md"), request);
  writeFileSync(path.join(dir, "state.json"), JSON.stringify({ title: "Job", step: at(root, stage, kind), inflight: null, revisions: {}, history: [], voiceSource: { kind: "api" }, ...state }));
  const run = (...args) => spawnSync(process.execPath, [path.join(root, "studio", "studio.mjs"), ...args], { encoding: "utf8" });
  return { root, run, requestText: () => readFileSync(path.join(dir, "request.md"), "utf8") };
}
function runAgent(root, verdict = "PASS") {
  const { agent, write } = next(root);
  guard(root, agent);
  for (const f of write) writeFileSync(path.join(root, f), `VERDICT: ${verdict}\n`);
  return done(root);
}

test("the storyboard waits for the style, and the question lists the saved ones", (t) => {
  const { root } = job(t);
  const n = approve(root);
  assert.equal(n.status, "ASK_STYLE");
  assert.deepEqual(n.saved, ["neon", "paper"]);
  assert.throws(() => guard(root, "studio-storyboard-artist"), /ASK_STYLE/);
});

test("a saved style is written to the request and named to the agents", (t) => {
  const { root, requestText } = job(t);
  approve(root);
  const n = setStyle(root, "saved", "Neon");
  assert.equal(n.agent, "studio-storyboard-artist");
  assert.equal(n.style, "studio/styles/neon");
  assert.match(requestText(), /^Style: neon$/m);
});

test("a new style is written to the request in the CEO's words", (t) => {
  const { root, requestText } = job(t);
  approve(root);
  const n = setStyle(root, "new", "2D industrial, light theme, costs $& more");
  assert.equal(n.agent, "studio-storyboard-artist");
  assert.equal(n.style, undefined);
  assert.match(n.look, /CEO style/);
  assert.ok(requestText().includes("- 2D industrial, light theme, costs $& more\n"));
});

test("the CEO's own sentence that starts with Style: is kept", (t) => {
  const { root, requestText } = job(t, { request: "# Job\n\nStyle: 2D Modern style | industrial\nType: explanation\n" });
  approve(root);
  setStyle(root, "new", "Industrial");
  assert.match(requestText(), /^Style: 2D Modern style \| industrial$/m);
});

test("a style given early is not asked again", (t) => {
  const { root } = job(t, { stage: "0-research", kind: "owner", voiceSource: undefined });
  assert.equal(setStyle(root, "new", "Flat paper").agent, "studio-researcher");
  const early = job(t, { request: "# Job\n\nStyle: neon\n" });
  assert.equal(approve(early.root).agent, "studio-storyboard-artist");
});

test("a misspelled Style line in the request still asks", (t) => {
  const { root } = job(t, { request: "# Job\n\nStyle: neonn\n" });
  assert.equal(approve(root).status, "ASK_STYLE");
});

test("changing the answer replaces the old one and restarts the storyboard", (t) => {
  const { root, requestText } = job(t, { request: "# Job\n\nStyle: paper\n\n## CEO note 2026-01-01\nKeep me\n" });
  approve(root);
  setStyle(root, "new", "First idea");
  assert.doesNotMatch(requestText(), /^Style:/m);
  runAgent(root);
  assert.equal(next(root).agent, "studio-art-director");
  assert.equal(setStyle(root, "new", "Second idea").agent, "studio-storyboard-artist");
  assert.doesNotMatch(requestText(), /First idea/);
  setStyle(root, "saved", "neon");
  assert.doesNotMatch(requestText(), /Second idea|CEO style/);
  assert.match(requestText(), /Keep me/);
  assert.equal(requestText().match(/^Style:/gm).length, 1);
});

test("unusable answers are refused and keep asking", (t) => {
  const { root } = job(t);
  approve(root);
  assert.throws(() => setStyle(root, "saved", "gone"), /neon, paper/);
  assert.throws(() => setStyle(root, "saved", "../jobs"), /neon, paper/);
  assert.throws(() => setStyle(root, "saved"), /neon, paper/);
  assert.throws(() => setStyle(root, "new", "  "), /Describe/);
  assert.throws(() => setStyle(root, "neon"), /style saved.*style new/);
  assert.equal(next(root).status, "ASK_STYLE");
});

test("the style cannot change while an agent runs, at the look gate or later", (t) => {
  const { root } = job(t);
  approve(root);
  setStyle(root, "saved", "neon");
  guard(root, "studio-storyboard-artist");
  assert.throws(() => setStyle(root, "new", "Other"), /running/);
  for (const [stage, kind] of [["3-storyboard", "ceo"], ["3b-assets", "owner"]])
    assert.throws(() => setStyle(job(t, { stage, kind }).root, "new", "Other"), /reject/);
});

test("rejecting the look keeps the style and allows a new one", (t) => {
  const { root } = job(t);
  approve(root);
  setStyle(root, "saved", "neon");
  runAgent(root);
  runAgent(root);
  assert.equal(next(root).status, "WAIT_FOR_CEO");
  assert.equal(reject(root, "Too dark").agent, "studio-storyboard-artist");
  assert.match(setStyle(root, "new", "Light").look, /CEO style/);
});

test("a job that started its storyboard before this question existed is not asked", (t) => {
  assert.equal(reject(job(t, { stage: "3-storyboard" }).root, "Redo").agent, "studio-storyboard-artist");
  assert.equal(next(job(t, { stage: "3-storyboard", kind: "review" }).root).agent, "studio-art-director");
});

test("the command takes a description with spaces", (t) => {
  const { root, run } = job(t);
  approve(root);
  const r = run("style", "new", "2D industrial, light theme");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).agent, "studio-storyboard-artist");
});
