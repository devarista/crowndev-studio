// State machine that enforces the pipeline: one step at a time, in order.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { rendererOf, savedStyles, styleOf, writeStyle } from "./styles.mjs";
import { createRequire } from "node:module";

// V2 code is loaded only for a V2 job, so V1 keeps working whatever happens to V2.
const v2 = () => createRequire(import.meta.url)("./v2/storyboard.mjs");
const checkOutputs = (...args) => v2().checkOutputs(...args);
const v2Ready = (...args) => v2().v2Ready(...args);

const CAPTION_STAGE = "5-animation"; // the only stage that puts captions in the picture
const VOICE_STAGE = "2b-voice"; // starts only after the CEO chose where the voice comes from
const TTS_ROLE = "voice-director"; // prepares text for Speechify; not needed when the CEO recorded the voice
const STYLE_STAGE = "3-storyboard"; // starts only after the CEO chose the look
const AUDIO_TYPES = [".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".opus"];
const studio = (root) => path.join(root, "studio");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));
// A job runs V1 unless it was opened with the V2 opt-in, so older jobs keep working as they are.
export const pipeline = (root, version) => readJson(path.join(studio(root), version === "v2" ? "pipeline-v2.json" : "pipeline.json"));

export function steps(root, version) {
  const out = [];
  for (const s of pipeline(root, version).stages) {
    for (const o of s.owners) out.push({ stage: s.id, name: s.name, kind: "owner", role: o.role, outputs: o.outputs });
    if (s.run) out.push({ stage: s.id, name: s.name, kind: "run", role: s.run.step, outputs: s.run.outputs });
    for (const r of s.reviewers) out.push({ stage: s.id, name: s.name, kind: "review", role: r, outputs: [`reviews/${s.id}--${r}.md`] });
    if (s.ceoGate) out.push({ stage: s.id, name: s.name, kind: "ceo", role: "CEO", gate: s.ceoGate, approves: s.approves || [], outputs: [] });
  }
  return out;
}

// The first step of a stage for this job. With the CEO's own recording, the voice stage starts at the sound designer.
function stageStart(root, st, stage) {
  return steps(root, st.pipeline).findIndex((s) => s.stage === stage && !(st.voiceSource?.kind === "own" && s.role === TTS_ROLE));
}
// The sound designer then also saves the words, which the voice director would have written.
function outputsOf(st, s) {
  const lines = `${VOICE_STAGE}/voice-lines.txt`;
  return st.voiceSource?.kind === "own" && s.stage === VOICE_STAGE && s.kind === "owner" && !s.outputs.includes(lines) ? [lines, ...s.outputs] : s.outputs;
}

export function jobDir(root, id) { return path.join(studio(root), "jobs", id); }
export function current(root) {
  const p = path.join(studio(root), "jobs", ".current");
  if (!fs.existsSync(p)) return null;
  const id = fs.readFileSync(p, "utf8").trim();
  return { id, dir: jobDir(root, id), state: readJson(path.join(jobDir(root, id), "state.json")) };
}
function save(job) { writeJson(path.join(job.dir, "state.json"), job.state); }
function log(job, msg) { job.state.history.push(`${new Date().toISOString()} ${msg}`); }
const parkedJobs = (root) => {
  const dir = path.join(studio(root), "jobs");
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((id) => {
    const p = path.join(dir, id, "state.json");
    return fs.existsSync(p) && readJson(p).parked;
  }).sort() : [];
};
function need(root) {
  const j = current(root);
  if (j) return j;
  const parked = parkedJobs(root);
  throw new Error(parked.length ? `No open job. Parked: ${parked.join(", ")} (resume <job>), or run: new "<title>"` : 'No job yet. Run: new "<title>"');
}
const isOpen = (root, job) => Boolean(job) && !job.state.cancelled && job.state.step < steps(root, job.state.pipeline).length;

// --- approvals: what the CEO approved is remembered by content, so a later change cannot slip through ---
const hashFile = (p) => (fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : "missing");
const changedSinceApproval = (job) => Object.values(job.state.approvals || {}).flatMap((files) =>
  Object.entries(files).filter(([f, h]) => hashFile(path.join(job.dir, f)) !== h).map(([f]) => f));
