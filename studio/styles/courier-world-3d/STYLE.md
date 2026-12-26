# Style: courier-world-3d
A look, not a story. Use it for any topic that can be shown as something being carried, passed or checked
between parts: networks, APIs, databases, queues, operating systems, payments, how a request travels.

## Read in this order
1. lessons.md (wins over everything else here)
2. style-guide.md (palette, type, layout, light, motion)
3. preview/ (placeholder renders of the kit)

## How to build with it
- Research, script, facts, icons and props are new for every topic. Carry nothing over from an earlier video.
- Copy kit/ into the job's 5-animation/src/. render.mjs expects ../../2b-voice (voice.wav and voice.json).
- Rewrite content() and words() in main.js. Video length and captions follow voice.json. overlay.js draws the captions, so no later stage adds any.
- Reusable as they are: scene.js (lights, materials, props), rig.js (courier), timeline.js, overlay.js, render.mjs.
- Try it: `node studio/cloud.mjs stills <job>/5-animation/src 0,90` (renders on GitHub)

## Past videos
history.md and examples/ hold earlier jobs, for ideas about technique only. Never copy their words or facts.
