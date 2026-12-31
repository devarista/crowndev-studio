import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { collectFiles, lock, newKey, unlock, unpackFiles } from "./cloud-pack.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const temp = (t) => { const d = mkdtempSync(path.join(os.tmpdir(), "studio-cloud-")); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
const put = (file, text = "x") => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text); };

test("a package opens only with its own key and purpose, and hides its content", () => {
  const key = newKey(), data = lock({ secret: "unreleased scene" }, key, "a:job");
  assert.deepEqual(unlock(data, key, "a:job"), { secret: "unreleased scene" });
  assert.ok(!data.includes("unreleased"));
  assert.throws(() => unlock(data, newKey(), "a:job"), /does not open/);
  assert.throws(() => unlock(data, key, "b:job"), /does not open/);
  data[data.length - 1] ^= 1;
  assert.throws(() => unlock(data, key, "a:job"), /does not open/);
  assert.throws(() => lock({}, "", "a"), /RENDER_KEY/);
});

test("secrets, hidden files and earlier renders are never packed", (t) => {
  const d = temp(t);
  for (const f of ["index.html", "img/a.png", ".env", "prod.env", ".git/config", "old.mp4", "node_modules/x.js", "stills/f1.png", "id.pem"]) put(path.join(d, f));
  assert.deepEqual(collectFiles(d, "src").map((f) => f.name).sort(), ["src/img/a.png", "src/index.html"]);
});

test("a package cannot write outside its folder", (t) => {
  const d = temp(t);
  for (const name of ["../evil", "/tmp/evil", "a/../../evil"]) assert.throws(() => unpackFiles([{ name, data: "" }], d), /Unsafe/);
});

// A studio folder with a bare repository in place of GitHub.
function studio(t) {
  const d = temp(t), root = path.join(d, "pc"), origin = path.join(d, "origin.git");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origin]);
  execFileSync("git", ["clone", "-q", origin, root], { stdio: "ignore" });
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: root, encoding: "utf8" });
  for (const f of ["cloud.mjs", "cloud-pack.mjs", "cloud-runner.mjs"]) cpSync(path.join(here, f), path.join(root, "studio", f), { recursive: true });
  put(path.join(root, ".gitignore"), "studio/jobs/\n.env\n");
  put(path.join(root, ".github/workflows/studio-render.yml"), "name: x\n");
  git("add", "-A"); git("commit", "-qm", "main"); git("push", "-q", "origin", "HEAD:main");
  const key = newKey();
  put(path.join(root, ".env"), `RENDER_KEY=${key}\n`);
  const src = path.join(root, "studio/jobs/job-a/5-animation/src");
  put(path.join(src, "index.html"), "UNRELEASED");
  put(path.join(root, "studio/jobs/job-a/2b-voice/voice.wav"), "RIFF");
  const env = { ...process.env };
  delete env.RENDER_KEY;
  const run = (...a) => spawnSync(process.execPath, [path.join(root, "studio/cloud.mjs"), ...a], { cwd: root, encoding: "utf8", env });
  const branches = () => git("ls-remote", "origin", "refs/heads/render/*").trim().split("\n").filter(Boolean).map((l) => l.split("\t")[1]);
  // What GitHub does: put a result on the temporary branch.
  const answer = (make) => {
    const ref = branches()[0], id = ref.split("/").at(-1), gh = path.join(d, "gh");
    execFileSync("git", ["clone", "-q", "-b", `render/${id}`, origin, gh], { stdio: "ignore" });
    const job = unlock(readFileSync(path.join(gh, "render-job/job.enc")), key, `${id}:job`);
    const [name, data] = make(id);
    writeFileSync(path.join(gh, name), data);
    execFileSync("git", ["add", "-A"], { cwd: gh });
    execFileSync("git", ["-c", "user.name=g", "-c", "user.email=g@g", "commit", "-qm", "r"], { cwd: gh });
    execFileSync("git", ["push", "-q"], { cwd: gh, stdio: "ignore" });
    return job;
  };
  // Every object git has stored on the PC, and whether the repository is still whole.
  const stored = () => git("cat-file", "--batch-all-objects", "--batch-check=%(objectname)").split("\n").sort();
  const whole = () => spawnSync("git", ["fsck", "--connectivity-only"], { cwd: root }).status === 0;
  return { root, src, key, run, git, branches, answer, stored, whole };
}