function assertUnchanged(job) {
  const changed = changedSinceApproval(job);
  if (changed.length) throw new Error(`CHANGED_AFTER_APPROVAL: ${changed.join(", ")}. Run: reopen <stage> "<why>"`);
}
function clearApprovals(root, st, stage) {
  const order = pipeline(root, st.pipeline).stages.map((x) => x.id);
  for (const id of Object.keys(st.approvals || {})) if (order.indexOf(id) >= order.indexOf(stage)) delete st.approvals[id];
}

// Sets the open job aside, with its place in the pipeline kept, so another job can run.
export function park(root) {
  const job = current(root);
  if (!isOpen(root, job)) throw new Error("There is no open job to park.");
  if (job.state.inflight) throw new Error(`${job.state.inflight.agent} is running. Let it finish and run: done (or release if it stopped).`);
  job.state.parked = true; log(job, "parked"); save(job);
  fs.rmSync(path.join(studio(root), "jobs", ".current"));
  return { status: "PARKED", job: job.id };
}

export function resume(root, id) {
  const active = current(root);
  if (isOpen(root, active)) throw new Error(`Job ${active.id} is still open. Finish it, park it or cancel it first.`);
  const parked = parkedJobs(root);
  if (!parked.length) throw new Error("No parked job.");
  if (!id && parked.length > 1) throw new Error(`Several jobs are parked: ${parked.join(", ")}. Run: resume <job>`);
  const pick = id || parked[0];
  if (!parked.includes(pick)) throw new Error(`Job ${pick} is not parked. Parked: ${parked.join(", ")}`);
  const dir = jobDir(root, pick), job = { id: pick, dir, state: readJson(path.join(dir, "state.json")) };
  delete job.state.parked; log(job, "resumed"); save(job);
  fs.writeFileSync(path.join(studio(root), "jobs", ".current"), pick);
  return next(root);
}

export function newJob(root, title, request = "", { version } = {}) {
  const active = current(root);
  if (isOpen(root, active))
    throw new Error(`Job ${active.id} is still open. Finish it or run: park or cancel`);
  const id = `${new Date().toISOString().slice(0, 10)}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "job"}`;
  const dir = jobDir(root, id);
  if (fs.existsSync(dir)) throw new Error(`Job ${id} already exists`);
  const folders = [...pipeline(root, version).stages.map((s) => s.id), ...(version === "v2" ? ["3b-assets", "4-animatic"] : [])];
  for (const f of folders) fs.mkdirSync(path.join(dir, f), { recursive: true });
  fs.mkdirSync(path.join(dir, "reviews"), { recursive: true });
  fs.writeFileSync(path.join(dir, "request.md"), `# ${title}\n\nRenderer: studio\n\n${request}\n`);
  writeJson(path.join(dir, "state.json"), { title, ...(version === "v2" && { pipeline: "v2" }), step: 0, inflight: null, revisions: {}, history: [] });
  fs.writeFileSync(path.join(studio(root), "jobs", ".current"), id);
  return id;
}

