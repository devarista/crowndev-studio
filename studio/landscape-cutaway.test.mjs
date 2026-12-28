import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { savedStyles, styleOf } from "./styles.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const kit = new URL("./styles/landscape-cutaway/kit/", import.meta.url);

test("the saved landscape look resolves through the ordinary Studio style selector", (t) => {
  const job = mkdtempSync(path.join(os.tmpdir(), "landscape-cutaway-"));
  t.after(() => rmSync(job, { recursive: true, force: true }));
  writeFileSync(path.join(job, "request.md"), "Style: landscape-cutaway\n");
  assert.ok(savedStyles(root).includes("landscape-cutaway"));
  assert.equal(styleOf(root, job).exists, true);
  assert.equal(styleOf(root, job).folder, "studio/styles/landscape-cutaway");
});

test("the palette is the 2D default, exactly", async () => {
  const { THEME, themeFor } = await import(new URL("look/state.js", kit));
  assert.deepEqual(
    { cream: THEME.cream, rose: THEME.rose, slate: THEME.slate, navy: THEME.navy },
    { cream: "#F4F0EB", rose: "#D5B0B0", slate: "#3B3B5E", navy: "#1A1D46" },
  );
  assert.equal(themeFor("light").background, "#F4F0EB");
  assert.equal(themeFor("dark").background, "#1A1D46");
  assert.equal(themeFor("light").ink, "#1A1D46");
  assert.equal(themeFor("light").accent, "#D5B0B0");
});

test("demo scenes total 15 seconds across both scene families", async () => {
  const { scenes } = await import(new URL("topic/demo.js", kit));
  const { sceneAt } = await import(new URL("look/state.js", kit));
  assert.deepEqual(scenes.map((s) => s.kind), ["wall", "pressure", "cutter", "drum", "screw", "night"]);
  assert.equal(scenes.reduce((n, s) => n + s.frames, 0), 450);
  assert.equal(sceneAt(0, scenes).fixture.kind, "wall");
  assert.equal(sceneAt(74, scenes).fixture.kind, "wall");
  assert.equal(sceneAt(75, scenes).local, 0);
  assert.equal(sceneAt(75, scenes).fixture.kind, "pressure");
  assert.equal(sceneAt(150, scenes).fixture.kind, "cutter");
  assert.equal(sceneAt(224, scenes).local, 74);
  assert.equal(sceneAt(225, scenes).fixture.kind, "drum");
  assert.equal(sceneAt(300, scenes).fixture.kind, "screw");
  assert.equal(sceneAt(375, scenes).fixture.kind, "night");
  assert.equal(sceneAt(449, scenes).local, 74);
});

test("camera moves then holds, and repeats exactly", async () => {
  const { scenes } = await import(new URL("topic/demo.js", kit));
  const { cameraAt } = await import(new URL("look/state.js", kit));
  const fixture = scenes[5];
  const first = cameraAt(0, fixture);
  const mid = cameraAt(40, fixture);
  const end = cameraAt(74, fixture);
  assert.notDeepEqual(first.position, end.position);
  assert.deepEqual(mid, cameraAt(40, fixture));
  assert.equal(end.settled, true);
  assert.equal(first.settled, false);
});

test("leak path runs from lakebed to the far strata and repeats", async () => {
  const { LEAK_PATH, leakPointAt } = await import(new URL("look/state.js", kit));
  assert.deepEqual(leakPointAt(0), LEAK_PATH[0]);
  assert.deepEqual(leakPointAt(1), LEAK_PATH[LEAK_PATH.length - 1]);
  let prev = -Infinity;
  for (let i = 0; i <= 20; i++) {
    const [x, y] = leakPointAt(i / 20);
    assert.ok(x >= prev, `x monotonic at ${i}`);
    assert.ok(Number.isFinite(y));
    prev = x;
  }
});

test("leak progress, night mix and sky follow their scenes (fraction-timed)", async () => {
  const { scenes } = await import(new URL("topic/demo.js", kit));
  const { terrainAt, skyAt } = await import(new URL("look/state.js", kit));
  assert.equal(terrainAt(0, scenes[0]).leakProgress, 0);
  assert.equal(terrainAt(74, scenes[0]).leakProgress, 1);
  assert.equal(terrainAt(40, scenes[1]).nightMix, 0);
  assert.equal(terrainAt(0, scenes[5]).nightMix, 0);
  assert.equal(terrainAt(74, scenes[5]).nightMix, 1);
  assert.equal(skyAt(scenes[5], 0), "#F4F0EB");
  assert.equal(skyAt(scenes[5], 74), "#1A1D46");
  assert.equal(skyAt(scenes[0], 40), "#F4F0EB");
  assert.equal(skyAt(scenes[2], 40), "#F4F0EB");
});

test("seepage and spillway particles accelerate downhill, stay on paths, and repeat", async () => {
  const { seepParticleAt, spillStreakAt, SPILL } = await import(new URL("look/state.js", kit));
  for (let f = 0; f < 75; f += 11) {
    for (let i = 0; i < 10; i++) {
      const s = seepParticleAt(i, f);
      assert.deepEqual(s, seepParticleAt(i, f));
      assert.ok(s.position[0] >= -2.7 && s.position[0] <= 2.0, `seep x ${s.position}`);
      assert.ok(s.position[1] >= -1.85 && s.position[1] <= -0.07, `seep y ${s.position}`);
      const p = spillStreakAt(i, f);
      assert.ok(p.position[0] >= SPILL.top[0] && p.position[0] <= SPILL.bottom[0], `spill x ${p.position}`);
      assert.ok(p.position[1] >= SPILL.bottom[1] && p.position[1] <= SPILL.top[1], `spill y ${p.position}`);
    }
  }
});

test("mechanism scenes: motion bounded, stalks fall in pass order, grain stays in its machine", async () => {
  const { scenes } = await import(new URL("topic/demo.js", kit));
  const { machineAt, stalkFallAt, drumParticleAt, screwParticleAt, stateAt } = await import(new URL("look/state.js", kit));
  const cutter = scenes[2];
  const s1 = machineAt(50, cutter);
  assert.deepEqual(s1, machineAt(50, cutter));
  assert.ok(Math.abs(s1.toothOffset) <= 0.06);
  assert.equal(machineAt(0, cutter).labelAlpha, 0);
  assert.equal(machineAt(74, cutter).labelAlpha, 1);
  const left = stalkFallAt(0, 45, cutter, -1.6);
  const right = stalkFallAt(0, 45, cutter, 1.6);
  assert.ok(left.angle > right.angle);
  assert.ok(left.angle >= 0 && left.angle <= 1.56);
  assert.equal(stalkFallAt(0, cutter.frames - 1, cutter, -1.6).angle, 1.56);
  // Unified dispatch picks the right family.
  assert.equal(stateAt(10, cutter).kind, "cutter");
  assert.equal(stateAt(10, scenes[0]).kind, "wall");
  for (let f = 0; f < 75; f += 17) {
    for (let i = 0; i < 12; i++) {
      const d = drumParticleAt(i, f);
      assert.deepEqual(d, drumParticleAt(i, f));
      assert.ok(d.position[0] >= -2.4 && d.position[0] <= 2.6, `drum x ${d.position}`);
      assert.ok(d.position[1] >= 0.3 && d.position[1] <= 2.4, `drum y ${d.position}`);
      const s = screwParticleAt(i, f);
      assert.ok(s.position[0] >= -2.2 && s.position[0] <= 3.1, `screw x ${s.position}`);
      assert.ok(s.position[1] >= 0.9 && s.position[1] <= 1.9, `screw y ${s.position}`);
    }
  }
});
