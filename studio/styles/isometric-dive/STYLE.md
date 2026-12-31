# Style: isometric-dive
A hand-inked isometric town where the camera is the main character. It starts far away, dives through a window, shows what is
inside, dives again into something in that room, and pulls all the way back out, in one unbroken shot. Built with Three.js,
but it must look like a drawing: flat tones, ink lines, soft neon. Never like a rendered 3D model.

It is a look, not a story. It fits topics with an inside: how something works under the hood, what happens behind an app,
layers, networks, data centres, "zoom in and see". It is a poor fit for a topic with only one flat thing to show.

## Read in this order
1. lessons.md (wins over everything else here)
2. style-guide.md (camera first, then colour, line, light, objects)
3. preview/sample.mp4 (the 15 second silent sample) and preview/sheet.png (one picture every 10 frames)

## How to build with it
- Research, script, facts, places and signs are new for every topic. The town, room, board and hall in topic/ are the sample. Replace them.
- Copy kit/ into the job's 5-animation/src/ (or 4-animatic/src/ for the draft). Add ../courier-world-3d/kit/render.mjs next to index.html (the one studio renderer). It expects ../../2b-voice.
- Keep look/, fonts/, vendor/ and index.html. Rewrite topic/, and the part of main.js that says which world is behind which portal.

| File | Holds |
|---|---|
| look/theme.js | colours, three tones for each solid |
| look/ink.js | shapes, ink lines, neon glow, `portal` |
| look/camera.js | `track` (keys: frame, target, zoom, easing), `aim`, `behind` (the world inside a portal) |
| look/parts.js | buildings, windows, signs, awnings, roof parts, trees, lamps, cars, people |
| look/letters.js | neon tube capitals for signs |
| look/captions.js | captions from voice.json; no voice file means no captions |
| topic/shots.js | the camera path, window opening, video length (`FRAMES`) |
| topic/city.js, topic/rooms.js | the sample worlds |

- `FRAMES` is fixed in topic/shots.js. For a real job, set it from the last word in voice.json and place the keys on spoken words.
- Everything is drawn from the frame number alone. No timers, no unseeded randomness.
- Render on GitHub: `node studio/cloud.mjs stills <job>/5-animation/src 0,120,300`, then `video ... --machines 15`.
  The 450-frame sample took about 7 minutes.

## Licences
Three.js: MIT (kit/vendor/LICENSE). Inter: SIL OFL 1.1 (kit/fonts). All drawings and sign letters are original code.