export function next(root) {
  const job = need(root), st = job.state, all = steps(root, st.pipeline), v2 = st.pipeline === "v2";
  if (st.cancelled) return { status: "CANCELLED", job: job.id };
  if (st.step >= all.length) return { status: "DELIVERED", job: job.id };
  const s = all[st.step];
  const base = { job: job.id, folder: `studio/jobs/${job.id}`, step: `${st.step + 1}/${all.length}`, stage: s.name };
  if (st.blocked) return { ...base, status: "ESCALATE_TO_CEO", reason: st.blocked };
  const changed = changedSinceApproval(job);
  if (changed.length) return { ...base, status: "CHANGED_AFTER_APPROVAL", changed, answers: ['reopen <stage> "<why>"'] };
  if (s.kind === "ceo") return { ...base, status: "WAIT_FOR_CEO", gate: s.gate };
  const voice = st.voiceSource;
  if (s.stage === VOICE_STAGE && !voice && !st.inflight)
    return { ...base, status: "ASK_VOICE_SOURCE", question: "Will you provide the voice-over audio, or should the studio make it with the Speechify API?",
      answers: ["voice own <audio file>", "voice api"] };
  const style = styleOf(root, job.dir);
  // Asked once, before the first storyboard. A saved style named in the request is already an answer.
  const unusable = v2 && s.stage === STYLE_STAGE && (!style?.exists || !v2Ready(root, style.name));
  if (!st.inflight && (unusable || (s.stage === STYLE_STAGE && s === all.find((x) => x.stage === STYLE_STAGE) && !st.look && !style?.exists && !st.revisions[STYLE_STAGE])))
    return { ...base, status: "ASK_STYLE", question: "Which style should this video have: a saved one, or a new one? For a new one: 2D or 3D, light or dark theme, brand colours or others?",
      saved: v2 ? savedStyles(root).filter((n) => v2Ready(root, n)) : savedStyles(root), answers: v2 ? ["style saved <name>"] : ["style saved <name>", 'style new "<description>"'] };
  return { ...base, ...(style && { style: style.exists ? style.folder : `UNKNOWN STYLE ${style.name}` }),
    ...(st.look === "new" && { look: "new: see \"CEO style\" in request.md" }),
    renderer: rendererOf(root, job.dir), captions: CAPTION_STAGE,
    ...(voice && { voice: voice.kind, ...(voice.file && { audio: `studio/jobs/${job.id}/${voice.file}` }) }),
    ...(s.kind === "run"
      ? { status: "RUN_STEP", run: s.role, task: "run", command: "node studio/studio.mjs run" }
      : { status: st.inflight ? "RUNNING" : "SPAWN", agent: `studio-${s.role}`, task: s.kind, ...(v2 && { instructions: `studio/v2/roles/${s.role}.md` }) }),
    write: outputsOf(st, s).map((o) => `studio/jobs/${job.id}/${o}`) };
}

// Called by the Claude hook and the opencode plugin before any subagent starts.
export function guard(root, agent, background = false) {
  const job = current(root);
  if (!isOpen(root, job)) {
    if (String(agent).startsWith("studio-")) throw new Error("No open studio job, so studio agents cannot run.");
    return;
  }
  const n = next(root);
  if (background) throw new Error("Background agents are not allowed: the pipeline runs one step at a time.");
  if (n.status === "RUNNING") throw new Error(`${n.agent} is already running. No parallel agents. (If it crashed: release)`);
  if (n.status !== "SPAWN") throw new Error(`Cannot spawn now: ${n.status}`);
  if (agent !== n.agent) throw new Error(`Wrong agent. The only allowed next agent is ${n.agent}.`);
  job.state.inflight = { agent, since: Date.now() };
  log(job, `start ${agent} (${n.stage})`);
  save(job);
}

