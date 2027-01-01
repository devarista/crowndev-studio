// Storyboard validation, assembly into a renderer page, and deterministic frames.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assemble, captionPhrases, sampleFrames, sceneHashes, validateClaims, validateStoryboard } from "./v2/storyboard.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = path.join(root, "studio", "presets", "flat-industrial-2d", "fixture");
const read = (f) => JSON.parse(readFileSync(path.join(fixture, f), "utf8"));
const story = () => read("storyboard.json");
const voice = () => read("voice.json");
const claims = () => read("claims.json");
const issues = (s, v = voice(), c = claims()) => validateStoryboard(root, s, { voice: v, claims: c, jobDir: fixture }).join("\n");

function built(t, s = story()) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "studio-src-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assemble(root, fixture, s, voice(), dir);
  writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  return dir;
}
// The page measures text with a canvas; a fixed width per letter keeps frames comparable outside a browser.
globalThis.document = { createElement: () => ({ getContext: () => ({ set font(f) { this.size = Number(f.match(/(\d+)px/)[1]); }, measureText(s) { return { width: s.length * this.size * 0.56 }; } }) }) };
async function page(dir) {
  const m = await import(pathToFileURL(path.join(dir, "topic", "scenes.js")));
  const data = (await import(pathToFileURL(path.join(dir, "topic", "story.js")))).default;
  return { frames: m.load(data, voice()), scene: m.scene };
}

test("the fixture storyboard uses every template and is valid", () => {
  assert.equal(issues(story()), "");
  const preset = JSON.parse(readFileSync(path.join(root, "studio", "presets", "flat-industrial-2d", "preset.json"), "utf8"));
  assert.deepEqual([...new Set(story().scenes.map((s) => s.template))].sort(), Object.keys(preset.templates).sort());
});

test("unknown templates, cameras, styles, versions and extra keys are refused", () => {
  const bad = (change, expected) => { const s = story(); change(s); assert.match(issues(s), expected); };
  bad((s) => { s.scenes[0].template = "explosion"; }, /template "explosion"/);
  bad((s) => { s.scenes[0].camera = "orbit"; }, /camera/);
  bad((s) => { s.style = "neon-blueprint"; }, /renderer/);
  bad((s) => { s.presetVersion = "0.9.0"; }, /presetVersion/);
  bad((s) => { s.scenes[0].code = "alert(1)"; }, /code/);
  bad((s) => { s.scenes[0].data.extra = 1; }, /extra/);
});

test("a drawn object must be one the preset has", () => {
  const s = story(); s.scenes[1].data.left.object = "dragon";
  assert.match(issues(s), /dragon/);
});

