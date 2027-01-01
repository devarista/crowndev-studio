// The V2 deterministic steps: code only, no model. `node studio/studio.mjs run` runs the one `next` names.
// A problem the stage owner can fix goes back to them (failRun); anything else throws and the step stays open.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { completeRun, current, failRun, next, note } from "../lib.mjs";
import { assemble, sampleFrames, sceneHashes, validateStoryboard } from "./storyboard.mjs";

const studioDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLISH = process.env.CMS_PUBLISH_SCRIPT || "D:\\dev\\content-management-service\\scripts\\publish.mjs";
const readJson = (p, fallback) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback);
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));
const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { maxBuffer: 1 << 28 });
const ok = (f) => fs.existsSync(f) && (fs.statSync(f).isDirectory() ? fs.readdirSync(f).length : fs.statSync(f).size) > 0;
const touch = (...files) => { const now = new Date(); for (const f of files) fs.utimesSync(f, now, now); };

function hashOf(...paths) {
  const h = crypto.createHash("sha256");
  const add = (p, name) => {
    if (fs.statSync(p).isDirectory()) for (const e of fs.readdirSync(p).sort()) add(path.join(p, e), `${name}/${e}`);
    else h.update(name).update(fs.readFileSync(p));
  };
  for (const p of paths) add(p, path.basename(p));
  return h.digest("hex").slice(0, 24);
}

// The real tools. Tests pass stand-ins.
function tools(root) {
  const run = (cmd, args, opt = {}) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 28, ...opt });
  const python = () => {
    const local = path.join(process.env.LOCALAPPDATA || "", "Programs", "Python", "Python311", "python.exe");
    return process.env.STUDIO_PYTHON || (fs.existsSync(local) ? local : "python");
  };
  const must = (r, what) => {
    if (r.status !== 0) throw new Error(`${what} failed: ${(r.stderr || r.stdout || r.error?.message || "").trim().slice(-1500)}`);
    return r;
  };
  return {
    align: (wav, lines, out) => must(run(python(), ["-I", path.join(studioDir, "v2", "align.py"), wav, lines, out], { env: { ...process.env, PYTHONIOENCODING: "utf-8" } }), "Alignment"),
    tts: () => must(run(process.execPath, [path.join(studioDir, "tts.mjs")]), "Voice-over"),
    cloud: (args) => {
      const r = run(process.execPath, [path.join(studioDir, "cloud.mjs"), ...args], { stdio: "inherit" });
      if (r.status === 3) throw Object.assign(new Error("STILL RENDERING on GitHub. Run the step again later; nothing is sent twice."), { pending: true });
      if (r.status !== 0) throw new Error(`cloud.mjs ${args[0]} failed (see above). Rendering on this computer needs the CEO's word.`);
    },
    publish: (args) => {
      if (!fs.existsSync(PUBLISH)) throw new Error(`Publish script not found: ${PUBLISH}. Set CMS_PUBLISH_SCRIPT.`);
      return run(process.execPath, [PUBLISH, ...args]);
    },
  };
}

// Renders only when the inputs changed. A job sent to GitHub is collected, never sent again.
function render(d, manifestFile, key, hash, outputs, send) {
  const manifest = readJson(manifestFile, {});
  const entry = manifest[key];
  const ready = () => outputs.every(ok);
  if (entry?.hash === hash && entry.done && ready()) return touch(...outputs.filter((f) => fs.statSync(f).isFile()));
  if (entry?.hash === hash && !entry.done) {
    d.cloud(["collect"]);
    if (!ready()) throw Object.assign(new Error("STILL RENDERING on GitHub. Run the step again later."), { pending: true });
  } else {
    for (const f of outputs) fs.rmSync(f, { recursive: true, force: true });
    manifest[key] = { hash, done: false };
    writeJson(manifestFile, manifest);
    try { send(); } catch (e) {
      if (!e.pending) { delete manifest[key]; writeJson(manifestFile, manifest); }
      throw e;
    }
  }
  if (!ready()) throw new Error(`The render did not produce ${outputs.map((f) => path.basename(f)).join(", ")}`);
  manifest[key] = { hash, done: true };
  writeJson(manifestFile, manifest);
}

