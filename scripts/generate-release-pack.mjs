// Checks a rendered video and writes everything needed to review and publish it.
//
//   node scripts/generate-release-pack.mjs --project examples/ci-test --video out/video.mp4 --out out/release-pack
//
// Optional: --quality draft --fps 30. Needs ffmpeg and ffprobe. Node built-ins only.
// Reads two optional files from the project: release.json (publishing text) and credits.json (asset licences).
// Exits 1 when an automated gate fails, after all files are written, so the pack can always be downloaded.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const REVIEW = "NEEDS REVIEW";
const { values: args } = parseArgs({
  options: {
    project: { type: "string", default: "examples/ci-test" },
    video: { type: "string", default: "out/video.mp4" },
    out: { type: "string", default: "out/release-pack" },
    quality: { type: "string", default: "draft" },
    fps: { type: "string", default: "30" },
  },
});
const { project, video, out } = args;
const env = process.env;

const run = (cmd, argv) => spawnSync(cmd, argv, { encoding: "utf8", maxBuffer: 1 << 26 });
const git = (...argv) => run("git", argv).stdout?.trim() || null;
function readJson(name, fallback) {
  const file = path.join(project, name);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
}
const cell = (value) => String(value).replaceAll("|", "\\|").replace(/\s*\n\s*/g, " ");
const table = (head, rows) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.map(cell).join(" | ")} |`).join("\n");
const list = (items) => items.map((item) => `- ${item}`).join("\n");

// --- What the project says the video should be ---

const html = fs.readFileSync(path.join(project, "index.html"), "utf8");
const root = html.match(/<[^>]*\bdata-composition-id=[^>]*>/)?.[0] ?? "";
const rootNumber = (name) => Number(root.match(new RegExp(`\\b${name}="([\\d.]+)"`))?.[1]) || null;
const expected = {
  duration: rootNumber("data-duration"),
  width: rootNumber("data-width"),
  height: rootNumber("data-height"),
  fps: Number(args.fps),
};
const release = readJson("release.json", {});
const credits = readJson("credits.json", []);

// --- What the video is ---

function probe() {
  if (!fs.existsSync(video) || fs.statSync(video).size === 0) return { error: "The video file is missing or empty" };
  const result = run("ffprobe", ["-v", "error", "-show_format", "-show_streams", "-of", "json", video]);
  if (result.status !== 0) return { error: result.stderr?.trim() || result.error?.message || "ffprobe failed" };
  const { format, streams } = JSON.parse(result.stdout);
  const picture = streams.find((s) => s.codec_type === "video");
  if (!picture) return { error: "The file has no video stream" };
  const sound = streams.find((s) => s.codec_type === "audio");
  const [num, den] = picture.avg_frame_rate.split("/").map(Number);
  return {
    duration: Number(format.duration),
    width: picture.width,
    height: picture.height,
    fps: Math.round((num / den) * 1000) / 1000,
    frames: Number(picture.nb_frames) || null,
    videoCodec: `${picture.codec_name} (${picture.pix_fmt})`,
    audioCodec: sound?.codec_name ?? null,
    bytes: fs.statSync(video).size,
    sha256: createHash("sha256").update(fs.readFileSync(video)).digest("hex"),
  };
}

/** Difference between the darkest and brightest pixel of the first frame; a blank frame is close to 0. */
function firstFrameContrast() {
  const { stdout } = run("ffmpeg", [
    "-v", "error", "-i", video, "-frames:v", "1", "-vf", "signalstats,metadata=mode=print:file=-", "-f", "null", "-",
  ]);
  const level = (name) => Number(stdout?.match(new RegExp(`signalstats\\.${name}=([\\d.]+)`))?.[1]);
  return level("YMAX") - level("YMIN");
}

const facts = probe();

// --- Automated gates ---

const gates = [];
const gate = (name, want, got, pass) => gates.push({ name, want, got, result: pass ? "PASS" : "FAIL" });
if (facts.error) {
  gate("Video file", "A playable video", facts.error, false);
} else {
  const megabytes = facts.bytes / 1e6;
  const contrast = firstFrameContrast();
  gate("Duration", `${expected.duration ?? "?"} s`, `${facts.duration.toFixed(2)} s`, Math.abs(facts.duration - expected.duration) <= 0.1);
  gate("Resolution", `${expected.width}x${expected.height}`, `${facts.width}x${facts.height}`, facts.width === expected.width && facts.height === expected.height);
  gate("Vertical 9:16", "9:16", `${facts.width}:${facts.height}`, facts.width * 16 === facts.height * 9);
  gate("Frame rate", `${expected.fps} fps`, `${facts.fps} fps`, Math.abs(facts.fps - expected.fps) < 0.01);
  gate("File size", "Over 0, up to 250 MB", `${megabytes.toFixed(2)} MB`, facts.bytes > 0 && megabytes <= 250);
  gate("First frame is not blank", "Contrast above 40 of 255", String(contrast), contrast > 40);
  const wantsSilence = release.audio === "none";
  gate("Audio stream", wantsSilence ? "None (silent on purpose)" : "Present", facts.audioCodec ?? "None", wantsSilence === !facts.audioCodec);
}
const failed = gates.filter((g) => g.result === "FAIL").length;

const manual = [
  "Hook: the first 2 seconds make sense and hold attention without sound",
  "Pacing: every line can be read once, and no part drags",
  "Captions: spelling, timing and position are right, or none are needed",
  "Visual defects: no flicker, clipping, missing textures or jumps between frames",
  "Colour and 3D: brand colours are right, and models look correct from every angle shown",
  "Safe areas: nothing important sits under the buttons and captions of the target apps",
  "Full playback on a phone",
];

// --- Assets and licences ---

const ASSET = /\.(glb|gltf|bin|hdr|exr|png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|mp3|wav|ogg|m4a|aac|flac|woff2?|ttf|otf|m?js|wasm|lottie)$/i;
const SKIP = new Set(["node_modules", ".hyperframes", "renders", "out"]);
function assetsIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return assetsIn(file);
    return ASSET.test(entry.name) ? [path.relative(project, file).replaceAll("\\", "/")] : [];
  });
}
const covers = (entry, file) => entry.files.some((f) => (f.endsWith("/") ? file.startsWith(f) : f === file));
// Scripts next to index.html are the project's own code. Everything else must be credited.
const files = assetsIn(project).filter((file) => !/^[^/]+\.m?js$/.test(file)).sort();
const uncredited = files.filter((file) => !credits.some((entry) => covers(entry, file)));
const creditRows = credits.map((c) => [
  c.name ?? REVIEW, c.files.join(", "), c.creator ?? REVIEW, c.source ?? REVIEW, c.licence ?? REVIEW,
  // CC BY needs a credit line, so having none is an open question rather than "not required".
  c.descriptionCredit ?? (/^CC.BY/i.test(c.licence ?? "") ? REVIEW : (c.attribution ?? REVIEW)),
]);
const packages = Object.entries(readJson("package.json", {}).dependencies ?? {});
const outside = [...new Set([...html.matchAll(/(?:src|href)="((?:https?:)?\/\/[^"]+)"/g)].map((m) => m[1]))];
const needsReview =
  uncredited.length + packages.length + outside.length + creditRows.flat().filter((value) => value === REVIEW).length;
const voice = release.voiceover ?? (facts.audioCodec ? `${REVIEW}: the video has sound, but release.json does not say what the voice is` : "None");

// --- Publishing text ---

const pageTitle = html.match(/<title>([^<]*)<\/title>/)?.[1].trim();
// Licences such as CC BY need their credit line in the description.
const creditLines = credits.map((c) => c.descriptionCredit).filter(Boolean);
const metadata = {
  titles: release.titles ?? [pageTitle || REVIEW],
  description: [release.description ?? REVIEW, ...creditLines].join("\n\n"),
  hashtags: release.hashtags ?? [],
  tags: release.tags ?? [],
  platforms: release.platforms ?? ["YouTube Shorts", "TikTok", "Instagram Reels"],
  aspectRatio: "9:16",
  resolution: facts.error ? null : `${facts.width}x${facts.height}`,
  durationSeconds: facts.duration ?? null,
  uploadSlot: release.uploadSlot ?? REVIEW,
  pinnedComment: release.pinnedComment ?? REVIEW,
};

// --- Build info ---

const seconds = Number(env.RENDER_SECONDS) || null;
const manifest = {
  project,
  branch: env.GITHUB_REF_NAME || git("rev-parse", "--abbrev-ref", "HEAD"),
  commit: env.GITHUB_SHA || git("rev-parse", "HEAD"),
  createdAt: new Date().toISOString(),
  workflowRunId: env.GITHUB_RUN_ID ?? null,
  workflowRunUrl: env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : null,
  render: { quality: args.quality, fps: expected.fps, hyperframes: env.HYPERFRAMES_VERSION ?? null, flags: env.RENDER_FLAGS ?? null, seconds },
  video: facts.error ? { file: path.basename(video), error: facts.error } : { file: path.basename(video), ...facts },
  gates: { passed: gates.length - failed, failed },
};

// --- Write the pack ---

const gateTable = table(["Gate", "Expected", "Found", "Result"], gates.map((g) => [g.name, g.want, g.got, g.result]));
const verdict = failed ? `**${failed} of ${gates.length} automated gates failed.**` : `**All ${gates.length} automated gates passed.**`;
const licenceNote = needsReview ? `**${needsReview} licence item(s) need review.**` : "Every asset has a recorded source and licence.";
const notes = release.notes?.length ? `\n## Notes\n\n${list(release.notes)}\n` : "";
const checklist = manual.map((item) => `- [ ] ${item}`).join("\n");

