# Style: paper-invert

One alternating editorial card look for step-by-step explainers, lists, plan comparisons and numbers-led updates. Each scene is a single card that flips between cream paper and navy, entering through an expanding circle iris: eyebrow label, typed headline with a marker-highlighted word, letter chip and name, one big counting figure, a quiet bar chart, then a selection box and note at the reveal. Tiers and closing scenes reuse the same frame. The palette is the studio default: cream, rose, slate and navy.

Start with the [30-second motion reference](preview/paper-invert-30s-silent.mp4) or the [still-frame preview](preview/index.html), then read [lessons.md](lessons.md) and the [style guide](style-guide.md). The reference is silent; follow the brief for audio in each new job.

## Use in a Studio job

1. Select `Style: paper-invert` with `Renderer: studio`.
2. At the approved implementation stage, copy `kit/` to the job's `4-animatic/src/` or `5-animation/src/` as appropriate. Keep its relative directories, fonts, notices and vendor files together.
3. Replace `kit/topic/demo.js` and its original artwork with the job's content. The exported `scenes` array is the entry point. One scene is one step. All scene frame counts add up to the program length; time them to the approved narration in a narrated job.
4. Use the approved Studio still-check and render workflow. The page exposes `ready`, async `init()`, `seek(frame)` and `memory()`; `seek` draws the same frame from the same content regardless of seek order.

The bundled demo fixtures are silent and carry an **ILLUSTRATIVE DEMO** tag. Omit `demo: true` for actual story content. Leave `includeCaptions` false in the draft and set it true in the job's `5-animation` copy. When the renderer serves `/voice.json`, captions use real `word`, `start` and `end` values. Captions belong in the finished picture only once.

## Fixture fields

- Every scene: `kind` (`step`, `tiers` or `close`), `label` (eyebrow, for example `01 — NAME`), `tag` (right-hand eyebrow), `headline`, `highlight` (one word of the headline for the marker), `frames`, and `revealFrame` (local frame). `mode: "dark"` switches the card to navy; omit it for cream. Alternate modes deliberately.
- Step: `chip` (one letter), `name`, `sub`, optional `subAccent` (one word set in serif italic), a figure (`figureValue` plus optional `unit`, or `glyph` such as `∞`), `bars` (array of heights 0–1, drawn left to right), optional `note`, `source`, `watermark`.
- Tiers: `options` — two objects with `tag`, `name`, and `figureValue` plus `unit` or `glyph`; optional `pick` (0 or 1) marks the chosen card with the selection box.
- Close: `lead` (serif italic line), `name` (the giant selected word), optional `note`, `source`, `watermark`.

The browser measures text after local fonts load. When the text does not fit, `init()` reports the affected block; shorten it or split the step. A studio viewer or local HTTP server can open `kit/index.html?frame=55` to inspect a single frame of the demo. The static preview opens directly from disk.

## Included licenses

- [Inter](kit/fonts/Inter-OFL.txt) and [JetBrains Mono](kit/fonts/JetBrainsMono-OFL.txt): SIL OFL 1.1. Font files are reused unchanged from the existing Studio kits. The serif accent uses a system serif stack and bundles no extra font. No Three.js is bundled; this style is flat HTML/CSS.
- Demo names, figures and writing are original to the kit and visibly marked illustrative.
