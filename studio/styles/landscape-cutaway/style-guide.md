# Landscape Cutaway style guide

## Palette

Set base colors from `isometric-dive` and `flat-industrial-2d` before lighting. Three.js reuses those colors with no tone mapping. Grayscale wear and lighting create light and dark values within the palette.

| Cream | `#F4F0EB` | sky by day, dam concrete, title at night |
| Rose | `#D5B0B0` | the one accent (figure, gates, arrows, label dots) |
| Slate | `#3B3B5E` | roofs, trees, middle strata |
| Navy | `#1A1D46` | ink, dam cap, bedrock, sky by night |

Tints, no new hues: paper `#FBF9F6`, rose tint `#EBD6D5`, lower rose `#EADBD8` (surface and ground), light slate `#50507A`, dark slate `#2A2B52`, lilac-grey `#A9A6BC` (strata stones). Three derived tints: water `#8B8DB4` (light slate toward cream), rose deep `#B07A86` (caption keywords in real jobs), grain `#EAD9BE` (grain and straw only).

## Terrain scenes

- Build a diorama with a level surface, irregular strata bands, and embedded stones clustered in sediment beds. Keep trees and houses out of the foreground sightlines.
- One idea per scene: surface establishing, underground cross-section, night wide. The camera moves over the first 70% of a scene and then holds for reading; underground scenes face the strata front-on.
- Underground routes (leak path, seepage) play on the front face so they read as diagrams drawn on the cut earth.
- A tiny figure (rose torso, cream head) stands on the dam cap in every terrain scene for scale.
- One frame-driven mix darkens the sky and the daylight. At night, window lights brighten the nearby walls and ground, and the spillway flows into its catch basin.

## Mechanism scenes

- One machine stage per scene: open wider, push into an extreme close-up of the working part, settle by 70%, then hold still while labels fade in. Hard cuts between stages.
- Keep the machine readable: bolt rings mark rotating joints, ribs outline cut housings, and the lowered bin wall exposes the accumulating pile. Tread marks and offcuts add scale to the ground.
- Machine titles use the dark chip (navy bar, rose left edge) instead of plain title text. Workpieces react locally (stalks fall as the cutter passes, grain flows drum → sieve → chute → screw → bin).

## Detail, shadows and texture

- Use the separate grayscale wear textures in `kit/look/texture.js`: uneven soil, porous concrete, and directional scoring on metal. The material shader applies each mask to surface value and roughness as well as bump.
- A low directional key casts filtered shadows across the scenery. A weaker fill and rim keep joints and recesses legible. Contact shadows anchor the terrain block, structures and machines, and window lights create local pools of light in the night shot.
- Check the rendered picture at phone size. Soil texture should still be visible after downscaling, and bolts, joints, and shadows should remain readable.

## Physics rules

- The lake surface stays level. Its shader animates crossed ripples and glancing highlights; the spillway shader moves foam downhill and into the basin. Both get time from the requested frame.
- Seepage follows the traced path. Spillway streaks accelerate down the chute (`u = raw²`). These are visual approximations.
- Falling grain uses constant-acceleration vertical arcs. The stalks pivot from their bases and ease against the ground, and the grain pile grows from the bin floor.
- All motion is a pure function of the frame number; no accumulated or random state.

## Text and captions

- Scene title top-left in navy 700 (cream at night), no box for terrain scenes; dark chip for mechanism scenes. Part labels are cream pills with a rose dot, faded in after `revealFrame` at the settled framing.
- Demo bottom line: Inter 800 cream with navy shadow, keywords in light rose. In real jobs this line is replaced by word-timed captions (active word in rose deep) in the reserved band.
- Master 1080×1920 at 30 fps. Required text stays within x 60–960, y 220–1500 and at least 28 px; reserve y 1326–1500 for word-timed captions in finished jobs.
- Demo fixtures carry an "Illustrative demo" pill (top-right); story scenes omit it.
