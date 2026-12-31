# Landscape Cutaway lessons

Topic-free rules carried from the demo build. Add general rules here as jobs teach them; keep topic words, facts and shot numbers out.

- Terrain and mechanism scenes share the same palette, material finishes and frame-deterministic motion. In close-ups, push into a part, stop, then label it.
- Underground action plays on the front strata face, drawn like a diagram on the cut earth. A traced path that draws itself on beats particles alone.
- Keep the front sightlines clear: trees and houses belong at the back row or the far side, never between the camera and the dam face or spillway.
- The tiny figure stays in every terrain scene, same place on the cap, so scale reads instantly when the camera dives. Keep it genuinely tiny and on clear ground; never park it on furniture or props, and keep labels and lights off it.
- Day-to-night is a single mix driving sky, sun and window glow together. Windows must actually glow at night, not just brighten.
- Bottom caption keywords take the accent; everything else stays paper-white. In real jobs the active spoken word takes the accent instead.
- Title text flips navy-to-cream with the night mix; mechanism chips keep cream on navy. Check legibility against the sky at both ends.
- Scene timing is fraction-based (`t = local / frames`), never absolute frame counts, so scenes can be re-timed (150 vs 75 frames) without breaking night mixes or leak progress.
- Keep water level, let downhill flow pick up speed, and use falling arcs for loose material. Cast shadows show what sits on the ground; small contact shadows and reflected highlights show how the surfaces meet.
- Cluster environmental detail into patches (scrub, pebbles, ruts) and add small functional fittings (ladder, railing, chimneys); never let detail turn into even confetti or long stripes across a structure.
- Set base colors from the palette before lighting. Use grayscale masks for pores, seams and wear. Check those textures, the cast shadows and the shader highlights at the size viewers will actually see.
- All motion is a pure function of the frame number (seeded hashes for scatter/particles). If a seek backwards changes anything, the build is wrong.
- Workpieces react locally: a stalk falls when the cutter passes it, grain speeds/slows with the part that moves it. Cause and effect in the same frame reach.
- Demo copy and geometry stay generic and are marked illustrative until a real job replaces them.
- Check every label box against the object it names at the settled framing: it must touch or clearly point at its target, never land on another prop, and leave a visible gap to neighbouring labels. Clear text from the highest scenery silhouette (about 24 px) and keep the lowest coloured block above the caption band on every terrain framing.
- Give the drawn look reference proof frames for its densest scenes and check every frame at phone width before approval. If a mechanism does not read there, enlarge the framing instead of shrinking the labels; re-derive all dependent framings from the new anchors.
- Keep one source of numbers: floor plan, framing scale, label targets and the anchors table must agree, and any layout or framing change updates every table and proof frame that depends on it.
- Route cables and hoses along floors and walls inside the room, never below the floor line; draw the ports they plug into and keep parallel runs from crossing.
- Bounce or reflection paths get their own lane, clear of the incoming wave; every residual wave needs dark edging and enough weight to read at phone width. Pin wave and particle timing to word or frame cues, and keep the stage still until the move settles.
- For camera pushes, solve the projection and verify the zoom, stage scale and offset signs at the first and last frames: a push must change scale, and swapping stages slides both stages off screen before they enter. Ticks, leader lines and indicators that point at a pushed or moving object are computed on the final frame, not placed once.
- Never copy screen pixels from the drawing into 3D world units: convert heights, offsets and clearances with the view's scale.
- Relief facets and night-lit layers must land on the drawn front-view geometry: solve each facet's rise and back-edge inset from the projection, register light layers per view so they sit on their day shapes, and check top edges to within a pixel.
- Any element whose opacity or emissive changes per frame gets its own pre-built material clone; never fade or dim a material shared through a cache.
- When a cut drops a group, drop its state too: never carry a badge, ring or gate into a stage that does not draw it. Keep the stage's cleared bands empty until the next label lands, and check the swap at mid-transition frames.
- Print clearances from the rendered silhouette edge, not from the nominal box, and keep every count and list in the prose consistent with the drawings.
