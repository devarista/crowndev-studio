#!/usr/bin/env node
// Renders on GitHub instead of this computer. The files are locked (cloud-pack.mjs), pushed to a temporary branch,
// rendered by .github/workflows/studio-render.yml, downloaded into the job folder, and the branch is deleted.
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { collectFiles, lock, MAX_BYTES, newKey, packFile, unlock, unpackFiles } from "./cloud-pack.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = path.join(root, "studio", "jobs"), pendingDir = path.join(jobs, ".renders");
const WORKFLOW = ".github/workflows/studio-render.yml";
const HELP = `Commands:
  stills <src folder> <frames, e.g. 0,90,200> [--out <folder>]   pictures of single frames
  video  <src folder> [--out <file.mp4>] [--machines 12] [--quality draft|full]
                                                                 the whole video with voice.wav; stage 4 is a draft, the rest full
  page   <file.html> [--out <file.png>]                          a plain page, such as style frames
  collect                                                        download renders that were still running
  setup                                                          make the key, once
  test                                                           small render to check that everything works
Options: --wait <minutes> (default 9), --base <remote branch> (default origin/main)`;

const git = (args, opt = {}) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"], ...opt });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const envFile = path.join(root, ".env");
function key() {
  const m = process.env.RENDER_KEY || (fs.existsSync(envFile) && fs.readFileSync(envFile, "utf8").match(/^RENDER_KEY=(.*)$/m)?.[1]);
  return m ? m.trim().replace(/^["']|["']$/g, "") : "";
}
function parse(argv) {
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) argv[i].startsWith("--") ? (opt[argv[i].slice(2)] = argv[++i]) : pos.push(argv[i]);
  return { pos, opt };
}
// Render packages are big and used once. Their git objects go in a folder of their own, removed with the render,
// so .git does not grow. Remotes are given as addresses, so no local branch ever points into that folder.
const gitPath = (name) => path.resolve(root, git(["rev-parse", "--git-path", name]).trim());
const scratch = (id) => path.join(gitPath("crown-render"), id);
function objectEnv(id) {
  fs.mkdirSync(path.join(scratch(id), "pack"), { recursive: true });
  return { ...process.env, GIT_OBJECT_DIRECTORY: scratch(id), GIT_ALTERNATE_OBJECT_DIRECTORIES: gitPath("objects") };
}
const dropScratch = (id) => fs.rmSync(scratch(id), { recursive: true, force: true });
const address = (...push) => git(["remote", "get-url", ...push, "origin"]).trim();
function repoUrl() {
  const m = git(["remote", "get-url", "origin"]).trim().match(/github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/);
  return m ? `https://github.com/${m[1]}` : "";
}

// The job folder that holds `target`. Nothing outside studio/jobs is ever uploaded.
function jobOf(target) {
  const rel = path.relative(jobs, path.resolve(target)).split(path.sep);
  if (rel.length < 2 || rel[0] === ".." || rel[0].startsWith(".") || path.isAbsolute(rel[0])) throw new Error("The source must be inside a job folder in studio/jobs.");
  return path.join(jobs, rel[0]);
}
function voiceFiles(job) {
  return ["voice.json", "voice.wav"].map((f) => path.join(job, "2b-voice", f)).filter((f) => fs.existsSync(f)).map((f) => packFile(f, `2b-voice/${path.basename(f)}`));
}

function submit(task, files, { machines = 1, out, base = "origin/main", demo }) {
  const k = demo ? newKey() : key();
  if (!k) throw new Error("RENDER_KEY is not set. The CEO runs once: node studio/cloud.mjs setup");
  if (!/^origin\/[\w./-]+$/.test(base)) throw new Error("--base must be a branch that is already on GitHub, such as origin/main.");
  git(["fetch", "-q", "origin", `+refs/heads/${base.slice(7)}:refs/remotes/${base}`]);
  if (spawnSync("git", ["cat-file", "-e", `${base}:${WORKFLOW}`], { cwd: root }).status !== 0) throw new Error(`${base} has no ${WORKFLOW} yet. Merge it first.`);
  const id = `r-${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}`;
  const data = lock({ task, files }, k, `${id}:job`);
  if (data.length > MAX_BYTES) throw new Error(`The source is ${Math.round(data.length / 1048576)} MB, over GitHub's 100 MB limit.`);
  // The commit is built beside the working folder: no checkout, no staging, the current branch is not touched.
  const index = path.join(os.tmpdir(), `${id}.index`);
  const env = { ...objectEnv(id), GIT_INDEX_FILE: index };
  for (const who of ["AUTHOR", "COMMITTER"]) { env[`GIT_${who}_NAME`] = "Crown Studio render"; env[`GIT_${who}_EMAIL`] = "render@users.noreply.github.com"; }
  let commit;
  try {
    git(["read-tree", base], { env });
    const add = (name, input) => git(["update-index", "--add", "--cacheinfo", `100644,${git(["hash-object", "-w", "--stdin"], { env, input }).trim()},render-job/${name}`], { env });
    add("job.enc", data);
    add("meta.json", JSON.stringify({ id, machines, ...(demo && { demoKey: k }) }));
    commit = git(["commit-tree", git(["write-tree"], { env }).trim(), "-p", base, "-m", "Locked render job"], { env }).trim();
  } catch (e) { dropScratch(id); throw e; }
  finally { fs.rmSync(index, { force: true }); }
  const p = { id, commit, kind: task.kind, out: path.resolve(out), machines, at: Date.now(), ...(demo && { demoKey: k }) };
  fs.mkdirSync(pendingDir, { recursive: true });
  fs.writeFileSync(path.join(pendingDir, `${id}.json`), JSON.stringify(p));
  try { git(["push", "-q", address("--push"), `${commit}:refs/heads/render/${id}`], { env }); }
  catch (e) { fs.rmSync(path.join(pendingDir, `${id}.json`)); dropScratch(id); throw new Error(`Upload failed: ${(e.stderr || e.message).trim()}`); }
  console.log(`Uploaded ${(data.length / 1048576).toFixed(1)} MB, locked. Rendering on ${machines} machine${machines > 1 ? "s" : ""}: ${repoUrl()}/actions`);
  return p;
}

// One line per finished render in the job folder, for studio/metrics.mjs.
function measure(p) {
  try { fs.appendFileSync(path.join(jobOf(p.out), "renders.jsonl"), JSON.stringify({ kind: p.kind, machines: p.machines, ms: Date.now() - p.at }) + "\n"); }
  catch {} // a test render outside a job folder is not counted
}

// true: downloaded. false: still rendering. Throws when the render failed.
function fetchResult(p) {
  const branch = `refs/heads/render/${p.id}`;
  const clean = () => {
    if (spawnSync("git", ["push", "-q", "origin", `:${branch}`], { cwd: root }).status !== 0)
      console.log(`Could not delete the temporary branch render/${p.id}. A later render removes it after a day.`);
    dropScratch(p.id);
    fs.rmSync(path.join(pendingDir, `${p.id}.json`), { force: true });
  };
  const head = git(["ls-remote", "origin", branch]).split("\t")[0];
  if (!head) { clean(); throw new Error(`The temporary branch of ${p.id} is gone, so there is no result. Render again.`); }
  if (head === p.commit) return false;
  const env = objectEnv(p.id);
  // Say that the uploaded commit is already here, so only the result comes down.
  const have = spawnSync("git", ["cat-file", "-e", p.commit], { cwd: root, env }).status === 0 ? [`--negotiation-tip=${p.commit}`] : [];
  git(["-c", "gc.auto=0", "-c", "maintenance.auto=false", "fetch", "-q", "--no-tags", "--no-write-fetch-head", ...have, address(), branch], { env });
  const read = (f, encoding = "buffer") => { try { return git(["cat-file", "blob", `${head}:${f}`], { encoding, env }); } catch { return null; } };
  const plain = read("result.txt", "utf8");
  if (plain) { clean(); throw new Error(`GitHub could not open the job: ${plain.trim()} Run: node studio/cloud.mjs setup`); }
  const locked = read("result.enc");
  if (!locked) throw new Error(`The branch render/${p.id} changed but holds no result. Look at ${repoUrl()}/actions`);
  const result = unlock(locked, p.demoKey || key(), `${p.id}:result`);
  if (!result.ok) { clean(); throw new Error(`The render failed on GitHub:\n${result.log}`); }
  if (p.kind === "stills") unpackFiles(result.files, p.out);
  else {
    fs.mkdirSync(path.dirname(p.out), { recursive: true });
    fs.writeFileSync(p.out, Buffer.from(result.files[0].data, "base64"));
  }
  clean();
  measure(p);
  console.log(`${result.log.trim()}\nSaved: ${p.out}`);
  return true;
}

async function wait(p, minutes) {
  const end = Date.now() + minutes * 60000;
  for (;;) {
    if (fetchResult(p)) return;
    if (Date.now() > end) break;
    await sleep(10000);
  }
  console.log("STILL RENDERING on GitHub. Get it with: node studio/cloud.mjs collect");
  process.exitCode = 3;
}

function setup() {
  let k = key();
  if (!k) {
    k = newKey();
    const old = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8").replace(/^RENDER_KEY=.*\r?\n?/m, "") : "";
    fs.writeFileSync(envFile, `${old}${old && !old.endsWith("\n") ? "\n" : ""}RENDER_KEY=${k}\n`);
    console.log("Made a new key and saved it in .env.");
  } else console.log("Using the key already in .env.");
  const repo = repoUrl().replace("https://github.com/", "");
  if (repo && spawnSync("gh", ["secret", "set", "RENDER_KEY", "--repo", repo], { input: k, encoding: "utf8" }).status === 0)
    return console.log("Saved it on GitHub as the secret RENDER_KEY. Setup is finished.");
  const [cmd, ...args] = { win32: ["clip"], darwin: ["pbcopy"] }[process.platform] || ["xclip", "-selection", "clipboard"];
  const copied = spawnSync(cmd, args, { input: k }).status === 0;
  console.log(`${copied ? "The key is on your clipboard." : "Copy the RENDER_KEY value from .env."} Now open\n  ${repoUrl()}/settings/secrets/actions/new\nName: RENDER_KEY   Secret: paste the key.   Then press "Add secret". Never paste the key anywhere else.`);
}

function test(opt) {
  const kit = path.join(root, "studio", "styles", "courier-world-3d", "kit");
  const wav = Buffer.alloc(44 + 48000 * 2 * 2); // two silent seconds
  wav.write("RIFF"); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(48000, 24); wav.writeUInt32LE(96000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
  const words = [{ word: "Hello", start: 0.1, end: 0.6 }, { word: "world", start: 0.7, end: 1.4 }];
  const files = [...collectFiles(kit, "5-animation/src"), { name: "2b-voice/voice.json", data: Buffer.from(JSON.stringify({ words })).toString("base64") }, { name: "2b-voice/voice.wav", data: wav.toString("base64") }];
  const demo = !key();
  if (demo) console.log("No RENDER_KEY yet: testing the sample scene with a throwaway key.");
  const stills = opt.kind === "stills";
  return submit(stills ? { kind: "stills", src: "5-animation/src", frames: "0,30" } : { kind: "video", src: "5-animation/src" }, files,
    { machines: stills ? 1 : 2, out: path.join(jobs, ".renders", stills ? "test" : "test.mp4"), base: opt.base, demo });
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2), { pos, opt } = parse(rest);
  const minutes = Number(opt.wait ?? 9);
  if (!(minutes >= 0)) throw new Error("--wait needs a number of minutes.");
  if (cmd === "setup") return setup();
  if (cmd === "test") return wait(test(opt), minutes);
  if (cmd === "collect") {
    const list = fs.existsSync(pendingDir) ? fs.readdirSync(pendingDir).filter((f) => f.endsWith(".json")) : [];
    if (!list.length) return console.log("Nothing is waiting on GitHub.");
    for (const f of list) {
      try { await wait(JSON.parse(fs.readFileSync(path.join(pendingDir, f), "utf8")), minutes); }
      catch (e) { console.error("CLOUD RENDER: " + e.message); process.exitCode = 1; }
    }
    return;
  }
  if (!["stills", "video", "page"].includes(cmd) || !pos[0]) throw new Error(HELP);
  const target = path.resolve(pos[0]), job = jobOf(target);
  if (!fs.existsSync(target)) throw new Error(`Not found: ${target}`);
  const src = cmd === "page" ? path.dirname(target) : target;
  const name = path.relative(job, src).split(path.sep).join("/");
  if (!name) throw new Error("Put the page in a stage folder, not at the top of the job.");
  if (cmd !== "page" && !fs.existsSync(path.join(src, "index.html"))) throw new Error(`No index.html in ${src}`);
  // Pictures only need the word timings; the recording goes up for a video.
  const files = [...collectFiles(src, name), ...voiceFiles(job).filter((f) => cmd === "video" || f.name.endsWith(".json"))];
  const task = { kind: cmd, src: name };
  let machines = 1, out = opt.out;
  if (cmd === "page") { task.page = path.basename(target); out ??= target.replace(/\.html?$/i, "") + ".png"; }
  if (cmd === "stills") {
    if (!/^\d+(,\d+)*$/.test(pos[1] || "")) throw new Error("Give the frame numbers, such as 0,90,200");
    task.frames = pos[1]; out ??= path.join(src, "stills");
  }
  if (cmd === "video") {
    if (!files.some((f) => f.name === "2b-voice/voice.wav")) throw new Error("2b-voice/voice.wav is missing.");
    machines = Number(opt.machines ?? 12);
    if (!Number.isInteger(machines) || machines < 1 || machines > 16) throw new Error("--machines must be 1 to 16.");
    const quality = opt.quality ?? (name.startsWith("4-") ? "draft" : "full");
    if (!["draft", "full"].includes(quality)) throw new Error("--quality must be draft or full.");
    if (quality === "draft") task.draft = true;
    out ??= path.join(path.dirname(src), name.startsWith("4-") ? "animatic.mp4" : "animation.mp4");
  }
  return wait(submit(task, files, { machines, out, base: opt.base }), minutes);
}
main().catch((e) => { console.error("CLOUD RENDER: " + (e.stderr?.toString().trim() || e.message)); process.exit(1); });
