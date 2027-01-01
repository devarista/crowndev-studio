// V2 storyboard: validate the data, then assemble it with the preset's templates into a page for the studio renderer.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const FPS = 30;
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const inStudio = (root, ...p) => path.join(root, "studio", ...p);
const schema = new URL("../schemas/storyboard.schema.json", import.meta.url);
const sha = (v) => crypto.createHash("sha256").update(v).digest("hex").slice(0, 16);

const registry = (root) => {
  const file = inStudio(root, "presets", "registry.json");
  return fs.existsSync(file) ? readJson(file) : {};
};
export const v2Ready = (root, style) => ["approved", "pilot"].includes(registry(root)[style]?.v2);
export const preset = (root, style) => readJson(inStudio(root, "presets", style, "preset.json"));

// The part of JSON Schema the storyboard needs.
function shape(value, rule, where, out) {
  const type = Array.isArray(value) ? "array" : typeof value;
  if (rule.type && type !== rule.type) return out.push(`${where}: expected ${rule.type}`);
  if (rule.pattern && !new RegExp(rule.pattern).test(value)) out.push(`${where}: "${value}" does not match ${rule.pattern}`);
  if (rule.minimum !== undefined && value < rule.minimum) out.push(`${where}: below ${rule.minimum}`);
  if (rule.minItems && value.length < rule.minItems) out.push(`${where}: needs ${rule.minItems} or more`);
  if (rule.items && type === "array") value.forEach((v, i) => shape(v, rule.items, `${where}[${i}]`, out));
  if (type !== "object") return;
  for (const k of rule.required || []) if (!(k in value)) out.push(`${where}: "${k}" is missing`);
  for (const [k, v] of Object.entries(value)) {
    if (rule.properties?.[k]) shape(v, rule.properties[k], `${where}.${k}`, out);
    else if (rule.additionalProperties === false) out.push(`${where}: "${k}" is not allowed`);
  }
}

