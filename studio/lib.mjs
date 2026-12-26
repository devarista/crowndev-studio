// State machine that enforces the pipeline: one step at a time, in order.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { rendererOf, styleOf } from "./styles.mjs";

const CAPTION_STAGE = "5-animation"; // the only stage that puts captions in the picture
const studio = (root) => path.join(root, "studio");
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));
export const pipeline = (root) => readJson(path.join(studio(root), "pipeline.json"));

export function steps(root) {
  const out = [];
  for (const s of pipeline(root).stages) {
    for (const o of s.owners) out.push({ stage: s.id, name: s.name, kind: "owner", role: o.role, outputs: o.outputs });
    for (const r of s.reviewers) out.push({ stage: s.id, name: s.name, kind: "review", role: r, outputs: [`reviews/${s.id}--${r}.md`] });
    if (s.ceoGate) out.push({ stage: s.id, name: s.name, kind: "ceo", role: "CEO", gate: s.ceoGate, outputs: [] });
  }
  return out;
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
function need(root) { const j = current(root); if (!j) throw new Error('No job yet. Run: new "<title>"'); return j; }

export function newJob(root, title, request = "") {
  const active = current(root);
  if (active && active.state.step < steps(root).length && !active.state.cancelled)
    throw new Error(`Job ${active.id} is still open. Finish it or run: cancel`);
  const id = `${new Date().toISOString().slice(0, 10)}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "job"}`;
  const dir = jobDir(root, id);
  if (fs.existsSync(dir)) throw new Error(`Job ${id} already exists`);
  for (const s of pipeline(root).stages) fs.mkdirSync(path.join(dir, s.id), { recursive: true });
  fs.mkdirSync(path.join(dir, "reviews"), { recursive: true });
  fs.writeFileSync(path.join(dir, "request.md"), `# ${title}\n\nRenderer: studio\n\n${request}\n`);
  writeJson(path.join(dir, "state.json"), { title, step: 0, inflight: null, revisions: {}, history: [] });
  fs.writeFileSync(path.join(studio(root), "jobs", ".current"), id);
  return id;
}

export function next(root) {
  const job = need(root), all = steps(root), st = job.state;
  if (st.cancelled) return { status: "CANCELLED", job: job.id };
  if (st.step >= all.length) return { status: "DELIVERED", job: job.id };
  const s = all[st.step];
  const base = { job: job.id, folder: `studio/jobs/${job.id}`, step: `${st.step + 1}/${all.length}`, stage: s.name };
  if (st.blocked) return { ...base, status: "ESCALATE_TO_CEO", reason: st.blocked };
  if (s.kind === "ceo") return { ...base, status: "WAIT_FOR_CEO", gate: s.gate };
  const style = styleOf(root, job.dir);
  return { ...base, ...(style && { style: style.exists ? style.folder : `UNKNOWN STYLE ${style.name}` }),
    renderer: rendererOf(root, job.dir), captions: CAPTION_STAGE,
    status: st.inflight ? "RUNNING" : "SPAWN", agent: `studio-${s.role}`, task: s.kind,
    write: s.outputs.map((o) => `studio/jobs/${job.id}/${o}`) };
}

// Called by the Claude hook and the opencode plugin before any subagent starts.
export function guard(root, agent, background = false) {
  const job = current(root), all = steps(root);
  const open = job && !job.state.cancelled && job.state.step < all.length;
  if (!open) {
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
  const job = need(root), all = steps(root), st = job.state, s = all[st.step];
  if (!s || s.kind === "ceo") throw new Error("There is no agent step to close.");
  if (!st.inflight) throw new Error(`studio-${s.role} was never spawned (or the guard hook is off). Steps cannot be skipped.`);
  for (const o of s.outputs) {
    const f = path.join(job.dir, o);
    if (!fs.existsSync(f) || fs.statSync(f).size === 0) throw new Error(`Missing or empty output: ${o}`);
  }
  const stale = s.outputs.filter((o) => fs.statSync(path.join(job.dir, o)).mtimeMs < st.inflight.since - 2000);
  if (stale.length) throw new Error(`Not updated during this step: ${stale.join(", ")}. Check each one and save it again, even if it needs no change.`);
  if (s.kind === "review") {
    const file = path.join(job.dir, s.outputs[0]);
    const m = fs.readFileSync(file, "utf8").match(/^\s*VERDICT:\s*(PASS|REVISE)\b/);
    if (!m) throw new Error("The review must start with 'VERDICT: PASS' or 'VERDICT: REVISE'.");
    const round = st.revisions[s.stage] || 0;
    fs.copyFileSync(file, file.replace(/\.md$/, `.round${round + 1}.md`));
    if (m[1] === "REVISE") return revise(root, job, s, `studio-${s.role} asked for changes`);
  }
  log(job, `done studio-${s.role}`);
  st.step++; st.inflight = null; save(job);
  return next(root);
}

function revise(root, job, s, why) {
  const st = job.state;
  st.revisions[s.stage] = (st.revisions[s.stage] || 0) + 1;
  st.step = steps(root).findIndex((x) => x.stage === s.stage); // owner redoes, then every reviewer again
  st.inflight = null;
  if (st.revisions[s.stage] > pipeline(root).maxRevisions) st.blocked = `${s.name}: revision limit passed. ${why}`;
  log(job, `revise ${s.stage}: ${why}`); save(job);
  return next(root);
}

export function approve(root) {
  const job = need(root), s = steps(root)[job.state.step];
  if (!s || s.kind !== "ceo") throw new Error("Nothing is waiting for CEO approval.");
  log(job, `CEO approved ${s.stage}`); job.state.step++; save(job);
  return next(root);
}
// `stage` names an earlier stage to redo. Everything after it runs again, gates included.
export function reject(root, reason, stage) {
  const job = need(root), s = steps(root)[job.state.step];
  if (!s || s.kind !== "ceo") throw new Error("Nothing is waiting for CEO approval.");
  if (!reason) throw new Error("Give the reason so the owner can fix it.");
  const allowed = steps(root).slice(0, job.state.step);
  const target = stage === undefined ? s : allowed.find((x) => x.stage === stage);
  if (!target) throw new Error(`Cannot redo stage "${stage}" from this gate. Choose one of: ${[...new Set(allowed.map((x) => x.stage))].join(", ")}`);
  fs.appendFileSync(path.join(job.dir, "reviews", `${target.stage}--ceo.md`), `\n- ${reason}\n`);
  return revise(root, job, target, `CEO${target.stage === s.stage ? "" : ` at the ${s.stage} gate`}: ${reason}`);
}
export function unblock(root, guidance) {
  const job = need(root), s = steps(root)[job.state.step];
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
