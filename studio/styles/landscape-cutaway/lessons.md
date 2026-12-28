# Landscape Cutaway lessons

Topic-free rules carried from the demo build. Add general rules here as jobs teach them; keep topic words, facts and shot numbers out.

- Terrain and mechanism scenes share the same palette, material finishes and frame-deterministic motion. In close-ups, push into a part, stop, then label it.
- Underground action plays on the front strata face, drawn like a diagram on the cut earth. A traced path that draws itself on beats particles alone.
- Keep the front sightlines clear: trees and houses belong at the back row or the far side, never between the camera and the dam face or spillway.
- The tiny figure stays in every terrain scene, same place on the cap, so scale reads instantly when the camera dives.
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