// A cue is a spoken word; "word#2" is its second time in the scene.
const cueAt = (words, cue) => {
  const [, word, nth] = cue.match(/^(.*?)(?:#(\d+))?$/);
  return words.filter((w) => (w.word ?? w) === word)[Number(nth ?? 1) - 1];
};

// Events of the works floor: each names what happens and the word it happens on.
function events(list, kinds, at, ctx, out) {
  const seen = { scores: false };
  const timed = list.map((e, i) => [e, i, typeof e?.on === "string" ? cueAt(ctx.timed, e.on) : undefined]);
  for (const [e, i, word] of [...timed].sort((a, b) => (a[2]?.start ?? 0) - (b[2]?.start ?? 0))) {
    const where = `${at}[${i}]`;
    const { on, do: kind, view, ...rest } = e ?? {};
    if (!kinds[kind]) { out.push(`${where}: there is no event "${kind}"`); continue; }
    if (typeof on !== "string" || (ctx.timed.length && !word)) out.push(`${where}: "${on}" is not spoken inside this scene`);
    if (view !== undefined && !kinds.look.target.choice.includes(view)) out.push(`${where}: there is no view "${view}"`);
    fields(rest, kinds[kind], where, ctx, out);
    if (kind === "scores") seen.scores = true;
    if (kind === "score" && !seen.scores) out.push(`${where}: a score before any scores are shown`);
  }
}

// What one template accepts in `data`.
function fields(data, spec, where, ctx, out) {
  for (const k of Object.keys(data)) if (!spec[k]) out.push(`${where}: "${k}" is not a field of this template`);
  for (const [k, rule] of Object.entries(spec)) {
    const v = data[k], at = `${where}.${k}`;
    if (v === undefined) {
      if (!rule.optional && !rule.cue && !rule.asset) out.push(`${at}: missing`);
    } else if (rule.cue) {
      if (ctx.words.length && !cueAt(ctx.words, String(v))) out.push(`${at}: "${v}" is not spoken inside this scene`);
    } else if (rule.asset) {
      if (!ctx.assets.has(v)) out.push(`${at}: unknown asset "${v}"`);
    } else if (rule.choice) {
      if (!rule.choice.includes(v)) out.push(`${at}: "${v}" is not one of ${rule.choice.join(", ")}`);
    } else if (rule.claim) {
      if (!ctx.claims.has(v)) out.push(`${at}: unknown claim "${v}"`);
    } else if (rule.number) {
      if (!Number.isFinite(v) || v < 0) out.push(`${at}: needs a number of 0 or more`);
    } else if (rule.list) {
      const [min, max] = rule.list;
      if (!Array.isArray(v) || v.length < min || v.length > max) out.push(`${at}: needs ${min} to ${max} entries`);
      else if (rule.event) events(v, rule.event, at, ctx, out);
      else v.forEach((x, i) => (rule.item ? fields(x ?? {}, rule.item, `${at}[${i}]`, ctx, out) : rule.each ? fields({ [i]: x }, { [i]: rule.each }, at, ctx, out) : text(x, rule.chars, `${at}[${i}]`, out)));
    } else if (rule.item) fields(v, rule.item, at, ctx, out);
    else text(v, rule.chars, at, out);
  }
}
function text(v, chars, at, out) {
  if (typeof v !== "string" || !v.trim()) out.push(`${at}: needs text`);
  else if (v.length > chars) out.push(`${at}: ${v.length} characters, at most ${chars} fit`);
}

export function validateClaims(data) {
  const out = [], seen = new Set();
  if (!Array.isArray(data?.claims) || !data.claims.length) return ["claims: the list is empty"];
  for (const c of data.claims) {
    const id = c.id || "?";
    if (!/^F\d+$/.test(id)) out.push(`${id}: claim ids look like F1`);
    if (seen.has(id)) out.push(`${id}: listed twice`);
    seen.add(id);
    if (!c.text) out.push(`${id}: text is missing`);
    if (!/^https?:\/\/\S+$/.test(c.url || "")) out.push(`${id}: url must be the source's web address`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.checked || "")) out.push(`${id}: checked must be the date, YYYY-MM-DD`);
  }
  return out;
}

const within = (dir, file) => path.resolve(dir, file).startsWith(path.resolve(dir) + path.sep);
const spoken = (voice, s) => voice.words.filter((w) => w.start >= s.start - 0.05 && w.start < s.end);

// `voice` and `claims` are checked against when given. Returns the problems, empty when there are none.
export function validateStoryboard(root, story, { voice, claims, jobDir } = {}) {
  const out = [];
  shape(story, readJson(schema), "storyboard", out);
  if (out.length) return out;
  if (!v2Ready(root, story.style)) return [`style "${story.style}" has no approved V2 renderer`];
  const p = preset(root, story.style);
  if (story.presetVersion !== p.version) out.push(`presetVersion "${story.presetVersion}" is not ${p.version}`);

  const assets = new Map();
  for (const a of story.assets || []) {
    assets.set(a.id, a);
    // Brand marks come from devicons (MIT), which the CEO requires for product videos.
    if (!/^(CC0|CC-BY)(-\d\.\d)?$/.test(a.licence) && !(a.licence === "MIT" && a.use === "brand-icon")) out.push(`asset ${a.id}: licence "${a.licence}" is not allowed`);
    if (jobDir && !within(jobDir, a.file)) out.push(`asset ${a.id}: ${a.file} is outside the job`);
    else if (jobDir && !fs.existsSync(path.join(jobDir, a.file))) out.push(`asset ${a.id}: ${a.file} does not exist`);
  }
  for (const c of story.sfx || []) {
    const ledger = inStudio(root, "assets", "LICENSES.md");
    if (path.basename(c.file) !== c.file || !fs.existsSync(ledger) || !fs.readFileSync(ledger, "utf8").includes(`\`${c.file}\``)) out.push(`sfx ${c.file}: not in studio/assets/LICENSES.md`);
    if (voice && c.at > voice.seconds) out.push(`sfx ${c.file}: starts after the voice ends`);
  }

  const known = new Set((claims?.claims || []).map((c) => c.id)), ids = new Set();
  let end = 0;
  for (const s of story.scenes) {
    const where = s.id;
    if (ids.has(s.id)) out.push(`${where}: id used twice`);
    ids.add(s.id);
    if (Math.abs(s.start - end) > 0.05) out.push(`${where}: starts at ${s.start}, the scene before ends at ${end}`);
    if (s.end - s.start < 1) out.push(`${where}: shorter than 1 second`);
    end = s.end;
    if (!p.cameras[s.camera]) out.push(`${where}: camera "${s.camera}" is not in this preset`);
    if (s.transition && !p.transitions[s.transition]) out.push(`${where}: transition "${s.transition}" is not in this preset`);
    for (const c of s.claims || []) if (claims && !known.has(c)) out.push(`${where}: unknown claim "${c}"`);
    const template = p.templates[s.template];
    if (!template) { out.push(`${where}: template "${s.template}" is not in this preset; ask for a specialist extension`); continue; }
    const words = voice ? spoken(voice, s).map((w) => w.word) : [];
    fields(s.data, template.data, `${where}.data`, { words, timed: voice ? spoken(voice, s) : [], assets, claims: claims ? known : { has: () => true } }, out);
    for (const k of ["off", "on"]) if (voice && s.lights?.[k] && !cueAt(words, s.lights[k])) out.push(`${where}.lights.${k}: "${s.lights[k]}" is not spoken inside this scene`);
  }
  if (voice && Math.abs(end - voice.seconds) > 0.2) out.push(`scenes end at ${end}s but the voice is ${voice.seconds}s long`);
  return out;
}

// Runs when an agent's step closes, so a bad file never moves on.
export function checkOutputs(root, jobDir, outputs) {
  const load = (f) => {
    try { return readJson(path.join(jobDir, f)); } catch (e) { throw new Error(`${f} is not valid JSON: ${e.message}`); }
  };
  const optional = (f) => (fs.existsSync(path.join(jobDir, f)) ? load(f) : undefined);
  for (const f of outputs) {
    let problems = [];
    if (f.endsWith("claims.json")) problems = validateClaims(load(f));
    if (f.endsWith("storyboard.json")) problems = validateStoryboard(root, load(f), { voice: optional("2b-voice/voice.json"), claims: optional("2-script/claims.json"), jobDir });
    if (problems.length) throw new Error(`${f}:\n${problems.join("\n")}`);
  }
}

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const deep = (v, f) => (typeof v === "string" ? f(v) : Array.isArray(v) ? v.map((x) => deep(x, f)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, f)])) : v);

