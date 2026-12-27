// Runs on GitHub (.github/workflows/studio-render.yml), never on the PC. Public logs get no job content: details go into the locked result.
//   plan           -> machine list for the workflow
//   part <n>       -> renders one part into parts/part-<n>.enc
//   join           -> joins the parts into result.enc (or result.txt when the key is wrong)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lock, MAX_BYTES, packFile, unlock, unpackFiles } from "./cloud-pack.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const cwd = process.cwd();
const box = path.join(cwd, "render-job"), work = path.join(cwd, "work"), parts = path.join(cwd, "parts");
const meta = JSON.parse(fs.readFileSync(path.join(box, "meta.json"), "utf8"));
if (!/^r-[a-z0-9-]+$/.test(meta.id) || !Number.isInteger(meta.machines) || meta.machines < 1 || meta.machines > 16) throw new Error("Bad render-job/meta.json");
const key = meta.demoKey || process.env.RENDER_KEY; // demoKey: only `cloud.mjs test`, whose content is already public
const open = () => unlock(fs.readFileSync(path.join(box, "job.enc")), key, `${meta.id}:job`);
const childEnv = { ...process.env };
delete childEnv.RENDER_KEY;
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8", env: childEnv, maxBuffer: 1 << 28 });
  const log = `${r.stdout || ""}${r.stderr || ""}${r.error ? r.error.message : ""}`;
  if (r.status !== 0) throw new Error(log.trim().slice(-6000) || `${cmd} failed`);
  return log;
}

function part(n) {
  fs.mkdirSync(parts, { recursive: true });
  let out;
  try {
    const { task, files } = open();
    unpackFiles(files, work);
    const src = path.join(work, task.src);
    fs.mkdirSync(src, { recursive: true });
    const renderer = path.join(src, "render.mjs"), dir = path.join(work, "result");
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(here, "styles", "courier-world-3d", "kit", "render.mjs"), renderer); // the version that runs on Linux
    const args = { page: ["--page", path.join(src, task.page || ""), "--out", path.join(dir, "page.png")],
      stills: ["--stills", String(task.frames), "--out", dir],
      video: ["--shard", `${n}/${meta.machines}`, "--video", path.join(dir, "part.mp4"), "--report", path.join(dir, "report.json"), ...(task.draft ? ["--draft"] : [])] }[task.kind];
    const log = run(process.execPath, [renderer, ...args]);
    out = { ok: true, log, files: fs.readdirSync(dir).map((f) => packFile(path.join(dir, f), f)) };
  } catch (e) { out = { ok: false, log: `Part ${n}: ${e.message}` }; }
  fs.writeFileSync(path.join(parts, `part-${n}.enc`), lock(out, key, `${meta.id}:part-${n}`));
  console.log(`Part ${n} of ${meta.machines}: ${out.ok ? "done" : "failed (details are in the locked result)"}`);
  if (!out.ok) process.exitCode = 1;
}

function joinVideo(all, files, draft) {
  const dir = path.join(work, "join");
  fs.mkdirSync(dir, { recursive: true });
  const reports = all.map((p, i) => {
    unpackFiles(p.files, path.join(dir, String(i)));
    return JSON.parse(fs.readFileSync(path.join(dir, String(i), "report.json"), "utf8"));
  });
  const total = reports[0].frames;
  let at = 0;
  for (const r of reports) {
    if (r.frames !== total || r.from !== at) throw new Error("The parts do not fit together. The page must give the same number of frames every time.");
    at = r.to + 1;
  }
  if (at !== total) throw new Error("The last part is incomplete.");
  unpackFiles(files.filter((f) => f.name === "2b-voice/voice.wav"), work);
  fs.writeFileSync(path.join(dir, "list.txt"), reports.map((r, i) => `file '${i}/part.mp4'\nduration ${((r.to - r.from + 1) / 30).toFixed(6)}`).join("\n"));
  const video = path.join(dir, "video.mp4");
  run("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"), "-i", path.join(work, "2b-voice/voice.wav"),
    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "apad", "-t", (total / 30).toFixed(4), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", video]);
  const s = JSON.parse(run("ffprobe", ["-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=width,height,avg_frame_rate,nb_read_packets", "-of", "json", video])).streams[0];
  if (Number(s.nb_read_packets) !== total || s.width !== 1080 || s.height !== 1920 || s.avg_frame_rate !== "30/1")
    throw new Error(`The joined video is wrong: ${s.nb_read_packets} of ${total} frames, ${s.width}x${s.height}, ${s.avg_frame_rate} fps.`);
  return { files: [packFile(video, "video.mp4")], log: `${total} frames, 1080x1920, 30 fps, ${draft ? "draft" : "full"} quality, joined from ${all.length} parts, slowest part ${Math.max(...reports.map((r) => r.seconds ?? 0))} s` };
}

function join() {
  let job;
  try { job = open(); }
  catch (e) {
    fs.writeFileSync("result.txt", process.env.RENDER_KEY ? e.message : "The RENDER_KEY secret is not set on GitHub.");
    process.exitCode = 1;
    return console.log("The job could not be opened.");
  }
  let out;
  try {
    const all = Array.from({ length: meta.machines }, (_, i) => {
      const f = path.join(parts, `part-${i + 1}.enc`);
      return fs.existsSync(f) ? unlock(fs.readFileSync(f), key, `${meta.id}:part-${i + 1}`) : { ok: false, log: `Part ${i + 1} never finished (stopped or ran out of time).` };
    });
    const bad = all.filter((p) => !p.ok);
    if (bad.length) throw new Error(bad.map((p) => p.log).join("\n\n"));
    out = { ok: true, ...(job.task.kind === "video" ? joinVideo(all, job.files, job.task.draft) : { files: all[0].files, log: all[0].log }) };
  } catch (e) { out = { ok: false, log: e.message }; }
  let data = lock(out, key, `${meta.id}:result`);
  if (data.length > MAX_BYTES) data = lock(out = { ok: false, log: `The result is ${Math.round(data.length / 1048576)} MB, over GitHub's 100 MB limit.` }, key, `${meta.id}:result`);
  fs.writeFileSync("result.enc", data);
  console.log(`Result: ${out.ok ? "ready" : "failed (details are in the locked result)"}, ${(data.length / 1048576).toFixed(1)} MB locked`);
  if (!out.ok) process.exitCode = 1;
}

const [cmd, n] = process.argv.slice(2);
if (cmd === "plan") console.log("machines=" + JSON.stringify(Array.from({ length: meta.machines }, (_, i) => i + 1)));
else if (cmd === "part") part(Number(n));
else if (cmd === "join") join();
else throw new Error("Use: plan, part <n> or join");