export function done(root) {
  const job = need(root), st = job.state, s = steps(root, st.pipeline)[st.step];
  if (!s || s.kind === "ceo" || s.kind === "run") throw new Error("There is no agent step to close.");
  assertUnchanged(job);
  if (!st.inflight) throw new Error(`studio-${s.role} was never spawned (or the guard hook is off). Steps cannot be skipped.`);
  const outputs = outputsOf(st, s);
  for (const o of outputs) {
    const f = path.join(job.dir, o);
    if (!fs.existsSync(f) || fs.statSync(f).size === 0) throw new Error(`Missing or empty output: ${o}`);
  }
  if (st.pipeline === "v2" && s.kind === "owner") checkOutputs(root, job.dir, outputs);
  const stale = outputs.filter((o) => fs.statSync(path.join(job.dir, o)).mtimeMs < st.inflight.since - 2000);
  if (stale.length) throw new Error(`Not updated during this step: ${stale.join(", ")}. Check each one and save it again, even if it needs no change.`);
  if (s.kind === "review") {
    const file = path.join(job.dir, s.outputs[0]);
    const text = fs.readFileSync(file, "utf8");
    const m = text.match(/^\s*VERDICT:\s*(PASS|REVISE)\b/);
    if (!m) throw new Error("The review must start with 'VERDICT: PASS' or 'VERDICT: REVISE'.");
    const round = st.revisions[s.stage] || 0;
    fs.copyFileSync(file, file.replace(/\.md$/, `.round${round + 1}.md`));
    // "FROM: <owner>" right under the verdict: that owner and the ones after it redo, the earlier ones do not.
    const from = text.match(/^\s*VERDICT:[^\n]*\n\s*FROM:[ \t]*(?:studio-)?([a-z0-9-]+)/)?.[1];
    if (m[1] === "REVISE" && st.pipeline === "v2") {
      if (!/^- \[[A-Za-z0-9-]+\] \((high|medium|low)\) .+\| expected: .+\| evidence: .+$/m.test(text))
        throw new Error("A V2 REVISE needs one line per issue: - [ID] (high|medium|low) <shot or file>: <problem> | expected: <result> | evidence: <where>");
    }
    const back = st.pipeline === "v2" ? text.match(/^BACK:[ \t]*([a-z0-9-]+)\s*$/m)?.[1] : undefined;
    if (m[1] === "REVISE") return revise(root, job, s, `studio-${s.role} asked for changes`, from, back);
  }
  log(job, `done studio-${s.role}`);
  st.step++; st.inflight = null; save(job);
  return next(root);
}

function revise(root, job, s, why, from, back) {
  const st = job.state, all = steps(root, st.pipeline);
  st.revisions[s.stage] = (st.revisions[s.stage] || 0) + 1;
  // "BACK: <stage>" (V2) sends the work to an earlier stage; the rounds still count against the stage that found it.
  const order = pipeline(root, st.pipeline).stages.map((x) => x.id);
  const target = back && order.indexOf(back) >= 0 && order.indexOf(back) < order.indexOf(s.stage) ? back : s.stage;
  const start = stageStart(root, st, target);
  const named = all.findIndex((x, i) => i >= start && x.stage === target && x.kind === "owner" && x.role === from);
  st.inflight = null;
  // A stage with no owner would only rebuild the same files, so the CEO has to say which stage to redo.
  if (s.kind === "review" && target === s.stage && !all.some((x) => x.stage === target && x.kind === "owner")) st.blocked = `${s.name}: changes asked but no stage named. Use reopen <stage>. ${why}`;
  else {
    st.step = named < 0 ? start : named; // owners redo, then every reviewer again
    clearApprovals(root, st, target);
    if (st.revisions[s.stage] > pipeline(root, st.pipeline).maxRevisions) st.blocked = `${s.name}: revision limit passed. ${why}`;
  }
  log(job, `revise ${target}: ${why}`); save(job);
  return next(root);
}

export function note(root, message) { const job = need(root); log(job, message); save(job); }
// A deterministic step finished: every file it promises must be there.
export function completeRun(root) {
  const job = need(root), st = job.state, s = steps(root, st.pipeline)[st.step];
  if (s?.kind !== "run") throw new Error("There is no deterministic step to close.");
  assertUnchanged(job);
  for (const o of s.outputs) {
    const f = path.join(job.dir, o);
    if (!fs.existsSync(f) || fs.statSync(f).size === 0) throw new Error(`Missing or empty output: ${o}`);
  }
  log(job, `done run ${s.role}`);
  st.step++; save(job);
  return next(root);
}
// A check in a deterministic step failed: the owner of the stage gets the reasons.
export function failRun(root, issues) {
  const job = need(root), s = steps(root, job.state.pipeline)[job.state.step];
  if (s?.kind !== "run") throw new Error("There is no deterministic step to fail.");
  fs.writeFileSync(path.join(job.dir, "reviews", `${s.stage}--checks.md`), `VERDICT: REVISE\n${issues.map((i) => `- ${i}`).join("\n")}\n`);
  return revise(root, job, s, `the ${s.role} check failed`);
}
// The CEO takes the job back to an earlier stage, at any step. Approvals from that stage on are void.
export function reopen(root, stage, reason) {
  const job = need(root), st = job.state, all = steps(root, st.pipeline);
  if (st.inflight) throw new Error(`${st.inflight.agent} is running. Wait for it, or release it first.`);
  if (!reason) throw new Error("Give the reason so the owner can fix it.");
  const allowed = [...new Set(all.slice(0, st.step + 1).map((x) => x.stage))];
  if (!allowed.includes(stage)) throw new Error(`Cannot reopen "${stage}". Choose one of: ${allowed.join(", ")}`);
  fs.appendFileSync(path.join(job.dir, "reviews", `${stage}--ceo.md`), `\n- ${reason}\n`);
  const order = pipeline(root, st.pipeline).stages.map((x) => x.id);
  if (order.indexOf(stage) <= order.indexOf(VOICE_STAGE)) delete st.voiceSource;
  clearApprovals(root, st, stage);
  delete st.blocked;
  st.revisions[stage] = 0;
  st.step = stageStart(root, st, stage);
  log(job, `CEO reopened ${stage}: ${reason}`); save(job);
  return next(root);
}

