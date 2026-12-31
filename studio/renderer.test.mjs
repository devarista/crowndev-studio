import assert from "node:assert/strict";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { newJob, next } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

function job(t) {
  const root = mkdtempSync(path.join(tmpdir(), "studio-renderer-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio", "jobs"), { recursive: true });
  cpSync(path.join(here, "pipeline.json"), path.join(root, "studio", "pipeline.json"));
  const dir = path.join(root, "studio", "jobs", newJob(root, "Renderer test"));
  return { root, request: path.join(dir, "request.md") };
}

test("a new job states the studio renderer and one caption stage", (t) => {
  const { root, request } = job(t);
  assert.match(readFileSync(request, "utf8"), /^Renderer: studio$/m);
  assert.equal(next(root).renderer, "studio");
  assert.equal(next(root).captions, "5-animation");
});

test("a job without the line falls back to the studio renderer", (t) => {
  const { root, request } = job(t);
  writeFileSync(request, "# Old job\r\n\r\nNo renderer named.\r\n");
  assert.equal(next(root).renderer, "studio");
});

test("a job can choose HyperFrames, and captions stay in the same stage", (t) => {
  const { root, request } = job(t);
  writeFileSync(request, "# Job\r\nRenderer: HyperFrames\r\n");
  assert.equal(next(root).renderer, "hyperframes");
  assert.equal(next(root).captions, "5-animation");
});

test("two renderers, or an unknown one, are reported instead of guessed", (t) => {
  const { root, request } = job(t);
  appendFileSync(request, "\nRenderer: hyperframes\n");
  assert.equal(next(root).renderer, "RENDERER CONFLICT studio, hyperframes");
  writeFileSync(request, "Renderer: blender\n");
  assert.equal(next(root).renderer, "UNKNOWN RENDERER blender");
});

test("a saved style with its own kit cannot be paired with HyperFrames", (t) => {
  const { root, request } = job(t);
  const kit = path.join(root, "studio", "styles", "some-look", "kit");
  mkdirSync(kit, { recursive: true });
  writeFileSync(path.join(kit, "index.html"), "");
  writeFileSync(request, "Style: some-look\nRenderer: hyperframes\n");
  assert.equal(next(root).renderer, "RENDERER CONFLICT style some-look needs studio, not hyperframes");
  writeFileSync(request, "Style: some-look\nRenderer: studio\n");
  assert.equal(next(root).renderer, "studio");
});

test("there is one studio renderer, so a fix is made once", () => {
  const styles = path.join(here, "styles");
  const copies = readdirSync(styles, { recursive: true }).map(String).filter((f) => path.basename(f) === "render.mjs" && !f.includes("examples"));
  assert.deepEqual(copies.map((f) => f.replaceAll("\\", "/")), ["courier-world-3d/kit/render.mjs"]);
});
