# Style: object-lab

Three.js exploded views for everyday objects and hardware. Parts separate into a stack, a label rail explains them, and rose marks the part in focus. The colors match Editorial Depth.

- [15-second motion sample](preview/object-lab-15s-silent.mp4)
- [Assembled and exploded style frames](preview/style-frames.png)
- [Style guide](style-guide.md) and [lessons](lessons.md)

## Use in a Studio job

Select `Style: object-lab` and `Renderer: studio`. At the approved build stage, copy `kit/` into the job’s stage `src/` folder. Keep its bundled Three.js, fonts, notices and renderer together. The page implements Studio’s `ready`, `init()`, `seek(frame)` and `memory()` interface.

Replace the demo subject and part factory in `kit/topic/mouse.js`. Each returned part has a unique `id`, its Three.js `group`, a local three-coordinate `anchor` for the leader, `assembled` and `exploded` positions, a `label`, short `note`, and optional opening `delay` in frames. A `highlight(active)` method can change the material on a feature. Set the subject’s `timing` and ordered `focus` cues for the new story. A subject without a reassembly sequence can omit `timing.close`.

The mouse is original illustrative geometry for the template. For a product-specific reference, supply separate authorized meshes for the real parts and check the construction before labelling it. The kit reserves a caption band; the sample is video-only.

Three.js is [MIT licensed](kit/vendor/LICENSE); Inter is under the [SIL Open Font License](kit/fonts/Inter-OFL.txt).
