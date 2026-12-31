// Saved video styles. A job opts in with a "Style: <name>" line in request.md.
import fs from "node:fs";
import path from "node:path";

const VISUAL = /^(3-storyboard|3b-assets|3c-camera|4-animatic|5-animation|6-post)--/;
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");

export function styleOf(root, jobDir) {
  const name = read(path.join(jobDir, "request.md")).match(/^Style:\s*([a-z0-9-]+)\s*$/im)?.[1].toLowerCase();
  if (!name) return null;
  const dir = path.join(root, "studio", "styles", name);
  return { name, dir, exists: fs.existsSync(dir), folder: `studio/styles/${name}` };
}

export function savedStyles(root) {
  const dir = path.join(root, "studio", "styles");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

// Puts the CEO's style choice in request.md, in place of an earlier one.
export function writeStyle(jobDir, kind, text) {
  const file = path.join(jobDir, "request.md");
  const rest = read(file).replace(/\r/g, "")
    .replace(/^Style:[ \t]*[a-z0-9-]+[ \t]*(?:\n|$(?![\s\S]))/gim, "")
    .replace(/^## CEO style[^\n]*\n(?:(?!## ).*(?:\n|$))*/gm, "").trimEnd();
  const answer = kind === "saved" ? `Style: ${text.toLowerCase()}` : `## CEO style (new look)\n- ${text}`;
  fs.writeFileSync(file, `${rest}\n\n${answer}\n`);
}

// The one renderer of a job: the "Renderer: <name>" line in request.md, or the studio renderer.
const RENDERERS = ["studio", "hyperframes"];
export function rendererOf(root, jobDir) {
  const request = read(path.join(jobDir, "request.md"));
  const names = [...new Set([...request.matchAll(/^Renderer:\s*([a-z0-9-]+)\s*$/gim)].map((m) => m[1].toLowerCase()))];
  if (names.length > 1) return `RENDERER CONFLICT ${names.join(", ")}`;
  const name = names[0] || "studio";
  if (!RENDERERS.includes(name)) return `UNKNOWN RENDERER ${name}`;
  const style = styleOf(root, jobDir);
  if (name !== "studio" && style && fs.existsSync(path.join(style.dir, "kit", "render.mjs")))
    return `RENDERER CONFLICT style ${style.name} needs studio, not ${name}`;
  return name;
}

function findings(text) {
  const lines = text.split("\n").slice(1).map((l) => l.trim()).filter((l) => l && !/^FROM:/i.test(l));
  const heads = lines.filter((l) => /^(\d+\.\s+)?\*\*|^\d+\.\s/.test(l)).slice(0, 4);
  return (heads.length ? heads : lines.filter((l) => !l.startsWith("#")).slice(0, 1))
    .map((l) => l.replace(/^\d+\.\s+/, "").replace(/\*\*/g, "").slice(0, 220));
}

// Runs when a job is delivered. Safe to run again: each job is recorded once.
export function learn(root, job) {
  const style = styleOf(root, job.dir);
  if (!style?.exists) return null;
  const file = path.join(style.dir, "history.md");
  if (read(file).includes(`### ${job.id}\n`)) return null;

  const out = [];
  const request = read(path.join(job.dir, "request.md")).replace(/\r/g, "");
  for (const m of request.matchAll(/^## CEO (?:note|update)[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm))
    out.push(`- CEO: ${m[1].replace(/^Style:.*$/gim, "").trim().replace(/\n+/g, " ")}`);
  const reviews = path.join(job.dir, "reviews");
  for (const f of fs.readdirSync(reviews).sort()) {
    const text = read(path.join(reviews, f)).replace(/\r/g, "");
    if (/--ceo\.md$/.test(f)) {
      for (const l of text.split("\n").filter((l) => l.startsWith("- "))) out.push(`- CEO (${f.split("--")[0]}): ${l.slice(2)}`);
    } else if (VISUAL.test(f) && /\.round\d+\.md$/.test(f) && /^\s*VERDICT:\s*REVISE/.test(text)) {
      for (const x of findings(text)) out.push(`- Sent back (${f.replace(/\.round\d+\.md$/, "")}): ${x}`);
    }
  }
  fs.appendFileSync(file, `\n### ${job.id}\n${out.join("\n") || "- Delivered with no corrections."}\n`);

  // Keep the last three renderers as examples. The kit itself stays topic-free.
  const src = path.join(job.dir, "5-animation", "src"), examples = path.join(style.dir, "examples");
  if (fs.existsSync(path.join(src, "render.mjs"))) {
    fs.cpSync(src, path.join(examples, job.id), { recursive: true, filter: (p) => path.basename(p) !== "vendor" });
    for (const old of fs.readdirSync(examples).sort().slice(0, -3)) fs.rmSync(path.join(examples, old), { recursive: true, force: true });
  }
  return { style: style.name, corrections: out.length, todo: `Turn the new entries in ${style.folder}/history.md into topic-free rules in ${style.folder}/lessons.md` };
}
