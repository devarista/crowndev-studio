#!/usr/bin/env node
// What a job cost: wall time per stage, agent runs, revisions, waiting for the CEO, render time and, where
// Claude Code transcripts are on this computer, tokens. usage: node studio/metrics.mjs [job ...]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const minutes = (ms) => Math.round(ms / 6000) / 10;
const TOKENS = { input_tokens: "input", output_tokens: "output", cache_read_input_tokens: "cacheRead", cache_creation_input_tokens: "cacheWrite" };

// Claude Code's subagent transcripts for this project. Runs made in opencode have none.
const transcriptDir = (root) => path.join(os.homedir(), ".claude", "projects", path.resolve(root).replace(/[^A-Za-z0-9]/g, "-"));
function usage(dir) {
  const rows = new Map();
  const walk = (d) => {
    for (const e of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".jsonl") && path.basename(d) === "subagents")
        for (const line of fs.readFileSync(p, "utf8").split("\n")) {
          if (!line.includes('"usage"')) continue;
          try {
            const j = JSON.parse(line);
            if (j.message?.usage) rows.set(j.message.id, { at: Date.parse(j.timestamp), usage: j.message.usage });
          } catch {}
        }
    }
  };
  walk(dir);
  return [...rows.values()];
}

export function report(root, id, { transcripts = transcriptDir(root) } = {}) {
  const dir = path.join(root, "studio", "jobs", id), state = readJson(path.join(dir, "state.json"));
  const events = state.history.map((l) => ({ at: Date.parse(l.slice(0, 24)), text: l.slice(25) }));
  const stages = {}, windows = [];
  const stage = (name) => (stages[name] ??= { agentMinutes: 0, codeMinutes: 0, agentRuns: 0, revisions: 0, ceoWaitMinutes: 0 });
  let open = null, last = events[0]?.at;
  for (const e of events) {
    let m;
    if ((m = e.text.match(/^start (studio-[a-z0-9-]+) \((.+)\)$/))) open = { at: e.at, label: m[2], agent: true };
    else if (e.text.startsWith("start run ")) open = { at: e.at, agent: false };
    else if (open && /^(done|revise|released)/.test(e.text)) {
      const name = e.text.match(/^revise ([\w-]+)/)?.[1] ?? null;
      open.end = e.at;
      open.stage = open.stage ?? name;
      windows.push(open);
      open = null;
    }
    if ((m = e.text.match(/^CEO approved ([\w-]+)/))) stage(m[1]).ceoWaitMinutes += minutes(e.at - last);
    if ((m = e.text.match(/^revise ([\w-]+)/))) stage(m[1]).revisions++;
    last = e.at;
  }
  // A "done" line names no stage: take it from the pipeline position of the role that ran.
  const pipeline = readJson(path.join(root, "studio", state.pipeline === "v2" ? "pipeline-v2.json" : "pipeline.json"));
  const byName = Object.fromEntries(pipeline.stages.map((s) => [s.name, s.id]));
  const byRun = Object.fromEntries(pipeline.stages.filter((s) => s.run).map((s) => [s.run.step, s.id]));
  let i = 0;
  for (const e of events) {
    const start = e.text.match(/^start (?:studio-[a-z0-9-]+ \((.+)\)|run (\w+))$/);
    if (!start) continue;
    const w = windows[i];
    if (!w || w.at !== e.at) continue;
    i++;
    const s = stage(byName[start[1]] ?? byRun[start[2]] ?? w.stage ?? "other");
    if (w.agent) { s.agentMinutes += minutes(w.end - w.at); s.agentRuns++; }
    else s.codeMinutes += minutes(w.end - w.at);
  }

  let tokens = null;
  if (transcripts) {
    const inside = usage(transcripts).filter((r) => windows.some((w) => w.agent && r.at >= w.at && r.at <= w.end));
    if (inside.length) tokens = Object.fromEntries(Object.entries(TOKENS).map(([k, name]) => [name, inside.reduce((n, r) => n + (r.usage[k] || 0), 0)]));
  }
  const renderFile = path.join(dir, "renders.jsonl");
  const renders = fs.existsSync(renderFile) ? fs.readFileSync(renderFile, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  const sum = (k) => Math.round(Object.values(stages).reduce((n, s) => n + s[k], 0) * 10) / 10;
  return {
    job: id, pipeline: state.pipeline ?? "v1",
    wallMinutes: events.length ? minutes(events.at(-1).at - events[0].at) : 0,
    agentMinutes: sum("agentMinutes"), codeMinutes: sum("codeMinutes"), ceoWaitMinutes: sum("ceoWaitMinutes"),
    agentRuns: sum("agentRuns"), revisions: sum("revisions"),
    renders: renders.length, renderMinutes: minutes(renders.reduce((n, r) => n + r.ms, 0)),
    // an upper bound: every machine counted for the whole render
    runnerMinutes: minutes(renders.reduce((n, r) => n + r.ms * r.machines, 0)),
    tokens, stages,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const jobs = path.join(root, "studio", "jobs");
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(jobs).filter((d) => fs.existsSync(path.join(jobs, d, "state.json"))).sort();
  console.log(JSON.stringify(ids.map((id) => report(root, id)), null, 2));
}