const load = (job) => ({
  story: readJson(path.join(job.dir, "3-storyboard", "storyboard.json")),
  voice: readJson(path.join(job.dir, "2b-voice", "voice.json")),
  claims: readJson(path.join(job.dir, "2-script", "claims.json")),
});

// Builds the page next to the old one and swaps it in only when something differs.
function build(root, job, story, voice, stage) {
  const src = path.join(job.dir, stage, "src"), fresh = `${src}.new`;
  assemble(root, job.dir, story, voice, fresh);
  if (ok(src) && contentHash(fresh) === contentHash(src)) { fs.rmSync(fresh, { recursive: true, force: true }); return src; }
  fs.rmSync(src, { recursive: true, force: true });
  fs.renameSync(fresh, src);
  return src;
}
// The hash of a folder's contents, whatever the folder is called.
const contentHash = (dir, ...more) => hashOf(...fs.readdirSync(dir).sort().map((e) => path.join(dir, e)), ...more);

const STEPS = {
  voice(root, job, d, n) {
    const at = (...p) => path.join(job.dir, ...p), wav = at("2b-voice", "voice.wav"), meta = at("2b-voice", "voice.json"), lines = at("2b-voice", "voice-lines.txt");
    fs.copyFileSync(at("2-script", "voice-lines.txt"), lines);
    if (n.voice === "api") return d.tts();
    const audio = path.join(root, n.audio), hash = hashOf(audio, lines), seen = readJson(at("2b-voice", "manifest.json"), {});
    if (seen.hash === hash && ok(wav) && ok(meta)) return touch(wav, meta);
    ffmpeg(["-i", audio, "-ar", "48000", "-c:a", "pcm_s24le", wav]); // speed, pitch and words untouched
    d.align(wav, lines, meta);
    writeJson(at("2b-voice", "manifest.json"), { hash });
  },

  preview(root, job, d) {
    const { story, voice, claims } = load(job);
    const problems = validateStoryboard(root, story, { voice, claims, jobDir: job.dir });
    if (problems.length) return problems.map((p, i) => `[S${i + 1}] (high) storyboard.json: ${p} | expected: a valid storyboard | evidence: preview check`);
    const stage = path.join(job.dir, "4-animatic"), manifest = path.join(stage, "manifest.json");
    const src = build(root, job, story, voice, "4-animatic"), stills = path.join(stage, "stills"), video = path.join(stage, "animatic.mp4");
    const frames = sampleFrames(story, voice);
    render(d, manifest, "stills", contentHash(src), [stills], () => d.cloud(["stills", src, frames.join(","), "--out", stills]));
    render(d, manifest, "video", contentHash(src, path.join(job.dir, "2b-voice", "voice.wav")), [video], () => d.cloud(["video", src, "--out", video]));

    const shots = sceneHashes(story, voice), file = path.join(stage, "shots.json"), before = readJson(file, {});
    const changed = Object.keys(shots).filter((k) => before[k] !== shots[k]);
    writeJson(file, shots);
    fs.writeFileSync(path.join(stage, "preview.md"), [
      "# Preview", "", `Changed since the last preview: ${changed.join(", ") || "nothing"}`, "",
      "| Shot | Time | Template and camera |", "|---|---|---|",
      ...story.scenes.map((s) => `| ${s.id} | ${s.start}-${s.end}s | ${s.template}, ${s.camera} |`),
      "", `Stills (frames ${frames.join(", ")}): 4-animatic/stills/`, "Timed draft with the approved voice and captions: 4-animatic/animatic.mp4", "",
    ].join("\n"));
  },

  render(root, job, d) {
    const { story, voice } = load(job), stage = path.join(job.dir, "5-animation"), video = path.join(stage, "animation.mp4");
    const src = build(root, job, story, voice, "5-animation");
    render(d, path.join(stage, "manifest.json"), "video", contentHash(src, path.join(job.dir, "2b-voice", "voice.wav")), [video],
      () => d.cloud(["video", src, "--out", video, "--quality", "full"]));
  },

  post(root, job) {
    const { story, voice, claims } = load(job), at = (...p) => path.join(job.dir, ...p);
    const video = at("5-animation", "animation.mp4"), mix = at("6-post", "mix.wav"), final = at("6-post", "final.mp4"), raw = at("6-post", "raw.wav");
    const cues = story.sfx || [];
    const inputs = cues.flatMap((c) => ["-i", path.join(root, "studio", "assets", "sfx", c.file)]);
    const chains = cues.map((c, i) => `[${i + 1}:a]aresample=48000,volume=${c.gainDb ?? -12}dB,adelay=${Math.round(c.at * 1000)}:all=1[s${i}]`);
    const filter = [...chains, `[0:a]${cues.map((_, i) => `[s${i}]`).join("")}amix=inputs=${cues.length + 1}:duration=first:normalize=0[out]`].join(";");
    ffmpeg(["-i", at("2b-voice", "voice.wav"), ...inputs, "-filter_complex", filter, "-map", "[out]", "-ar", "48000", raw]);
    // Two passes of loudnorm: measure, then apply. The peak target leaves room for the AAC encoder.
    const target = "I=-14:TP=-2:LRA=11";
    const first = measure(raw, target);
    ffmpeg(["-i", raw, "-af", `loudnorm=${target}:measured_I=${first.input_i}:measured_TP=${first.input_tp}:measured_LRA=${first.input_lra}:measured_thresh=${first.input_thresh}:offset=${first.target_offset}:linear=true`, "-ar", "48000", mix]);
    fs.rmSync(raw);
    ffmpeg(["-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "apad", "-t", String(voice.seconds), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", final]);

    const v = probe(final, "v:0", "width,height,avg_frame_rate,codec_name,pix_fmt"), seconds = Number(probe(final, null, "duration").duration), sound = measure(final, target);
    const lufs = Number(sound.input_i), peak = Number(sound.input_tp);
    const black = spawnSync("ffmpeg", ["-i", final, "-vf", "blackdetect=d=0.5", "-an", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/black_start:[\d.]+/g) || [];
    const faults = [
      (v.width !== 1080 || v.height !== 1920) && `size ${v.width}x${v.height}`,
      v.avg_frame_rate !== "30/1" && `frame rate ${v.avg_frame_rate}`,
      (v.codec_name !== "h264" || v.pix_fmt !== "yuv420p") && `codec ${v.codec_name} ${v.pix_fmt}`,
      Math.abs(seconds - voice.seconds) > 0.1 && `duration ${seconds}s, voice ${voice.seconds}s`,
      Math.abs(lufs + 14) > 1.5 && `loudness ${lufs} LUFS`,
      peak > -1 && `true peak ${peak} dB`,
    ].filter(Boolean);
    const qa = at("6-post", "qa");
    fs.rmSync(qa, { recursive: true, force: true });
    fs.mkdirSync(qa, { recursive: true });
    for (const s of story.scenes) ffmpeg(["-ss", String((s.start + (s.end - s.start) * 0.7).toFixed(3)), "-i", final, "-frames:v", "1", path.join(qa, `${s.id}.png`)]);
    const shots = sceneHashes(story, voice), file = at("6-post", "shots.json"), before = readJson(file, {});
    writeJson(file, shots);
    fs.writeFileSync(at("6-post", "qa.md"), [
      "# Final cut checks", "", `Result: ${faults.length ? "FAILED: " + faults.join("; ") : "passed"}`,
      `- ${v.width}x${v.height}, ${v.avg_frame_rate} fps, ${v.codec_name}, ${seconds}s (voice ${voice.seconds}s)`,
      `- loudness ${lufs} LUFS, true peak ${peak} dB`,
      `- black stretches: ${black.join(", ") || "none"}`,
      `- changed since the last check: ${Object.keys(shots).filter((k) => before[k] !== shots[k]).join(", ") || "nothing"}`,
      `- stills, one per shot: 6-post/qa/`,
      "", "These checks do not judge the picture, the facts or how it sounds.",
      "", "## Claims on screen", ...claims.claims.map((c) => `- ${c.id}: ${c.text} (${c.url}, checked ${c.checked})`), "",
    ].join("\n"));
    if (faults.length) throw new Error(`Final cut checks failed: ${faults.join("; ")}. See 6-post/qa.md.`);
  },

  delivery(root, job, d, n) {
    const at = (...p) => path.join(job.dir, ...p), packaging = at("7-delivery", "packaging.md"), thumb = at("7-delivery", "thumbnail.png");
    const issue = (text) => [`[D1] (high) 7-delivery: ${text.replace(/\s+/g, " ").slice(0, 600)} | expected: the publish dry run passes | evidence: delivery step`];
    const size = probe(thumb, "v:0", "width,height");
    if (size.width !== 1080 || size.height !== 1920) return issue(`thumbnail.png is ${size.width}x${size.height}, not 1080x1920`);
    const r = d.publish(["--packaging", packaging, "--publish-date", new Date().toISOString().slice(0, 10), "--dry-run"]);
    if (r.status !== 0) return issue(`dry run refused: ${r.stderr || r.stdout}`);
    let parsed;
    try { parsed = JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))); } catch { return issue("the dry run printed no JSON"); }
    const AI_LINE = "Voice: AI-generated with Speechify, not a human voice.";
    // An owner's own recording may also be AI: the request says so with the line `AI voice: yes`.
    if (n.voice === "api" || /^AI voice:\s*yes/im.test(fs.readFileSync(at("request.md"), "utf8"))) {
      const bad = ["description", "caption"].filter((k) => !String(parsed[k] ?? "").trimEnd().endsWith(AI_LINE));
      if (bad.length) return issue(`the last line of ${bad.join(" and ")} must be "${AI_LINE}"`);
    }
    const { story, claims } = load(job);
    const key = `${job.id.replace(/^\d{4}-\d{2}-\d{2}-/, "")}-<YYYY-MM-DD>`;
    fs.writeFileSync(at("7-delivery", "delivery.md"), [
      "# Delivery", "", "Upload-ready. **Nothing has been published.** Publish only on the CEO's explicit word.", "",
      "## Files", "- 6-post/final.mp4", "- 7-delivery/thumbnail.png", "- 7-delivery/packaging.md", "",
      "## Publish command", "```", `node --env-file="D:\\dev\\content-management-service\\.env" "${PUBLISH}" --packaging "${packaging}" --publish-date <YYYY-MM-DD> --idempotency-key "${key}" --privacy public --confirm-approved --json`, "```",
      `Idempotency key: \`${key}\``, "Platforms: youtube, instagram", "",
      "## Guards to re-run at publish time",
      ...(claims.claims.filter((c) => c.recheck).map((c) => `- ${c.id}: ${c.text} (recheck ${c.url})`)), "- Dry run of the command above (`--dry-run` instead of `--confirm-approved`).", "",
      "## Third-party assets", ...(story.assets || []).map((a) => `- ${a.file}: ${a.licence}, ${a.source}`), ...(story.sfx || []).map((c) => `- studio/assets/sfx/${c.file}: see studio/assets/LICENSES.md`), "",
    ].join("\n"));
  },
};

function probe(file, stream, entries) {
  const out = JSON.parse(execFileSync("ffprobe", ["-v", "error", ...(stream ? ["-select_streams", stream] : []), "-show_entries", `${stream ? "stream" : "format"}=${entries}`, "-of", "json", file]).toString());
  return stream ? out.streams[0] : out.format;
}
function measure(file, target) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vn", "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  const json = r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/)?.[0];
  if (!json) throw new Error(`Could not measure the loudness of ${path.basename(file)}`);
  return JSON.parse(json);
}

export function runStep(root, stand) {
  const n = next(root);
  if (n.status !== "RUN_STEP") throw new Error(`No deterministic step to run now: ${n.status}`);
  const job = current(root);
  note(root, `start run ${n.run}`);
  const issues = STEPS[n.run](root, job, stand || tools(root), n);
  return issues ? failRun(root, issues) : completeRun(root);
}
