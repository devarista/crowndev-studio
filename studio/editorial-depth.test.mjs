import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { savedStyles, styleOf } from "./styles.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const kit = new URL("./styles/editorial-depth/kit/", import.meta.url);

test("the saved editorial look resolves through the ordinary Studio style selector", (t) => {
  const job = mkdtempSync(path.join(os.tmpdir(), "editorial-depth-"));
  t.after(() => rmSync(job, { recursive: true, force: true }));
  writeFileSync(path.join(job, "request.md"), "Style: editorial-depth\n");
  assert.ok(savedStyles(root).includes("editorial-depth"));
  assert.equal(styleOf(root, job).exists, true);
  assert.equal(styleOf(root, job).folder, "studio/styles/editorial-depth");
});

test("light and dark use the approved palette with legible focus pairs", async () => {
  const { themeFor } = await import(new URL("look/theme.js", kit));
  const light = themeFor("light");
  const dark = themeFor("dark");
  assert.equal(light.background, "#F4F0EB");
  assert.equal(light.text, "#1A1D46");
  assert.equal(dark.background, "#1A1D46");
  assert.equal(dark.text, "#F4F0EB");
  assert.equal(dark.panel, "#3B3B5E");
  assert.equal(dark.accent, "#D5B0B0");
  assert.equal(dark.accentText, light.text);
});

test("all three demo layouts fit the master and reserve the caption band", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const { scenes } = await import(new URL("topic/demo.js", kit));
  assert.deepEqual(scenes.map(({ kind }) => kind), ["news", "coding", "explainer"]);
  for (const scene of scenes) {
    const { blocks, overflow } = layoutContent(scene);
    assert.deepEqual(overflow, [], scene.kind);
    for (const { id, x, y, width, height, fontSize } of blocks) {
      assert.ok(x >= 60 && x + width <= 960, id);
      assert.ok(y >= 220 && y + height <= 1326, id);
      if (fontSize) assert.ok(fontSize >= 28, id);
    }
  }
});

test("overflow is reported and code text and indentation survive layout", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const code = "  <script> " + "veryLongIdentifier".repeat(12);
  const layout = layoutContent({
    kind: "coding", headline: "unbroken".repeat(20), codeLines: [code],
  });
  const headline = layout.blocks.find(({ id }) => id === "headline");
  assert.equal(headline.lines.join(""), "unbroken".repeat(20));
  assert.ok(headline.lines.length > 1);
  assert.ok(layout.overflow.includes("headline"));
  assert.equal(layout.blocks.find(({ id }) => id === "code").lines.join(""), code);
  assert.ok(!layout.blocks.some(({ id }) => id === "source"));
});

test("news without an image reflows, and missing sources do not create evidence", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const { blocks } = layoutContent({ kind: "news", headline: "Market day", note: "Bring a bag" });
  assert.ok(!blocks.some(({ id }) => id === "image" || id === "source"));
  assert.ok(blocks.find(({ id }) => id === "note").y < 850);
});

test("an illustrated explainer accepts an image with steps instead of a 3D diagram", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const { blocks, overflow } = layoutContent({
    kind: "explainer", headline: "A bridge joint", image: { src: "./assets/joint.svg" },
    steps: ["The gap closes when the deck warms up"],
  });
  assert.deepEqual(overflow, []);
  assert.ok(blocks.some(({ id }) => id === "image"));
  assert.ok(blocks.some(({ id }) => id === "steps"));
  assert.ok(!blocks.some(({ id }) => id === "mechanism"));
});

test("frame state repeats after forward and reverse seeks without mutating the fixture", async () => {
  const { stateAt } = await import(new URL("look/layout.js", kit));
  const scene = Object.freeze({ kind: "explainer", revealFrame: 42, frames: 96 });
  const before = stateAt(41, scene);
  const after = stateAt(60, scene);
  assert.equal(before.detail, false);
  assert.equal(after.detail, true);
  assert.equal(after.travel, 1);
  stateAt(95, scene);
  stateAt(0, scene);
  assert.deepEqual(stateAt(60, scene), after);
  assert.deepEqual(stateAt(41, scene), before);
});

test("captions follow real word starts and clear between phrases", async () => {
  const { captionAt, captionPhrases } = await import(new URL("look/captions.js", kit));
  const phrases = captionPhrases([
    { word: "Read", start: 0.1, end: 0.4 },
    { word: "this.", start: 0.5, end: 0.8 },
    { word: "Next.", start: 1.2, end: 1.5 },
  ]);
  assert.equal(captionAt(captionPhrases(), 12), null);
  assert.equal(captionAt(phrases, 14).active, 0);
  assert.equal(captionAt(phrases, 15).active, 1);
  assert.equal(captionAt(phrases, 24), null);
  assert.deepEqual(captionAt(phrases, 36), { words: ["Next."], active: 0 });
});
