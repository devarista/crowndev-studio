// V2 is an opt-in pipeline: 7 agent runs, 3 CEO gates, deterministic steps in between.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approve, completeRun, done, failRun, guard, newJob, next, reject, reopen, setStyle, setVoice, steps } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

function studio(t, opt = { version: "v2" }) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-v2-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio", "jobs"), { recursive: true });
  for (const f of ["pipeline.json", "pipeline-v2.json"]) cpSync(path.join(here, f), path.join(root, "studio", f));
  cpSync(path.join(here, "presets"), path.join(root, "studio", "presets"), { recursive: true });
  mkdirSync(path.join(root, "studio", "styles", "flat-industrial-2d"), { recursive: true });
  mkdirSync(path.join(root, "studio", "styles", "paper-invert"), { recursive: true });
  newJob(root, "V2 test", "", opt);
  return root;
}
const abs = (root, file) => path.join(root, next(root).folder, file);
const put = (root, file, text = "content") => {
  const p = abs(root, file);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, text);
};
const CLAIMS = JSON.stringify({ claims: [{ id: "F1", text: "A fact", url: "https://example.org/a", checked: "2027-01-01" }] });
const STORY = JSON.stringify({
  style: "flat-industrial-2d", presetVersion: "1.1.0",
  scenes: [{ id: "shot-01", template: "hook", start: 0, end: 4, camera: "hold", data: { lines: ["Two tools,", "one job"] }, claims: ["F1"] }],
});
const OUT = {
  "2-script/script.md": "# script", "2-script/claims.json": CLAIMS, "2-script/voice-lines.txt": "Two tools, one job.",
  "2b-voice/voice.json": JSON.stringify({ seconds: 4, words: [] }),
  "3-storyboard/storyboard.json": STORY, "3-storyboard/assembly.md": "resolved",
  "7-delivery/packaging.md": "packaging", "7-delivery/thumbnail.png": "png",
};
// Runs the agent step that `next` names, writing what it asks for.
function agent(root, verdict = "PASS", extra = "") {
  const n = next(root);
  guard(root, n.agent);
  for (const o of n.write) {
    const rel = o.slice(n.folder.length + 1);
    put(root, rel, rel.startsWith("reviews/") ? `VERDICT: ${verdict}\n${extra}` : OUT[rel] ?? "content");
  }
  return done(root);
}
const script = (root) => {
  const n = next(root);
  for (const o of n.write) {
    const rel = o.slice(n.folder.length + 1);
    put(root, rel, OUT[rel]);
  }
  return completeRun(root);
};
const toVoice = (root) => { agent(root); agent(root); approve(root); return setVoice(root, "api"); };
const toStyle = (root) => { toVoice(root); script(root); return setStyle(root, "saved", "flat-industrial-2d"); };
const toPost = (root) => { toStyle(root); agent(root); agent(root); script(root); agent(root); approve(root); script(root); return script(root); };

test("the normal path is 7 agent runs and 3 CEO gates", (t) => {
  const root = studio(t);
  const all = steps(root, "v2");
  assert.equal(all.filter((s) => s.kind === "owner" || s.kind === "review").length, 7);
  assert.equal(all.filter((s) => s.kind === "ceo").length, 3);
  assert.deepEqual(all.filter((s) => s.kind === "run").map((s) => s.role), ["voice", "preview", "render", "post", "delivery"]);
});

test("a job without the opt-in still runs V1", (t) => {
  const root = studio(t, {});
  assert.equal(next(root).agent, "studio-researcher");
});

test("a whole V2 job runs to delivery in order", (t) => {
  const root = studio(t);
  assert.equal(next(root).agent, "studio-scriptwriter");
  assert.equal(next(root).instructions, "studio/v2/roles/scriptwriter.md");
  assert.equal(agent(root).agent, "studio-fact-checker");
  assert.equal(agent(root).status, "WAIT_FOR_CEO");
  assert.equal(approve(root).status, "ASK_VOICE_SOURCE");
  assert.deepEqual([setVoice(root, "api").status, next(root).run], ["RUN_STEP", "voice"]);
  assert.equal(script(root).status, "ASK_STYLE");
  assert.equal(setStyle(root, "saved", "flat-industrial-2d").agent, "studio-storyboard-artist");
  assert.equal(agent(root).agent, "studio-motion-designer");
  assert.equal(agent(root).run, "preview");
  assert.equal(script(root).agent, "studio-art-director");
  assert.equal(agent(root).status, "WAIT_FOR_CEO");
  assert.equal(approve(root).run, "render");
  assert.equal(script(root).run, "post");
  assert.equal(script(root).agent, "studio-senior-editor");
  assert.equal(agent(root).status, "WAIT_FOR_CEO");
  assert.equal(approve(root).agent, "studio-packaging-designer");
  assert.equal(agent(root).run, "delivery");
  assert.equal(script(root).status, "DELIVERED");
});

