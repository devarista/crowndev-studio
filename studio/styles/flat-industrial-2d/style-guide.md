# flat-industrial-2d: style guide

Exact values live in kit/look/. This page says what they mean and where they may be used.

## Canvas and safe band
1080x1920, 30 fps. All needed text inside x 60-960, y 220-1500.

| Zone | y | Use |
|---|---|---|
| Ceiling | 0-220 | truss, pendant lamps; no text |
| Labels | 226-440 | headline, plates, tags |
| Stage | 440-1312 | the picture |
| Caption beam | 1326-1500 | captions only |
| Footing | 1500-1920 | quiet bracing; app buttons cover it |

- Beam and footing are fixed to the screen. The camera moves only what is above them.
- Scenery and thin leader lines may pass x 960. Words may not.
- In the wide, two machines of 390 x 570 stand side by side on one deck. Leave the wall empty.

## Colour
| Name | Hex | Role |
|---|---|---|
| Cream | #F4F0EB | background |
| Rose | #D5B0B0 | the one accent |
| Slate | #3B3B5E | machine bodies |
| Navy | #1A1D46 | lines, text, dark state |

- **Tints, no new hues:** paper #FBF9F6, lit wall #FDFBF8, lower room #EADBD8, light rose #EBD6D5, metal #D9CFCB, light slate #50507A, dark slate #2A2B52, lilac-grey #A9A6BC (dummy text bars only).
- **Rose means "look here":** the spoken word, a key plate, lit lamps, fittings. In the dark it marks the one thing that matters.
- **Comparison or summary:** equal fills and equal type. Rose never marks a winner. Outside a comparison it may mark one thing, such as a missing value.
- No amber, ice-cyan, red or green.

| Pair | Contrast | Use |
|---|---|---|
| Navy, paper | 15.3 | captions, plates |
| Navy, cream | 14.2 | text, lines |
| Cream, dark body | 12.2 | dark state |
| Navy, light rose | 11.6 | text on tint |
| Cream, slate | 9.4 | lines on machines |
| Navy, rose | 8.2 | key plates |
| Rose, slate | 5.4 | parts, never small text |
| Cream, rose | 1.7 | **never** text or needed lines |
| Slate, navy | 1.5 | **never** text or needed lines |

Where slate meets navy, the shape also has a cream or light slate line inside it.

## Light and dark
- Light is the normal state. Dark is a scene state with a reason, never decoration.
- Same drawing in both: swap the theme table, not the artwork.
- `lightAt`: lamps switch on one frame, surfaces change in 3 hard steps over 6 frames, lines and text switch once. No fade, no flicker.
- Dark: wall #1A1D46, bodies #262952, panels #24274F, recesses #11132F, lines and text cream. An unlit lamp is a dark lens with a cream ring.
- Paper things stay paper in the dark, so they stand out. Keep only those that matter.

## Type
Inter 800 and 700. Caveat 700 only for handwriting on paper.

| Item | Size / weight |
|---|---|
| Headline | 132 / 800, tracking -4 |
| Second headline | 86 / 800, tracking -2 |
| Large line | 62 / 800, tracking -1 |
| Caption | 60 one line, 54 two lines / 800 |
| Key plate | 38-54 / 800 |
| Plate, tag | 30-48 / 700-800 |
| Part names | 32-42 drawn / 700-800 |
| Handwriting | 44 drawn / Caveat 700 |

- Nothing under 28 px on screen, after the camera zoom.
- Sentence case. Only the wordmark is in capitals.
- **Wordmark:** THE TECH PROFESSOR, Inter 800, tracking 14 percent, navy or cream, with a rose square in front. No mascot, no company logos.

## Line weights and the zoom rule
| Weight | Use |
|---|---|
| 6 | outline of a machine or sheet |
| 5 | large parts, deck, beam |
| 4 | plates, parts, leaders |
| 2.5-3 | inner lines, ruled lines |

- Round joins on objects, square joins on frames and leaders. Corner radius 2 to 10.
- **Zoom rule:** a line never gets much thicker on screen. Call `setZoom(v.z,v.p)` before drawing under the camera. Lines drawn with `S()` then stay near their normal weight. Shapes made from a stroke (track, vents) use `SS()` and do grow.
- **Close-up details:** wrap screws, lip lines and small marks in `detail()`. They are off up to zoom 1.3 and full from 1.8.
- Hatch and dashes keep their scale during a slow push, so they do not crawl.

