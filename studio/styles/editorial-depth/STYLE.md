# Style: editorial-depth

One editorial look for general news, coding and tech updates, and code-, text- or image-led explainers. Text stays front-facing. Three.js gives cards and diagrams shallow, flat-shaded depth. The palette is cream, rose, slate and navy.

Start with the [15-second motion reference](preview/editorial-depth-15s-silent.mp4) or the [still-frame preview](preview/index.html), then read [lessons.md](lessons.md) and the [style guide](style-guide.md). The reference is silent; follow the brief for audio in each new job.

## Use in a Studio job

1. Select `Style: editorial-depth` with `Renderer: studio`.
2. At the approved implementation stage, copy `kit/` to the job’s `4-animatic/src/` or `5-animation/src/` as appropriate. Keep its relative directories, fonts, notices and vendor files together.
3. Replace `kit/topic/demo.js` and its original artwork with the job’s content. The exported `scenes` array is the entry point. One scene is one reading unit. All scene frame counts add up to the program length; time them to the approved narration in a narrated job.
4. Use the approved Studio still-check and render workflow. The page exposes `ready`, async `init()`, `seek(frame)` and `memory()`; `seek` draws the same frame from the same content regardless of seek order.

The bundled demo fixtures are silent and carry an **Illustrative demo** masthead. Omit `demo: true` for actual story content. Leave `includeCaptions` false in the draft and set it true in the job’s `5-animation` copy. When the renderer serves `/voice.json`, captions use real `word`, `start` and `end` values. Captions belong in the finished picture only once.

## Fixture fields

- Every scene: `kind` (`news`, `coding` or `explainer`), `headline`, `label`, `frames`, and `revealFrame` (local frame). `mode: "dark"` switches the theme; omit it for cream.
- News: optional `image: { src, alt }`, `note` and `source`. Paths are relative to `index.html`. Set `sourceRequiresImage: true` when the source refers exclusively to the image. Without an image the note moves up; a missing image file gets a text fallback.
- Coding: `filename`, `codeLines`, optional zero-based `changedLine`, `note` and `source`. Provide one literal line per array item, with spaces for indentation. For before/after, use two scenes with explicit desk labels and matched framing.
- Explainer: `steps` with an `image` or a Three.js `mechanism` like the rain-garden fixture. A `note` can replace steps. Put each additional point on its own scene when the first view gets crowded.

The browser measures text after local fonts load. When the text does not fit, `init()` reports the affected block; shorten it or split the scene. A studio viewer or local HTTP server can open `kit/index.html?frame=55` to inspect a single frame of the demo. The static preview opens directly from disk.

## Included licenses

- [Three.js](kit/vendor/LICENSE): MIT, reused from the existing Studio kit.
- [Inter](kit/fonts/Inter-OFL.txt) and [JetBrains Mono](kit/fonts/JetBrainsMono-OFL.txt): SIL OFL 1.1. JetBrains Mono variable font 2.211, copied unchanged from the installed font.
- Demo artwork, geometry and writing are original to the kit.