test("a deterministic step cannot be skipped, spawned over or closed without its files", (t) => {
  const root = studio(t);
  toVoice(root);
  assert.throws(() => guard(root, "studio-storyboard-artist"), /RUN_STEP/);
  assert.throws(() => done(root), /no agent step/i);
  assert.throws(() => completeRun(root), /Missing or empty output: 2b-voice\/voice\.wav/);
});

test("storyboard, claims and script are validated before the step closes", (t) => {
  const root = studio(t);
  const n = next(root);
  guard(root, n.agent);
  put(root, "2-script/script.md");
  put(root, "2-script/voice-lines.txt");
  put(root, "2-script/claims.json", JSON.stringify({ claims: [{ id: "F1", text: "x", url: "memory" }] }));
  assert.throws(() => done(root), /F1.*url/);
  assert.equal(next(root).status, "RUNNING");
});

test("a V2 style without an approved renderer is refused, and no new looks", (t) => {
  const root = studio(t);
  toVoice(root);
  script(root);
  assert.throws(() => setStyle(root, "saved", "paper-invert"), /V1/);
  assert.throws(() => setStyle(root, "new", "a neon look"), /V1/);
});

test("a REVISE needs issue lines with an id, severity, expected result and evidence", (t) => {
  const root = studio(t);
  agent(root);
  assert.throws(() => agent(root, "REVISE", "1. it is bad"), /\[ID\]/);
});

test("a final-cut REVISE goes back to the stage it names, and gates run again", (t) => {
  const root = studio(t);
  toPost(root);
  const back = agent(root, "REVISE", "BACK: 3-storyboard\n- [C1] (high) shot-01: cut off | expected: whole word | evidence: qa/f0030.png");
  assert.equal(back.agent, "studio-storyboard-artist");
});

test("a final-cut REVISE that names no stage goes to the CEO", (t) => {
  const root = studio(t);
  toPost(root);
  const out = agent(root, "REVISE", "- [C1] (high) shot-01: cut off | expected: whole word | evidence: qa/f0030.png");
  assert.equal(out.status, "ESCALATE_TO_CEO");
});

test("a failed check sends the stage back to its owner with the reason written down", (t) => {
  const root = studio(t);
  toStyle(root);
  agent(root);
  agent(root);
  const out = failRun(root, ["[S1] (high) shot-01: ends after the voice | expected: end <= 3s | evidence: voice.json"]);
  assert.equal(out.agent, "studio-storyboard-artist");
  assert.match(readFileSync(abs(root, "reviews/3-storyboard--checks.md"), "utf8"), /S1/);
});

test("an approved artifact that changed afterwards blocks the job until it is reopened", (t) => {
  const root = studio(t);
  agent(root);
  agent(root);
  approve(root);
  put(root, "2-script/voice-lines.txt", "Different words.");
  assert.equal(next(root).status, "CHANGED_AFTER_APPROVAL");
  assert.deepEqual(next(root).changed, ["2-script/voice-lines.txt"]);
  assert.throws(() => setVoice(root, "api"));
  assert.throws(() => guard(root, "studio-storyboard-artist"), /CHANGED_AFTER_APPROVAL/);
  const again = reopen(root, "2-script", "fix a word");
  assert.equal(again.agent, "studio-scriptwriter");
});

test("a CEO rejection at the second gate can go back to the voice and asks for the source again", (t) => {
  const root = studio(t);
  toStyle(root);
  agent(root);
  agent(root);
  script(root);
  agent(root);
  assert.equal(reject(root, "voice too flat", "2b-voice").status, "ASK_VOICE_SOURCE");
});
