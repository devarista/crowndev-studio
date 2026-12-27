# isometric-dive: style guide
Exact values live in kit/look/ and kit/topic/shots.js.

## Camera (the point of this style)
- One unbroken shot. No cuts, no fades. A change of place is always a trip through a portal: a window, a door, a screen.
- The isometric angle never changes (45 degrees round, 35.26 down). The camera travels by zoom and glide, with a slow swing of up to 7 degrees each way.

| Move | Frames | Zoom | Easing |
|---|---|---|---|
| Hold far away | 20-25 | tiny push | sine |
| Dive through a window | 48-76 | about 16 to 30 times | dive |
| Push inside a room | 40-64 | 1.3 to 1.6 times | sine |
| Dive into a screen | 48 | about 12 times | dive |
| Pull back through several worlds | 65-80 | everything, in overlap | dive |

- **Rhythm:** far, dive, look around, dive deeper, look around, pull all the way out, next place. Give each inside at least 1.2 s.
- **Aim:** the target glides to the middle while the zoom grows. `track` does this. Do not pan first and zoom after.
- **Portals:** the glass slides open as the camera arrives, so the viewer already sees the inside. Keep the window frame, sign or lamp in the
  path: things rushing past the lens sell the speed.
- **Depth:** the world inside grows more slowly than its window. `behind(..., .3)` for rooms, `.62` for a screen, which should look like a picture first.
- **Cover:** the portal must fill the whole 9:16 frame before the camera settles. Set `FULL` from its size. A window of 4.6 x 4.6 units needs 950, a screen of 3.4 x 2.3 needs 1700.
- **Motion blur:** main.js draws fast frames up to 16 times and averages them. Never remove it.
- The last frame flows into the first, so the video loops.

## Colour
The palette of flat-industrial-2d: cream #F4F0EB, rose #D5B0B0, slate #3B3B5E, navy #1A1D46, plus tints. No new hues.
- Three fixed tones per solid: light top, middle right side, dark left side. Light never moves and nothing casts a shadow.
- Mix light and dark houses so roofs and streets stay readable. Slate and navy objects carry light ink (#C9C1CE), all others navy ink.
- Glow is soft rose, only on signs, lamps and moving data. It is the one thing here that flat-industrial-2d does not allow.

## Line
- Every edge and outline is inked, with a slight wobble, changing width and a rare gap.
- Lines get thicker with the zoom, but much more slowly than the objects do. Small details use thinner lines (0.4 to 0.8).
- Curved things get an outline only, with smooth tone inside.

## Objects
- Dense and lived in: roof units, pipes, awnings, vents, balconies, shop signs, cars, small people, a cat.
- One hero building per place to enter: taller than its neighbours in front, one large window, its name in neon above.
- Rooms have no front walls. Floor and back walls run past the frame, so no empty edge ever shows.
- Something always moves: cars, data cubes, blinking lights, a tail.

## Words
Signs: short capitals, neon tube letters. Captions: Inter 800 on a paper plate at y 1420, the spoken word in a rose block.
Needed text inside x 60-960, y 220-1500.