// Caption phrases [first frame, end frame, lines] of 2 to 4 words, broken at punctuation where possible.
export function captionPhrases(words) {
  const groups = [[]];
  words.forEach((w, i) => {
    const g = groups.at(-1);
    g.push(w);
    const left = words.length - 1 - i;
    const stop = /[.?!,;:]$/.test(w.word) && g.length >= 2;
    const long = g.map((x) => x.word).join(" ").length + (words[i + 1]?.word.length ?? 0) > 38;
    if (left >= 2 && (g.length === 4 || stop || (long && g.length >= 2) || (left === 2 && g.length >= 2))) groups.push([]);
  });
  if (groups.at(-1).length === 0) groups.pop();
  return groups.map((g, i) => {
    const text = g.map((w) => w.word);
    let lines = [text.join(" ")];
    if (lines[0].length > 21 && text.length > 1) {
      const cut = text.map((_, k) => k).slice(1).sort((a, b) => Math.max(text.slice(0, a).join(" ").length, text.slice(a).join(" ").length) - Math.max(text.slice(0, b).join(" ").length, text.slice(b).join(" ").length))[0];
      lines = [text.slice(0, cut).join(" "), text.slice(cut).join(" ")];
    }
    const a = Math.round(g[0].start * FPS), next = groups[i + 1]?.[0].start, last = g.at(-1).end;
    const b = next !== undefined && next - last < 0.6 ? Math.round(next * FPS) : Math.round((last + 0.3) * FPS);
    return [a, Math.max(a + 1, b), lines];
  });
}

// The storyboard with frames, cue frames and inlined assets: everything one scene needs to draw.
function compiled(jobDir, story, voice) {
  const assets = Object.fromEntries((story.assets || []).map((a) => {
    const file = path.join(jobDir, a.file);
    const mime = a.file.endsWith(".svg") ? "image/svg+xml" : "image/png";
    return [a.id, `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`];
  }));
  return story.scenes.map((s) => {
    const words = spoken(voice, s);
    const frame = (cue) => Math.round(cueAt(words, cue).start * FPS);
    const resolve = (v) => {
      if (Array.isArray(v)) return v.map(resolve);
      if (!v || typeof v !== "object") return typeof v === "string" ? escape(v) : v;
      const out = Object.fromEntries(Object.entries(v).filter(([k]) => k !== "on" && k !== "icon").map(([k, x]) => [k, resolve(x)]));
      if (v.on !== undefined) out.at = frame(v.on);
      if (v.icon !== undefined) out.icon = assets[v.icon];
      return out;
    };
    const data = resolve(s.data);
    data.events?.sort((a, b) => a.at - b.at);
    const lights = s.lights && Object.fromEntries(Object.entries(s.lights).map(([k, cue]) => [k, frame(cue)]));
    return { id: s.id, template: s.template, camera: s.camera, transition: s.transition ?? "none", from: Math.round(s.start * FPS), to: Math.round(s.end * FPS), data, ...(lights && { lights }) };
  });
}

// One hash per shot, so a review or a fix can be limited to what changed.
export function sceneHashes(story, voice) {
  return Object.fromEntries(story.scenes.map((s) => [s.id, sha(JSON.stringify([story.style, story.presetVersion, s, spoken(voice, s)]))]));
}
export function sampleFrames(story, voice) {
  const last = Math.round(voice.seconds * FPS) - 1;
  return [...new Set(story.scenes.flatMap((s) => [0.4, 0.85].map((k) => Math.min(last, Math.round((s.start + (s.end - s.start) * k) * FPS)))))];
}

// Writes the renderer page into `dir`: the style's own look and fonts, the preset's templates, this video's data.
export function assemble(root, jobDir, story, voice, dir) {
  const p = preset(root, story.style), base = path.join(root, p.look), from = inStudio(root, "presets", story.style);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "topic"), { recursive: true });
  for (const f of ["look", "fonts"]) fs.cpSync(path.join(base, f), path.join(dir, f), { recursive: true });
  fs.copyFileSync(path.join(base, "index.html"), path.join(dir, "index.html"));
  fs.copyFileSync(path.join(from, "main.js"), path.join(dir, "main.js"));
  for (const f of fs.readdirSync(from)) if (f.endsWith(".js") && f !== "main.js") fs.copyFileSync(path.join(from, f), path.join(dir, "topic", f));
  const words = deep(voice.words.map((w) => ({ word: w.word, start: w.start, end: w.end })), escape);
  const data = { scenes: compiled(jobDir, story, voice), captions: captionPhrases(words), words };
  fs.writeFileSync(path.join(dir, "topic", "story.js"), `export default ${JSON.stringify(data)};\n`);
}
