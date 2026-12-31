# Studio styles
Saved looks the CEO can ask for by name, for any topic. Example: "make a video about DNS, style courier-world-3d".

| Style | What it looks like |
|---|---|
| courier-world-3d | 3D cutaway world, small courier characters, navy, ice-cyan and amber |
| flat-industrial-2d | Flat 2D works drawing, machines from the front, cream, navy and rose, close-ups and a busy camera |
| isometric-dive | Hand-inked isometric town in cream, rose and navy; one unbroken camera that dives through windows and back out |
| [editorial-depth](editorial-depth/STYLE.md) | Editorial cards, code windows and illustrated explainers in cream, rose and navy, with shallow Three.js depth |
| [object-lab](object-lab/STYLE.md) | Matte Three.js exploded views with a cream backdrop, sharp part labels and rose highlights |
| [cutout-desk](cutout-desk/STYLE.md) | Torn-paper maps, halftone cutouts and dated clippings for news, history and culture |
| [landscape-cutaway](landscape-cutaway/STYLE.md) | 3D explainer dioramas: terrain cross-sections with a traced leak path and day-to-night spillway, plus toy machine stages (cutter, drum, screw) in extreme close-up |
| [neon-blueprint](neon-blueprint/STYLE.md) | Dark navy blueprint with faint grid, kinetic word-by-word headlines, typing browser/code cards and rose-vs-cream comparisons |
| [paper-invert](paper-invert/STYLE.md) | Alternating cream/navy step cards with counting figures, bar charts, selection boxes and a circle-wipe invert |

A job uses a style when its request.md has the line `Style: <name>`.
A style holds the look only. Words, icons, props and story come from each new topic.

## The studio renderer
`courier-world-3d/kit/render.mjs` is the studio's default renderer (`Renderer: studio`). It knows nothing about the look: it opens a web page
in Chrome, asks for each frame by number and pipes the pictures to FFmpeg. It is the only copy: the other style kits do not carry one. Every job copies this
file next to its page; a job with a new look takes this file only, never the rest of that kit.

- Put it in the stage's `src/` folder (`4-animatic/src/` or `5-animation/src/`) next to your own `index.html`. It reads `../../2b-voice`.
- The page sets `window.ready = true` when loaded and provides:
  - `init()`: async, returns `{ gpu, frames }`. Load `/voice.json`, fonts and models here.
  - `seek(f)`: draws frame `f` from the number alone. Returns 0, or an error code.
  - `memory()`: returns any object to log.
- The page draws the captions, from `/voice.json`.
- Drafts open the page at half the pixel size. Lay out in 1080x1920 CSS pixels and give WebGL `setPixelRatio(devicePixelRatio)`, as the kit does; a page that ignores it still works but renders slower.

### Rendering on GitHub
Every render with this renderer runs on GitHub, not on the CEO's computer. Run from the project folder:
- Stills: `node studio/cloud.mjs stills <src folder> 0,90` saves pictures in `<src folder>/stills`.
- Video: `node studio/cloud.mjs video <src folder>` writes `animatic.mp4` (stage 4) or `animation.mp4` (stage 5) next to `src/`.
  Stage 4 renders as a draft: half size and every second frame, saved as a normal 1080x1920, 30 fps file with the same length. Everything else is full quality. `--quality draft` or `--quality full` overrides this.
- Style frames or another plain page: `node studio/cloud.mjs page <file.html>` saves one tall PNG next to it. It also prints `LAYOUT` lines for text on text, cut-off text and text off the page. Boxes and lines drawn behind text, and text drawn in a canvas, are not checked.

The command waits up to 9 minutes, so give your shell tool a 10 minute timeout. If it says STILL RENDERING, run `node studio/cloud.mjs collect` until the file is saved. Never submit the same render twice to hurry it.
Only the source folder (or the page's folder) and `2b-voice` are uploaded, so everything the page loads must be inside. Videos, logs, hidden files, `.env` and folders named `stills`, `out` or `node_modules` are left out.
There is no graphics card, so frames are slow: check stills first, and render the full video only when they are right.
If GitHub rendering does not work, stop and report it. Render on the computer (`node render.mjs --stills 0,90 --out stills`, or `node render.mjs`) only if the CEO agrees.
