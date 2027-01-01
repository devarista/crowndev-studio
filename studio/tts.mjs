// Speechify voice-over. Runs only during the voice stage, i.e. after the CEO approved the script and chose the API.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { current, next } from "./lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const api = process.env.SPEECHIFY_API_URL || "https://api.speechify.ai";

function key() {
  if (process.env.SPEECHIFY_API_KEY) return process.env.SPEECHIFY_API_KEY;
  const env = path.join(root, ".env");
  const m = fs.existsSync(env) && fs.readFileSync(env, "utf8").match(/^SPEECHIFY_API_KEY=(.*)$/m);
  if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  throw new Error("SPEECHIFY_API_KEY is not set. The CEO adds it to .env in the project root.");
}

function chunks(text, max = 1900) {
  const out = [""];
  for (const s of text.split(/(?<=[.!?。])\s+|\n+/).filter(Boolean)) {
    if (s.length > max) throw new Error("A sentence is too long; split it in voice-lines.txt.");
    if ((out.at(-1) + " " + s).length > max) out.push("");
    out[out.length - 1] = (out.at(-1) + " " + s).trim();
  }
  return out;
}

async function main() {
  const job = current(root);
  if (!job) throw new Error("No open job.");
  const n = next(root);
  if (n.status === "ASK_VOICE_SOURCE") throw new Error("The CEO has not chosen the voice source yet: their own audio or the API.");
  if (n.stage !== "Voice direction and Voice-over" || !["owner", "run"].includes(n.task))
    throw new Error("Voice can only be generated in the voice-over stage, after the script is approved.");
  if (n.voice !== "api") throw new Error("The CEO supplied their own recording for this job, so Speechify is not used.");
  const dir = path.join(job.dir, "2b-voice");
  const text = fs.readFileSync(path.join(dir, "voice-lines.txt"), "utf8").trim();
  const cfg = JSON.parse(fs.readFileSync(path.join(root, "studio", "voice.json"), "utf8"));
  if (!cfg.voice_id) throw new Error("Set voice_id in studio/voice.json (CEO picks the voice).");
  const hash = crypto.createHash("sha256").update(text + JSON.stringify(cfg)).digest("hex");
  const meta = path.join(dir, "voice.json"), wav = path.join(dir, "voice.wav");
  if (!process.argv.includes("--force") && fs.existsSync(wav) && fs.existsSync(meta) && JSON.parse(fs.readFileSync(meta)).hash === hash) {
    const now = new Date();
    for (const f of [wav, meta]) fs.utimesSync(f, now, now); // checked now, so `done` accepts them as this step's output
    console.log("Unchanged script and voice: kept the existing voice.wav (no quota used).");
    return;
  }
  const parts = [], marks = [];
  let offset = 0, billed = 0;
  for (const [i, input] of chunks(text).entries()) {
    const res = await fetch(`${api}/v1/audio/speech`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input, voice_id: cfg.voice_id, model: cfg.model || "simba-3.2", audio_format: "wav", ...(cfg.language && { language: cfg.language }), ...(cfg.options && { options: cfg.options }) }),
    });
    if (!res.ok) throw new Error(`Speechify ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = await res.json();
    const file = path.join(dir, `part${i}.wav`);
    fs.writeFileSync(file, Buffer.from(j.audio_data, "base64"));
    const secs = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());
    // Speech mark times look like milliseconds; the docs do not state the unit.
    for (const w of j.speech_marks?.chunks || []) marks.push({ word: w.value, start: offset + w.start_time / 1000, end: offset + w.end_time / 1000 });
    offset += secs; billed += j.billable_characters_count || 0; parts.push(file);
  }
  const list = path.join(dir, "parts.txt");
  fs.writeFileSync(list, parts.map((p) => `file '${path.basename(p)}'`).join("\n"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-ar", "48000", wav]);
  [...parts, list].forEach((p) => fs.unlinkSync(p));
  // Speechify has no speed option, so speed is applied here and the word times are scaled to match.
  const speed = cfg.speed ?? 1;
  if (speed !== 1) {
    const fast = path.join(dir, "fast.wav");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-filter:a", `atempo=${speed}`, fast]);
    fs.renameSync(fast, wav);
    for (const w of marks) { w.start /= speed; w.end /= speed; }
    offset /= speed;
  }
  fs.writeFileSync(meta, JSON.stringify({ hash, voice_id: cfg.voice_id, billed_characters: billed, seconds: offset, words: marks }, null, 2));
  console.log(`voice.wav: ${offset.toFixed(1)}s, ${billed} characters billed.`);
}
main().catch((e) => { console.error("TTS: " + e.message); process.exit(1); });
