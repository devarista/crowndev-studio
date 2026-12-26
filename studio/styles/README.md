# Studio styles
Saved looks the CEO can ask for by name, for any topic. Example: "make a video about DNS, style courier-world-3d".

| Style | What it looks like |
|---|---|
| courier-world-3d | 3D cutaway world, small courier characters, navy, ice-cyan and amber |

A job uses a style when its request.md has the line `Style: <name>`.
A style holds the look only. Words, icons, props and story come from each new topic.

## The studio renderer
`courier-world-3d/kit/render.mjs` is the studio's default renderer (`Renderer: studio`). It knows nothing about the look: it opens a web page
in Chrome, asks for each frame by number and pipes the pictures to FFmpeg. A job with a new look copies only this file,
never the rest of the kit.

- Put it in the stage's `src/` folder (`4-animatic/src/` or `5-animation/src/`) next to your own `index.html`. It reads `../../2b-voice`.
- The page sets `window.ready = true` when loaded and provides:
  - `init()`: async, returns `{ gpu, frames }`. Load `/voice.json`, fonts and models here.
  - `seek(f)`: draws frame `f` from the number alone. Returns 0, or an error code.
  - `memory()`: returns any object to log.
- The page draws the captions, from `/voice.json`.
- Stills: `node render.mjs --stills 0,90 --out stills`. Full video: `node render.mjs` writes `../animation.mp4`. For the animatic add `--video ../animatic.mp4`.
