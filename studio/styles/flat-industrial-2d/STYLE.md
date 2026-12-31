# Style: flat-industrial-2d
A printed works drawing: machines seen flat from the front, thick navy line, cream paper, one rose ink, and a camera that
moves in close and keeps moving. Fully 2D: no 3D models, no Three.js, no gradients, no blur, no glow.

It is a look, not a story. It fits topics that work like machines with parts: how two tools differ, what happens step by
step, what is kept and what is lost, cause and effect. It is a poor fit for characters with feelings, landscapes or real footage.

## Read in this order
1. lessons.md (wins over everything else here)
2. style-guide.md (colour, type, line, layout, captions, light, motion, camera)
3. preview/ (placeholder renders of the kit)

## How to build with it
- Research, script, facts, objects and words are new for every topic. Carry nothing over from an earlier video.
- Copy kit/ into the job's 5-animation/src/ (or 4-animatic/src/ for the draft). Add ../courier-world-3d/kit/render.mjs next to index.html (the one studio renderer). It expects ../../2b-voice.
- Keep look/, fonts/, index.html and main.js. Rewrite the three files in topic/:

| File | Holds |
|---|---|
| topic/words.js | on-screen words with frames, caption phrases, shortest time per caption word |
| topic/things.js | the drawn objects of the topic |
| topic/shots.js | camera views and moves, light changes, what happens when |

- The video length and the caption words come from voice.json. The page stops with an error when a caption word differs from the voice.
- captions.js draws the captions, so no later stage adds any.
- Every frame is drawn from its number alone. No timers, no randomness.
- GitHub always uses the studio's render.mjs, so changing the copy in src/ has no effect.

| look/ file | Gives |
|---|---|
| theme.js | colours, light and dark tables, `lightAt` for the change between them |
| svg.js | shapes, text, line weight by zoom, hatch, grain, close-up `detail` |
| camera.js | `viewAt` (views, moves, slow pushes, dips), `follow` for slower layers, `toScreen` for leader ends |
| motion.js | easings, `latch`, `press`, `stamp`, `show` |
| parts.js | wall, lamps, `backdrop`, deck, track, plates, labels, leaders, missing and old patterns, sheet, wordmark |
| captions.js | beam, captions, `holdWords` |

## Try it
Copy kit/ and studio/styles/courier-world-3d/kit/render.mjs to `studio/jobs/<job>/5-animation/src`, copy kit/placeholder-voice.json to `studio/jobs/<job>/2b-voice/voice.json`, then:
`node studio/cloud.mjs stills studio/jobs/<job>/5-animation/src 0,120,258,400` (renders on GitHub, about 2 minutes).
For a real job, delete placeholder-voice.json from src/ and use the approved voice.

## Fonts
Inter 700 and 800, Caveat 700. SIL Open Font License 1.1, texts in kit/fonts/.

## Past videos
history.md and examples/ hold earlier jobs once the studio adds them. Use them for technique only. Never copy their words, objects or facts.
