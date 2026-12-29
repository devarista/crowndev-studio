import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { savedStyles, styleOf } from "./styles.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const kit = new URL("./styles/neon-blueprint/kit/", import.meta.url);

test("the saved neon-blueprint look resolves through the ordinary Studio style selector", (t) => {
  const job = mkdtempSync(path.join(os.tmpdir(), "neon-blueprint-"));
  t.after(() => rmSync(job, { recursive: true, force: true }));
  writeFileSync(path.join(job, "request.md"), "Style: neon-blueprint\n");
  assert.ok(savedStyles(root).includes("neon-blueprint"));
  assert.equal(styleOf(root, job).exists, true);
  assert.equal(styleOf(root, job).folder, "studio/styles/neon-blueprint");
});

test("the single dark theme uses the approved palette with legible focus pairs", async () => {
  const { themeFor } = await import(new URL("look/theme.js", kit));
  const dark = themeFor();
  assert.equal(dark.background, "#1A1D46");
  assert.equal(dark.text, "#F4F0EB");
  assert.equal(dark.accent, "#D5B0B0");
  assert.equal(dark.accentText, dark.background);
  assert.equal(dark.side, "#3B3B5E");
  assert.equal(themeFor("light"), dark);
});

test("all five demo layouts fit the master, reserve the caption band and total 30 seconds", async () => {
  const { layoutContent } = await import(new URL("look/layout.js", kit));
  const { scenes } = await import(new URL("topic/demo.js", kit));
  assert.deepEqual(scenes.map(({ kind }) => kind), ["compare", "code", "diagram", "statement", "checklist"]);
  assert.equal(scenes.reduce((sum, { frames }) => sum + frames, 0), 900);
  for (const scene of scenes) {
    const { blocks, overflow } = layoutContent(scene);
    assert.deepEqual(overflow, [], `${scene.kind}: ${overflow}`);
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
    kind: "code", headline: "unbroken".repeat(20), codeLines: [code],
  });
  const headline = layout.blocks.find(({ id }) => id === "headline");
  assert.equal(headline.lines.join(""), "unbroken".repeat(20));
  assert.ok(headline.lines.length > 1);
  assert.ok(layout.overflow.includes("headline"));
  assert.equal(layout.blocks.find(({ id }) => id === "code").lines.join(""), code);
});

test("frame state repeats after forward and reverse seeks without mutating the fixture", async () => {
  const { stateAt } = await import(new URL("look/layout.js", kit));
  const scene = Object.freeze({ kind: "code", headline: "one two three", codeLines: ["x"], frames: 180, revealFrame: 100 });
  const before = stateAt(99, scene);
  const after = stateAt(120, scene);
  assert.equal(before.detail, false);
  assert.equal(after.detail, true);
  assert.equal(after.travel, 1);
  assert.equal(stateAt(0, scene).words, 1);
  assert.equal(stateAt(10, scene).words, 2);
  assert.equal(stateAt(20, scene).words, 3);
  assert.equal(stateAt(0, scene).wordPop[0], 0);
  assert.equal(stateAt(9, scene).wordPop[0], 1);
  assert.ok(stateAt(60, scene).cursor > 0);
  assert.equal(stateAt(100, scene).cursor, 0);
  assert.equal(stateAt(0, scene).scroll, 0);
  assert.equal(stateAt(0, scene).camScale, 1);
  assert.equal(stateAt(0, scene).camY, 6);
  assert.equal(stateAt(0, scene).exit, 0);
  assert.equal(stateAt(170, scene).exit, 0);
  assert.ok(stateAt(175, scene).exit > 0 && stateAt(175, scene).exit < 1);
  assert.equal(stateAt(179, scene).exit, 1);
  assert.ok(stateAt(179, scene).camScale > 1 && stateAt(179, scene).camY < 0);
  assert.equal(stateAt(100, scene).punch, 0);
  assert.ok(stateAt(110, scene).punch > 0.5);
  assert.equal(stateAt(179, scene).punch, 0);
  assert.ok(stateAt(102, scene).travel > 0 && stateAt(102, scene).travel < 1);
  stateAt(179, scene);
  stateAt(0, scene);
  assert.deepEqual(stateAt(120, scene), after);
  assert.deepEqual(stateAt(99, scene), before);
});

test("statement strikes in at the reveal and checklist rows reveal in order", async () => {
  const { stateAt } = await import(new URL("look/layout.js", kit));
  const statement = { kind: "statement", headline: "a b c", frames: 180, revealFrame: 100 };
  assert.equal(stateAt(100, statement).strike, 0);
  assert.equal(stateAt(116, statement).strike, 1);
  const checklist = { kind: "checklist", headline: "x", items: ["a", "b", "c"], frames: 180, revealFrame: 100 };
  assert.deepEqual(stateAt(69, checklist).items, [0, 0, 0]);
  assert.equal(stateAt(82, checklist).items[0], 1);
  assert.ok(stateAt(88, checklist).items[1] > 0 && stateAt(88, checklist).items[1] < 1);
  assert.deepEqual(stateAt(140, checklist).items, [1, 1, 1]);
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
