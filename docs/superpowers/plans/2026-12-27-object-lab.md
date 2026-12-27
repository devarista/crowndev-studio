# Object Lab Implementation Plan

> **For agentic workers:** Use `executing-plans` for the standalone kit. Steps use checkbox syntax for tracking.

**Goal:** Save Object Lab as a reusable Crown Studio style with an original mouse and two verified preview frames.

**Architecture:** A topic module supplies the object and motion cues. A frame-number evaluator and independent callout layout feed the Three.js scene and SVG label rail.

**Tech Stack:** JavaScript, Three.js, SVG, Node test runner, Studio frame renderer.

**Spec:** [Object Lab design](../specs/2026-12-27-object-lab-design.md)

## Global constraints

1080 × 1920 at 30 fps; cream `#F4F0EB`, rose `#D5B0B0`, slate `#3B3B5E`, navy `#1A1D46`. Required text inside x 60–960 and y 220–1500; reserve y 1326–1500 for captions. The 15-second sample must have no audio stream.

## Review focus

- Parts must sit in their assembled poses on frame zero and separate without shifting their pivots unpredictably.
- Clustered anchors must produce spaced labels in their original visual order.
- Frames reached by reverse seek must match frames reached directly.
- The full layout, including long two-line labels, must fit the approved text band.

## Build and verify

- [x] Write `studio/object-lab.test.mjs` against `poseAt(frame, parts, timing)` and `labelRows(anchors)` in `kit/look/timeline.js`. Confirm the tests fail before implementation.
- [x] Implement those functions, original mesh groups in `kit/topic/mouse.js`, and a Studio-compatible `kit/main.js` with `init()`, `seek(frame)`, and `memory()`. Run the Object Lab tests.
- [x] Add `STYLE.md`, the guide and lessons, the palette, and the saved-style catalog row. Use the existing Studio renderer and carry bundled dependency notices.
- [x] Capture assembled and exploded stills; repeat the exploded capture after a reverse seek. Inspect the images and check label placement at phone size. Run the Studio tests.
- [x] Export the 450-frame sample in video-only mode. Verify H.264, 1080 × 1920, 30 fps, 15 seconds, and exactly one stream.