export function approve(root) {
  const job = need(root), s = steps(root, job.state.pipeline)[job.state.step];
  if (!s || s.kind !== "ceo") throw new Error("Nothing is waiting for CEO approval.");
  assertUnchanged(job);
  if (s.approves.length) (job.state.approvals ??= {})[s.stage] = Object.fromEntries(s.approves.map((f) => [f, hashFile(path.join(job.dir, f))]));
  log(job, `CEO approved ${s.stage}`); job.state.step++; save(job);
  return next(root);
}
// `stage` names an earlier stage to redo. Everything after it runs again, gates included.
export function reject(root, reason, stage) {
  const job = need(root), all = steps(root, job.state.pipeline), s = all[job.state.step];
  if (!s || s.kind !== "ceo") throw new Error("Nothing is waiting for CEO approval.");
  if (!reason) throw new Error("Give the reason so the owner can fix it.");
  const allowed = all.slice(0, job.state.step);
  const target = stage === undefined ? s : allowed.find((x) => x.stage === stage);
  if (!target) throw new Error(`Cannot redo stage "${stage}" from this gate. Choose one of: ${[...new Set(allowed.map((x) => x.stage))].join(", ")}`);
  fs.appendFileSync(path.join(job.dir, "reviews", `${target.stage}--ceo.md`), `\n- ${reason}\n`);
  // The script or the voice changes, so the old choice (or recording) may no longer fit: ask again.
  const order = pipeline(root, job.state.pipeline).stages.map((x) => x.id);
  if (order.indexOf(target.stage) <= order.indexOf(VOICE_STAGE)) delete job.state.voiceSource;
  return revise(root, job, target, `CEO${target.stage === s.stage ? "" : ` at the ${s.stage} gate`}: ${reason}`);
}
// The CEO's answer to ASK_VOICE_SOURCE. A later change of mind starts the voice stage again.
export function setVoice(root, kind, file) {
  const job = need(root), st = job.state, s = steps(root, st.pipeline)[st.step];
  assertUnchanged(job);
  if (st.cancelled || st.blocked || s?.stage !== VOICE_STAGE || s.kind === "ceo")
    throw new Error("The voice source can only be chosen in the voice stage, after the script is approved. At the voice gate, use reject.");
  if (st.inflight) throw new Error(`${st.inflight.agent} is running. Wait for it, or release it first.`);
  if (kind !== "api" && kind !== "own") throw new Error("Choose: voice api, or voice own <audio file>");
  const source = { kind };
  if (kind === "own") {
    if (!file) throw new Error("Give the path of the CEO's audio file: voice own <audio file>");
    const ext = path.extname(file).toLowerCase();
    if (!AUDIO_TYPES.includes(ext)) throw new Error(`Not an audio file: ${file}. Use one of: ${AUDIO_TYPES.join(", ")}`);
    if (!fs.existsSync(file) || fs.statSync(file).size === 0) throw new Error(`Audio file not found or empty: ${file}`);
    source.file = `${VOICE_STAGE}/ceo-audio${ext}`;
    const target = path.join(job.dir, source.file);
    if (path.resolve(file) !== path.resolve(target)) fs.copyFileSync(file, target);
  }
  st.voiceSource = source;
  st.step = stageStart(root, st, VOICE_STAGE);
  log(job, `CEO chose voice source: ${kind}`); save(job);
  return next(root);
}
// The CEO's answer to ASK_STYLE. It can be given from the start; a change during the storyboard restarts that stage.
export function setStyle(root, kind, value = "") {
  const job = need(root), st = job.state, all = steps(root, st.pipeline), s = all[st.step];
  assertUnchanged(job);
  const first = all.findIndex((x) => x.stage === STYLE_STAGE);
  if (st.cancelled || st.blocked || !s || (st.step >= first && (s.stage !== STYLE_STAGE || s.kind === "ceo")))
    throw new Error("The style can only be chosen up to the storyboard. After that, use: reject --stage 3-storyboard \"<why>\", then choose.");
  if (st.inflight) throw new Error(`${st.inflight.agent} is running. Wait for it, or release it first.`);
  if (kind !== "saved" && kind !== "new") throw new Error('Choose: style saved <name>, or style new "<description>"');
  const text = value.trim().replace(/\s+/g, " ");
  if (kind === "saved" && !savedStyles(root).includes(text.toLowerCase())) throw new Error(`No saved style "${text}". Saved: ${savedStyles(root).join(", ") || "none"}`);
  if (!text) throw new Error('Describe the new look: style new "<description>"');
  if (st.pipeline === "v2" && (kind !== "saved" || !v2Ready(root, text.toLowerCase())))
    throw new Error(`V2 has no approved renderer for "${text}". Use a V2 style (studio/presets/registry.json) or open the job on V1.`);
  writeStyle(job.dir, kind, text);
  st.look = kind;
  st.step = Math.min(st.step, first);
  log(job, `CEO chose style: ${kind === "saved" ? text.toLowerCase() : "new"}`); save(job);
  return next(root);
}
export function unblock(root, guidance) {
  const job = need(root), s = steps(root, job.state.pipeline)[job.state.step];
  fs.appendFileSync(path.join(job.dir, "reviews", `${s.stage}--ceo.md`), `\n- ${guidance || "Continue."}\n`);
  delete job.state.blocked; job.state.revisions[s.stage] = 0; log(job, "CEO unblocked"); save(job);
  return next(root);
}
export function release(root) { const job = need(root); job.state.inflight = null; log(job, "released"); save(job); return next(root); }
export function cancel(root) { const job = need(root); job.state.cancelled = true; job.state.inflight = null; save(job); return next(root); }