## Texture
- **Fine 45 degree hatch** (9 px pitch): shade under and beside things.
- **Wide hatch** (17 px pitch): ground, and the inside of "missing".
- **Paper grain:** one still grain over the picture, under the captions. Never animate it. It is baked once at start.
- **Screws and rivets** only at real joints.

## Depth layers
Back to front, with how much each follows the camera:
1. Wall seams and truss, faint line (0.4)
2. Pendant lamps and light cones, flat lighter shapes (0.6)
3. Lower room and bracing (1)
4. Machines, hard shadow 16 px right and down (1)
5. Track, moving and lifted things, shadow 12 to 20 px (1)
6. Labels, then the caption beam (fixed to the screen)

- `backdrop()` does layers 1 and 2. One flat navy tint for every shadow, hard edge, light from upper left.
- What matters gets a cream key line outside its navy outline, so it reads on slate.

## Labels and leader lines
- **Plate:** paper, navy edge, hard shadow. **Key plate:** the same in rose. **Tag:** solid navy with cream text, reversed in the dark, for terms and side notes.
- **Leader:** 4 px navy, right angles only, ends in a 16 px rose square on its target. It runs around objects as far as it can. At most two at once.
- At most two plates and one tag at once, besides the caption.
- Labels are fixed to the screen. The leader end comes from `toScreen()` on every frame.
- Take a label away before the camera leaves its object. Never let it hang over another one.

## Two fixed patterns
- **Missing:** `missing()`. Open dashed box, four corner brackets, wide hatch inside, nothing else.
- **Old:** `stale()`. Upright slate bars 8 px wide on a 20 px pitch across the whole thing. Its name stays clear on a paper halo.
- Same meaning every time, and used for nothing else.

## Captions
- On the beam, centred on x 510, one or two lines, at most 21 characters a line.
- Navy on paper; the spoken word sits in a rose block with a navy edge. In the dark: cream on navy, same rose block.
- Words do not move, grow or bounce. The block jumps on the word's start frame. Phrases change with a hard swap.
- `MIN_WORD=4` in topic/words.js keeps the block at least 4 frames on a word and delays the next word by at most 3 frames. 0 follows the voice exactly.
- No label or object enters the beam.

## Motion
Machines, not springs. Parts slide, stamp, lock and stop.

| Move | Frames | Curve |
|---|---|---|
| Plate stamps in | 5 | scale 1.06 to 1, ease-out, no overshoot |
| Plate leaves | 4 | sinks behind its own lower edge |
| Slide on a track | 10-18 | cubic-bezier(.65,0,.35,1) |
| Sliding part | 8-12 | cubic-bezier(.2,.8,.2,1), 2-frame latch of 3 px |
| Lamp | 1 | hard on or off |
| Camera move | 13-22 (one long arc up to 54) | cubic-bezier(.65,0,.35,1) |
| Camera slow push | 15-60 | cubic-bezier(.4,0,.6,1), 3 to 11 percent |

- One lead motion at a time.
- Objects never idle: no float, shake, spin, bounce, particles or motion blur. A thing moves only on a spoken word or as the result of an action.
- The camera is the source of movement. Work in close-ups of 1.8 to 2.6 and use the wide only to explain how things connect. During a hold a slow push is allowed. It may rest completely when the viewer has to read or take in a result.
- Everything is drawn from the frame number alone.

## Camera
- Flat pan and scale only, no rotation or shake. Move on a word, to the thing being said, and frame it whole: no needed word cut by the frame edge or the caption beam.
- Compared things get the same zoom, height and travel time.
- Continuous travel comes first. A change of subject is a sheet sliding in, not a cut or a wipe.
- **How much:** the approved level is about one real move every 1.5 to 2 seconds, more than half of the video at zoom 1.8 or closer, and the camera in motion about two thirds of the time. Wide is 1.06.
- Fastest travel so far: about 175 px a frame. Long trips pull back on the way (`dip` 0.2 to 0.55).
- Stand still only where the story needs it: a reveal, a summary to read, the last frame.

## Summary layout
A drawing sheet with corner blocks slides up over the works. Two equal halves, one short line each, one rose plate joining them. Zoom into each half for the same time, then rest on the full sheet for at least 1.3 s.

## Sound character
Dry, small and mechanical: stamp, latch, track, switch, pen. No whoosh trails, sparkle or cartoon sounds. No music unless the CEO asks.

## Looks cheap: do not
- Leave a large shape as one flat fill with no inner line, shade strip or fitting.
- Use stock icons, emoji-like faces, mixed line weights or soft shadows.
- Centre everything, or fill empty space with decoration.
- Copy an object, layout or word from a reference video or an earlier job.
