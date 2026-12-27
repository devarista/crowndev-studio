import assert from "node:assert/strict";
import test from "node:test";

const motion = new URL("./styles/object-lab/kit/look/timeline.js", import.meta.url);
const parts = [
  { id: "shell", assembled: [0, 1, 0], exploded: [0, 4, 0], delay: 0 },
  { id: "base", assembled: [0, 0, 0], exploded: [0, -2, 0], delay: 10 },
];
const timing = { open: 14, duration: 40, labels: 64, focus: 88, frames: 135 };

test("parts start assembled, open in order, and settle before the labels", async () => {
  const { poseAt } = await import(motion);
  assert.deepEqual(poseAt(0, parts, timing).positions, [[0, 1, 0], [0, 0, 0]]);
  const midway = poseAt(20, parts, timing);
  assert.ok(midway.positions[0][1] > 1 && midway.positions[0][1] < 4);
  assert.deepEqual(midway.positions[1], [0, 0, 0]);
  assert.equal(midway.labels, false);
  assert.deepEqual(poseAt(64, parts, timing).positions, [[0, 4, 0], [0, -2, 0]]);
  assert.equal(poseAt(64, parts, timing).labels, true);
});

test("the focused pose is stable regardless of seek order", async () => {
  const { poseAt } = await import(motion);
  const expected = poseAt(110, parts, timing);
  poseAt(0, parts, timing);
  poseAt(68, parts, timing);
  assert.equal(expected.focused, true);
  assert.deepEqual(poseAt(110, parts, timing), expected);
});

test("the sample retracts the labels and returns to its original pose", async () => {
  const { poseAt } = await import(motion);
  const timed = { ...timing, close: 340, frames: 450 };
  const closing = poseAt(345, parts, timed);
  assert.equal(closing.labels, false);
  assert.equal(closing.focused, false);
  assert.deepEqual(poseAt(449, parts, timed), poseAt(0, parts, timed));
});

test("clustered anchors get ordered, spaced callouts inside the reading band", async () => {
  const { labelRows } = await import(motion);
  const rows = labelRows([{ y: 1250 }, { y: 1245 }, { y: 1260 }, { y: 1250 }]);
  assert.deepEqual(rows.map(({ index }) => index), [1, 0, 3, 2]);
  assert.ok(rows[0].y >= 475);
  assert.ok(rows.at(-1).y <= 1226);
  for (let index = 1; index < rows.length; index++) {
    assert.ok(rows[index].y - rows[index - 1].y >= 96);
  }
});