// Read-only scan of global skill folders; the result is written inside the project.
export function scan(root, home = os.homedir()) {
  const dirs = [".claude/skills", ".claude/plugins", ".config/opencode/skills", ".config/opencode/skill", ".agents/skills"];
  const found = new Map();
  const walk = (d, depth) => {
    let entries; try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(d, e.name);
      let isDir = e.isDirectory();
      if (e.isSymbolicLink()) { try { isDir = fs.statSync(p).isDirectory(); } catch { continue; } }
      if (isDir && depth < 7 && e.name !== "node_modules") walk(p, depth + 1);
      else if (e.name === "SKILL.md") {
        const t = fs.readFileSync(p, "utf8");
        const name = t.match(/^name:\s*(.+)$/m)?.[1].trim() || path.basename(d);
        const desc = t.match(/^description:\s*(.+)$/m)?.[1].trim().slice(0, 200) || "";
        if (!found.has(name)) found.set(name, { desc, p });
      }
    }
  };
  for (const d of dirs) walk(path.join(home, d), 0);
  const rows = [...found].sort().map(([n, v]) => `- **${n}**: ${v.desc}\n  \`${v.p}\``);
  fs.writeFileSync(path.join(studio(root), "skills-inventory.md"),
    `# Global skills on this computer (${found.size})\n\n${rows.join("\n") || "None found."}\n`);
  return found.size;
}
