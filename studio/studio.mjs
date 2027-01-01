#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as s from "./lib.mjs";
import { learn } from "./styles.mjs";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [cmd, ...a] = process.argv.slice(2);
const has = (c) => { try { return execSync(c, { stdio: ["ignore", "pipe", "ignore"] }).toString().split("\n")[0]; } catch { return "MISSING"; } };
// What a job needs besides Node and FFmpeg. Keys are only reported as set or missing, never printed.
function browser() {
  const name = process.env.CHROME || (process.platform === "linux" ? "google-chrome" : "C:/Program Files/Google/Chrome/Application/chrome.exe");
  const places = path.isAbsolute(name) ? [name] : (process.env.PATH || "").split(path.delimiter).map((d) => path.join(d, name));
  return places.some((p) => fs.existsSync(p)) ? name : `MISSING (${name}; set CHROME to your browser)`;
}
function key(name, hint) {
  const env = path.join(root, ".env"), text = fs.existsSync(env) ? fs.readFileSync(env, "utf8") : "";
  return process.env[name] || new RegExp(`^${name}=[ \\t]*["']?[^"'\\s]`, "m").test(text) ? "set" : `MISSING (${hint})`;
}
const commands = {
  new: () => {
    const i = a.indexOf("--v2");
    if (i >= 0) a.splice(i, 1);
    return { job: s.newJob(root, a[0] || "job", a.slice(1).join(" "), { version: i >= 0 ? "v2" : undefined }) };
  },
  run: () => createRequire(import.meta.url)("./v2/steps.mjs").runStep(root),
  reopen: () => s.reopen(root, a[0], a.slice(1).join(" ")),
  next: () => s.next(root),
  status: () => ({ ...s.next(root), history: s.current(root).state.history.slice(-15) }),
  done: () => s.done(root),
  approve: () => s.approve(root),
  reject: () => {
    const i = a.indexOf("--stage");
    const stage = i < 0 ? undefined : a.splice(i, 2)[1] ?? "";
    return s.reject(root, a.join(" "), stage);
  },
  voice: () => s.setVoice(root, a[0], a.slice(1).join(" ")),
  style: () => s.setStyle(root, a[0], a.slice(1).join(" ")),
  unblock: () => s.unblock(root, a.join(" ")),
  release: () => s.release(root),
  cancel: () => s.cancel(root),
  park: () => s.park(root),
  resume: () => s.resume(root, a[0]),
  scan: () => ({ skillsFound: s.scan(root), file: "studio/skills-inventory.md" }),
  doctor: () => ({ node: process.version + " (need 22.19+)", ffmpeg: has("ffmpeg -version"), ffprobe: has("ffprobe -version"), chrome: browser(),
    RENDER_KEY: key("RENDER_KEY", "run: node studio/cloud.mjs setup"), SPEECHIFY_API_KEY: key("SPEECHIFY_API_KEY", "only needed for the API voice") }),
};
try {
  if (!commands[cmd]) throw new Error(`Commands: ${Object.keys(commands).join(", ")}`);
  const result = commands[cmd]();
  if (result.status === "DELIVERED") {
    const learned = learn(root, s.current(root));
    if (learned) result.learned = learned;
  }
  console.log(JSON.stringify(result, null, 2));
} catch (e) { console.error("BLOCKED: " + e.message); process.exit(1); }
