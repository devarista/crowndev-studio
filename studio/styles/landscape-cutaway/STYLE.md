# Style: landscape-cutaway

One 3D explainer look with two scene families in a single visual system.

- **Terrain scenes** (`wall`, `pressure`, `night`): a floating landscape block with its soil strata shown in cross-section, a tiny scale figure, a camera that swoops from the surface down along an underground path, big bottom captions with one rose keyword, and a day fall to night with lit windows and a working spillway.
- **Mechanism scenes** (`cutter`, `drum`, `screw`): toy-flat machines in extreme close-up — cutter teeth, a drum interior, a screw conveyor — under a dark title chip, with pill labels on the parts and grain flowing on deterministic paths.

Both families share the 2D-studio palette (cream, rose, slate, navy), textured Three.js materials, directional and contact shadows, frame-deterministic motion and the same safe bands. The terrain scenes use a custom water shader for the level lake, spillway and catch basin.

Start with the [15-second motion reference](preview/landscape-cutaway-15s-silent.mp4) or the [still sheet](preview/sheet.png), then read [lessons.md](lessons.md) and the [style-guide.md](style-guide.md). The reference is silent; follow the brief for audio in each new job.

## Use in a Studio job

1. Select `Style: landscape-cutaway` with `Renderer: studio`.
2. At the approved implementation stage, copy `kit/` to the job's `4-animatic/src/` or `5-animation/src/` as appropriate. Keep its relative directories, fonts, notices and vendor files together.
3. Replace `kit/topic/demo.js` and its original artwork with the job's content. One scene is one idea (surface, underground, night, or one machine stage); all scene frame counts add up to the program length, timed to the approved narration in a narrated job.
4. Use the approved Studio still-check and render workflow. The page exposes `ready`, async `init()`, `seek(frame)` and `memory()`; `seek` draws the same frame from the same content regardless of seek order.

The bundled demos are silent and carry an **Illustrative demo** pill. Omit `demo: true` for actual story content. Leave `includeCaptions` false in the draft and set it true in the job's `5-animation` copy; the demo bottom line then hides and word-timed captions from `/voice.json` take the reserved band — captions belong in the finished picture only once.

## Fixture fields

- Every scene: `kind` (`wall`, `pressure`, `night` for terrain; `cutter`, `drum`, `screw` for mechanism), `title`, `frames`, `revealFrame` (local frame where labels fade in), `labels` (`{text, x, y}` in percent of frame, placed for the settled camera), and `camera` (`from`, `to`, `targetFrom`, `targetTo` — the move plays over the first 70% of the scene, then holds; the night scene pulls wide instead, mechanism scenes push into close-up).
- Terrain scenes add `demoLine` (bottom caption tokens `{t, a}`; `a: 1` marks the rose keyword).
- Mechanism scenes add `chip: true` (dark title chip instead of plain title text).
- Day/night is `nightMix` in `kit/look/state.js`: sky, sun and window glow all derive from it. The underground leak route is `LEAK_PATH` on the front strata face. Seepage, spillway and grain particles are pure functions of the frame; `stateAt(local, fixture)` returns the right family state (`terrainAt` or `machineAt`) for overlays.

## Included licenses

- [Three.js](kit/vendor/LICENSE): MIT, reused from the existing Studio kit.
- [Inter](kit/fonts/Inter-OFL.txt): SIL OFL 1.1.
- Demo geometry and copy are original to the kit.