test("a render goes up locked, comes back into the job, and leaves nothing behind", (t) => {
  const s = studio(t);
  put(path.join(s.root, "work-in-progress.txt"));
  const objects = s.stored();
  const before = s.git("status", "--porcelain", "-b");
  const sent = s.run("video", s.src, "--wait", "0");
  assert.equal(sent.status, 3, sent.stderr);
  assert.match(sent.stdout, /STILL RENDERING/);
  assert.equal(s.branches().length, 1);
  assert.deepEqual(s.stored(), objects, "the upload left its package in .git");
  assert.equal(s.git("status", "--porcelain", "-b"), before);
  const job = s.answer((id) => ["result.enc", lock({ ok: true, log: "fine", files: [{ name: "video.mp4", data: Buffer.from("MP4").toString("base64") }] }, s.key, `${id}:result`)]);
  assert.deepEqual(job.files.map((f) => f.name).sort(), ["2b-voice/voice.wav", "5-animation/src/index.html"]);
  const got = s.run("collect", "--wait", "0");
  assert.equal(got.status, 0, got.stderr);
  assert.equal(readFileSync(path.join(s.src, "../animation.mp4"), "utf8"), "MP4");
  assert.deepEqual(s.branches(), []);
  assert.deepEqual(readdirSync(path.join(s.root, "studio/jobs/.renders")), []);
  assert.deepEqual(s.stored(), objects, "the download left its package in .git");
  assert.ok(s.whole());
  assert.ok(!existsSync(path.join(s.root, ".git/crown-render", "objects")));
  assert.deepEqual(existsSync(path.join(s.root, ".git/crown-render")) ? readdirSync(path.join(s.root, ".git/crown-render")) : [], []);
  assert.equal(s.git("status", "--porcelain", "-b"), before);
});

test("the animatic renders as a draft, the animation in full, and --quality overrides", (t) => {
  for (const [stage, extra, draft] of [["4-animatic", [], true], ["5-animation", [], undefined], ["4-animatic", ["--quality", "full"], undefined]]) {
    const s = studio(t), src = path.join(s.root, "studio/jobs/job-a", stage, "src");
    put(path.join(src, "index.html"));
    s.run("video", src, "--wait", "0", ...extra);
    assert.equal(s.answer((id) => ["result.enc", lock({ ok: false, log: "" }, s.key, `${id}:result`)]).task.draft, draft);
  }
  const s = studio(t);
  assert.match(s.run("video", s.src, "--quality", "best").stderr, /draft or full/);
  assert.deepEqual(s.branches(), []);
});

test("a failed render reports why and saves no file", (t) => {
  const s = studio(t);
  s.run("video", s.src, "--wait", "0");
  s.answer((id) => ["result.enc", lock({ ok: false, log: "scene.js is broken" }, s.key, `${id}:result`)]);
  const got = s.run("collect", "--wait", "0");
  assert.equal(got.status, 1);
  assert.match(got.stderr, /scene\.js is broken/);
  assert.ok(!existsSync(path.join(s.src, "../animation.mp4")));
  assert.deepEqual(s.branches(), []);
});

test("a missing GitHub secret is explained", (t) => {
  const s = studio(t);
  s.run("stills", s.src, "0,5", "--wait", "0");
  s.answer(() => ["result.txt", "The RENDER_KEY secret is not set on GitHub."]);
  assert.match(s.run("collect", "--wait", "0").stderr, /secret is not set.*setup/);
});

test("nothing is uploaded without a key, from outside a job, or on an unpublished base", (t) => {
  const s = studio(t);
  assert.match(s.run("video", path.join(s.root, "studio")).stderr, /inside a job folder/);
  assert.match(s.run("stills", s.src, "one").stderr, /frame numbers/);
  assert.match(s.run("video", s.src, "--base", "HEAD").stderr, /already on GitHub/);
  rmSync(path.join(s.root, ".env"));
  assert.match(s.run("video", s.src).stderr, /RENDER_KEY is not set/);
  assert.deepEqual(s.branches(), []);
});

test("setup saves the key in .env once and never prints it", (t) => {
  const s = studio(t);
  put(path.join(s.root, ".env"), "SPEECHIFY_API_KEY=abc");
  const first = s.run("setup"), env = readFileSync(path.join(s.root, ".env"), "utf8");
  const key = env.match(/^RENDER_KEY=(.+)$/m)[1];
  assert.match(env, /^SPEECHIFY_API_KEY=abc$/m);
  assert.ok(!(first.stdout + first.stderr).includes(key));
  s.run("setup");
  assert.equal(readFileSync(path.join(s.root, ".env"), "utf8"), env);
});

test("only a video upload carries the voice recording", (t) => {
  const s = studio(t);
  put(path.join(s.root, "studio/jobs/job-a/2b-voice/voice.json"), "{}");
  s.run("stills", s.src, "0", "--wait", "0");
  const job = s.answer((id) => ["result.enc", lock({ ok: false, log: "" }, s.key, `${id}:result`)]);
  assert.deepEqual(job.files.map((f) => f.name).sort(), ["2b-voice/voice.json", "5-animation/src/index.html"]);
});
