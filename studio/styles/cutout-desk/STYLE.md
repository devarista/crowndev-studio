# Style: cutout-desk

A paper-collage look for news, history and culture. Set the scene with a map or local image, introduce one cutout, then pin the date or key fact. Three.js gives the paper edges depth; HTML and SVG keep text, map paths and artwork sharp. Every piece appears in place on a hard cue: no slide or fade.

- [20-second motion sample](preview/cutout-desk-20s-silent.mp4)
- [Style frames](preview/style-frames.png)
- [Style guide](style-guide.md) and [reusable notes](lessons.md)

## Use in Studio

Select `Style: cutout-desk` with `Renderer: studio`. At the approved build stage, copy `kit/` into the stage’s `src/` folder. Keep its dependencies and notices together.

Replace `kit/topic/demo.js` and the local artwork. Supply the headline, map and landmark images, `routePath` and endpoint labels in the map SVG’s 840 × 680 coordinates, and the text for the final strip. Optional `cues` gives the single reveal frame for `map`, `route`, `landmark`, `date` and `note`. Set `frames` for the actual job and time cues to what the viewer needs to read. The example scene is fictional; remove its demo marking only when replacing it with verified reporting or sourced material.

The kit implements `ready`, `init()`, `seek(frame)` and `memory()`. The sample has no audio; future jobs follow their own briefs. The licensed runtime and font notices are in [vendor](kit/vendor/LICENSE) and [fonts](kit/fonts/Inter-OFL.txt).
