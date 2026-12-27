import assert from "node:assert/strict";
import test from "node:test";

const path = "./styles/cutout-desk/kit/look/timing.js";
const cues = { map: 8, route: 110, landmark: 207, date: 336, note: 418 };

test("pieces stay hidden until their cue and appear whole on that exact frame", async () => {
  const { stateAt } = await import(path);
  assert.deepEqual(stateAt(0), { map: 0, route: 0, landmark: 0, date: 0, note: 0 });
  for (const [key, frame] of Object.entries(cues)) {
    assert.equal(stateAt(frame - 1)[key], 0, `${key} before cue`);
    assert.equal(stateAt(frame)[key], 1, `${key} on cue`);
    assert.equal(stateAt(frame + 1)[key], 1, `${key} after cue`);
  }
});

test("no frame exposes a smooth in-between pose", async () => {
  const { stateAt, FRAMES } = await import(path);
  assert.equal(FRAMES, 600);
  for (let frame = 0; frame < FRAMES; frame++) {
    for (const [key, value] of Object.entries(stateAt(frame))) {
      assert.ok(value === 0 || value === 1, `${key} interpolated at frame ${frame}`);
    }
  }
});

test("a reverse seek restores the same composition and the final frame holds", async () => {
  const { stateAt, FRAMES } = await import(path);
  assert.equal(FRAMES, 600);
  const expected = stateAt(244);
  stateAt(599);
  stateAt(78);
  assert.deepEqual(stateAt(244), expected);
  assert.deepEqual(stateAt(450), stateAt(599));
});
