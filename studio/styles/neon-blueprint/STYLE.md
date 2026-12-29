# Style: neon-blueprint

One dark blueprint look for comparisons, code reveals, statements, checklists and simple diagrams. The canvas is navy with a faint grid that drifts upward; headlines arrive word by word; code types into frosted browser cards with a blinking cursor. Two sides are compared in rose and cream on slate. The palette is the studio default: cream, rose, slate and navy.

Start with the [30-second motion reference](preview/neon-blueprint-30s-silent.mp4) or the [still-frame preview](preview/index.html), then read [lessons.md](lessons.md) and the [style guide](style-guide.md). The reference is silent; follow the brief for audio in each new job.

## Use in a Studio job

1. Select `Style: neon-blueprint` with `Renderer: studio`.
2. At the approved implementation stage, copy `kit/` to the job's `4-animatic/src/` or `5-animation/src/` as appropriate. Keep its relative directories, fonts, notices and vendor files together.
3. Replace `kit/topic/demo.js` and its original artwork with the job's content. The exported `scenes` array is the entry point. One scene is one reading unit. All scene frame counts add up to the program length; time them to the approved narration in a narrated job.
4. Use the approved Studio still-check and render workflow. The page exposes `ready`, async `init()`, `seek(frame)` and `memory()`; `seek` draws the same frame from the same content regardless of seek order.

The bundled demo fixtures are silent and carry an **ILLUSTRATIVE DEMO** masthead tag. Omit `demo: true` for actual story content. Leave `includeCaptions` false in the draft and set it true in the job's `5-animation` copy. When the renderer serves `/voice.json`, captions use real `word`, `start` and `end` values. Captions belong in the finished picture only once.

All scenes are dark. There is no light mode in this style.

## Fixture fields

- Every scene: `kind` (`compare`, `code`, `diagram`, `statement` or `checklist`), `label`, `headline`, `keyWords` (words boxed in rose at the reveal), optional `note`, `source`, `frames`, and `revealFrame` (local frame).
- Compare: `sideA` and `sideB`, each with `name`, `tagline`, `url` and `codeLines`; plus `pills` (two short outcome lines, A then B).
- Code: `filename`, `url`, `codeLines` (one literal line per item, spaces for indentation), optional zero-based `changedLine`.
- Diagram: `pills` under the built-in two-homes diagram. Replace the demo diagram artwork in `look/overlay.js` for a real subject.
- Statement: `headline` at display size with optional `strikeWords` (words struck through in cream at the reveal).
- Checklist: `items` (two to three short rows, lettered A, B, C) revealed one by one just before the reveal.

Code lines are short by design: in compare cards each line must fit about 21 mono characters at 28 px. The browser measures text after local fonts load. When the text does not fit, `init()` reports the affected block; shorten it or split the scene. A studio viewer or local HTTP server can open `kit/index.html?frame=55` to inspect a single frame of the demo. The static preview opens directly from disk.

## Included licenses

- [Inter](kit/fonts/Inter-OFL.txt) and [JetBrains Mono](kit/fonts/JetBrainsMono-OFL.txt): SIL OFL 1.1. Font files are reused unchanged from the existing Studio kits. No Three.js is bundled; this style is flat HTML/CSS/SVG.
- Demo artwork, callouts and writing are original to the kit.
