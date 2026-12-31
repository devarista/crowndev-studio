---
name: style-generator
description: Generate a new saved studio style in studio/styles/<name>/, without a pipeline job. Use when the CEO asks for a new look/style or supplies a reference video or image to turn into a style.
---
Generate a new saved style in `studio/styles/<name>/` from the CEO's request (a description and/or reference file paths such as a video or image). Work directly yourself: do not spawn studio subagents (the guard blocks them without an open job).

## No job

This is style development only, never a video job. Do not run `studio.mjs new`, `next`, `park`, `resume`, `done`, `approve` or `reject`; do not create anything under `studio/jobs/`; do not edit `state.json`, `pipeline.json`, or `.current`. If a job is open, leave it untouched. The finished style works on its own via a `Style: <name>` line in a future job's `request.md`.

## Input

If you cannot tell from the request, ask the CEO once, only for what is missing: style name (kebab-case), 2D, 3D or hybrid, light, dark or both, and any palette override. Everything else, decide yourself and say so in your report.

## Default palette — from the 2D styles, never from 3D

Unless the CEO supplies other colours, use the palette shared by `isometric-dive` and `flat-industrial-2d`:

- Cream `#F4F0EB` — background
- Rose `#D5B0B0` — the one accent
- Slate `#3B3B5E` — secondary bodies/panels
- Navy `#1A1D46` — ink, lines, dark state

Tints documented in those two style guides are allowed; no new hues. Never take colours from `courier-world-3d` or any 3D kit (its navy/ice-cyan/amber world), and never let Three.js lighting, shading or tone mapping choose the colours: fix the palette in the HTML/CSS layer first, and if the style uses Three.js, give its materials these same hex values — 3D supplies depth, shape and motion only. A palette the CEO states in the request overrides this default for this style.

## Reference files

If a reference video or image is supplied, probe and look before building: `ffprobe` the file, sample frames or a contact sheet, and note composition, pacing, typography, layout devices and palette behaviour. Take techniques only — never copy its script, wording, media assets, exact layouts or audio. The default palette rule above still wins over colours sampled from a 3D reference, unless the CEO said to match the reference.

## Build `studio/styles/<name>/`

Follow the anatomy of the existing styles (`studio/styles/README.md`):

- `STYLE.md` — what the look is, how to use it in a job (`Style: <name>`, `Renderer: studio`), fixture fields, included licences.
- `style-guide.md` — palette table with exact hexes, type, spacing, motion rules. Master 1080×1920 at 30 fps; required text stays within x 60–960, y 220–1500, at least 28 px; reserve y 1326–1500 for captions when real voice timings exist.
- `lessons.md` — starting rules from this build, topic-free (no topic words, facts or shot numbers).
- `kit/` — a topic-free kit with its own `index.html`, `look/`, and `topic/demo.js` fixtures (original artwork/copy, visibly marked illustrative; drop the demo marker in real jobs). The page must expose `ready`, async `init()`, `seek(frame)` and `memory()`, and draw the same frame from the frame number alone, in any seek order. Do not put a `render.mjs` in the kit: there is one studio renderer, `courier-world-3d/kit/render.mjs`, and jobs copy it from there. Bundle the runtime/fonts the kit uses with their licence notices (Three.js MIT, Inter/JetBrains Mono OFL, or equivalents); licence-clean assets only, nothing paid.
- `preview/` — a silent motion sample (mp4) plus a still sheet or style-frames PNG of actual kit output; add an `index.html` preview page if the look needs a static page. No narration or audio in the preview.

## Tests

Create `studio/<name>.test.mjs`, modeled on `studio/editorial-depth.test.mjs`: the style resolves through `savedStyles()`/`styleOf()`; palette values are exactly the hexes in the guide; every demo layout fits the master and caption band with overflow reported instead of clipped; frame state repeats after forward and reverse seeks. Run `node --test studio/<name>.test.mjs` and fix until it passes.

## Register and verify

- Add one row for the style to the table in `studio/styles/README.md` (name + one-line description of the look).
- Render stills before any video, per the "Rendering on GitHub" section of `studio/styles/README.md`, and look at the preview frames at phone size. Text must be legible with platform UI overlaid; fix overflow by shortening or splitting content, never by shrinking text below 28 px.
- Re-run the new test file after the final build.

## Report

Finish with: the style name and folder, the palette used (default or CEO override), files created, preview path, test result, and the one-line usage (`Style: <name>`). State anything you could not verify as UNVERIFIED. Do not start a job, approve anything, or use the style in a video unless the CEO asks next.