const works = (s) => s.scenes.find((x) => x.template === "works");
test("works events are checked: kind, fields, cue word and order", () => {
  const bad = (change, expected) => { const s = story(); change(works(s).data.events, s); assert.match(issues(s), expected); };
  bad((e) => { e[0].do = "explode"; }, /explode/);
  bad((e) => { delete e[0].text; }, /text: missing/);
  bad((e) => { e[0].on = "cabinet#3"; }, /cabinet#3/);
  bad((e) => { e.splice(e.findIndex((x) => x.do === "scores"), 1); }, /before any scores/);
  bad((e, s) => { works(s).lights.off = "banana"; }, /banana/);
});

test("timing must be unbroken and end with the voice", () => {
  const gap = story(); gap.scenes[1].start += 1;
  assert.match(issues(gap), /starts at/);
  const short = story(); short.scenes.at(-1).end -= 2;
  assert.match(issues(short), /voice/);
});

test("text that does not fit, unknown claims and unsourced values are refused", () => {
  const long = story(); long.scenes[0].data.lines[0] = "A headline far too long to fit";
  assert.match(issues(long), /characters/);
  const claim = story(); claim.scenes[0].claims = ["F99"];
  assert.match(issues(claim), /F99/);
  const bars = story(); delete bars.scenes.find((s) => s.template === "bars").data.bars[0].claim;
  assert.match(issues(bars), /claim/);
});

test("an item cue must be a word spoken inside its scene", () => {
  const s = story(); s.scenes.find((x) => x.template === "flow").data.nodes[0].on = "banana";
  assert.match(issues(s), /banana/);
});

test("an asset needs a file inside the job and an allowed licence", () => {
  const s = story();
  s.assets = [{ id: "logo", file: "../../secret.svg", licence: "CC0", source: "https://example.org" }];
  assert.match(issues(s), /outside the job/);
  s.assets = [{ id: "logo", file: "icons/box.svg", licence: "CC-BY-NC", source: "https://example.org" }];
  assert.match(issues(s), /licence/);
});

test("claims need a real source and a check date", () => {
  assert.deepEqual(validateClaims(claims()), []);
  assert.match(validateClaims({ claims: [{ id: "F1", text: "x", url: "memory", checked: "today" }] }).join(), /url.*checked|url/);
  assert.match(validateClaims({ claims: [claims().claims[0], claims().claims[0]] }).join(), /twice/);
});

test("captions carry every spoken word once, 2 to 4 at a time", () => {
  const phrases = captionPhrases(voice().words);
  assert.equal(phrases.flatMap((p) => p[2].join(" ").split(" ")).length, voice().words.length);
  for (const [a, b, lines] of phrases) {
    const n = lines.join(" ").split(" ").length;
    assert.ok(n >= 2 && n <= 4, `${lines.join(" ")} has ${n} words`);
    assert.ok(b > a);
    assert.ok(lines.length <= 2);
  }
});

test("the assembled page draws every frame, the same in any order", async (t) => {
  const { frames, scene } = await page(built(t));
  assert.equal(frames, Math.round(voice().seconds * 30));
  const all = Array.from({ length: frames }, (_, f) => scene(f).pic + scene(f).cap);
  for (const svg of all) assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  for (let f = frames - 1; f >= 0; f -= 37) assert.equal(scene(f).pic + scene(f).cap, all[f], `frame ${f}`);
});

test("the camera gets close: at least half of the tour scenes is at zoom 1.8 or more", async (t) => {
  const { scene } = await page(built(t));
  const tour = story().scenes.filter((s) => s.camera === "tour");
  let close = 0, total = 0;
  for (const s of tour) for (let f = Math.round(s.start * 30); f < Math.round(s.end * 30); f++, total++) if (scene(f).zoom >= 1.8) close++;
  assert.ok(close / total >= 0.5, `${close}/${total}`);
});

// Regression frames: a change to a template or the look shows up here and needs a new preset version and a visual review.
test("the fixture frames match the recorded reference frames", async (t) => {
  const { scene } = await page(built(t));
  const frames = sampleFrames(story(), voice());
  const now = Object.fromEntries(frames.map((f) => [f, createHash("sha256").update(scene(f).pic + scene(f).cap).digest("hex").slice(0, 16)]));
  const file = path.join(fixture, "reference-frames.json");
  if (process.env.UPDATE_REFERENCE || !existsSync(file)) { mkdirSync(fixture, { recursive: true }); writeFileSync(file, JSON.stringify(now, null, 2)); }
  assert.deepEqual(now, JSON.parse(readFileSync(file, "utf8")));
});

test("only the changed shot gets a new hash", () => {
  const a = story(), b = story();
  b.scenes[2].data = structuredClone(b.scenes[2].data);
  b.scenes[2].camera = "hold";
  const x = sceneHashes(a, voice()), y = sceneHashes(b, voice());
  assert.deepEqual(Object.keys(x).filter((k) => x[k] !== y[k]), [b.scenes[2].id]);
});

test("the assembled folder is a renderer page that cloud.mjs accepts", (t) => {
  const dir = built(t);
  for (const f of ["index.html", "main.js", "look/camera.js", "fonts/Inter-800.woff2", "topic/story.js", "topic/scenes.js"]) assert.ok(existsSync(path.join(dir, f)), f);
});

test("the power cut turns the floor dark, and only what was in the photo comes back", async (t) => {
  const { scene } = await page(built(t));
  const s = works(story()), at = (word) => Math.round(voice().words.filter((w) => w.word === word && w.start >= s.start)[0].start * 30);
  const before = scene(at("out.") - 20), dark = scene(at("out.") + 40), after = scene(at("gone.") + 10);
  assert.equal(before.grain, "L");
  assert.equal(dark.grain, "D");
  assert.match(before.pic, />YOU</);
  assert.doesNotMatch(dark.pic, />YOU<|>ACE</);
  assert.equal(after.grain, "L");
  assert.match(after.pic, />ACE</);
  assert.doesNotMatch(after.pic, />YOU</);
});

test("every hatch or pattern a frame uses is defined in that frame", async (t) => {
  const { frames, scene } = await page(built(t));
  for (let f = 0; f < frames; f += 11) {
    const svg = scene(f).pic;
    for (const [, id] of svg.matchAll(/url\(#(h[sw][LDk]+)\)/g)) assert.ok(svg.includes(`id="${id}"`), `frame ${f}: ${id}`);
  }
});