const pack = {
  "review-gates.md": `# Review gates: ${metadata.titles[0]}

${verdict}

## Automated

${gateTable}

## Manual sign-off

${checklist}

Reviewed by: ____________  Date: ____________
${notes}`,

  "licenses-and-credits.md": `# Licences and credits

${licenceNote}

## Assets and code in the video

${creditRows.length ? table(["Name", "Files", "Creator", "Source", "Licence", "Attribution"], creditRows) : "Nothing is recorded in credits.json."}

## ${REVIEW}

${needsReview ? list([
    ...uncredited.map((file) => `${file}: no source or licence in credits.json`),
    ...packages.map(([name, version]) => `npm package ${name}@${version}: check its licence`),
    ...outside.map((url) => `${url}: loaded from another site; check its licence and bundle it`),
    ...creditRows.filter((row) => row.includes(REVIEW)).map((row) => `${row[1]}: details missing in credits.json (CC BY also needs descriptionCredit)`),
  ]) : "Nothing."}

## Voice-over

${voice}

## Render tools (not part of the video)

${list([`HyperFrames ${env.HYPERFRAMES_VERSION ?? ""}`.trim() + ", Apache-2.0, https://www.npmjs.com/package/hyperframes", "FFmpeg, LGPL/GPL, https://ffmpeg.org"])}
`,

  "upload-plan.md": `# Upload plan

## Title options

${list(metadata.titles)}

## Description

${metadata.description}

${metadata.hashtags.join(" ")}

## Tags

${metadata.tags.join(", ") || REVIEW}

## Where and when

- Platforms: ${metadata.platforms.join(", ")}
- Format: ${metadata.aspectRatio}, ${metadata.resolution ?? "unknown size"}
- Suggested slot: ${metadata.uploadSlot}

## Pinned comment

${metadata.pinnedComment}

## Before publishing

- [ ] review-gates.md is signed off
- [ ] licenses-and-credits.md has nothing left to review
`,

  "metadata.json": `${JSON.stringify(metadata, null, 2)}\n`,
  "render-manifest.json": `${JSON.stringify(manifest, null, 2)}\n`,
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const [name, text] of Object.entries(pack)) fs.writeFileSync(path.join(out, name), text);

const summary = `## Review gates: ${metadata.titles[0]}

${verdict} ${licenceNote}

${gateTable}

**Manual sign-off**

${checklist}
${notes}
Project \`${project}\`, quality \`${args.quality}\`${seconds ? `, rendered in ${seconds} s` : ""}${facts.sha256 ? `, SHA-256 \`${facts.sha256}\`` : ""}
`;
if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
console.log(summary);
if (failed) process.exitCode = 1;
