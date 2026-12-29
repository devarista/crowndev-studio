# Neon-blueprint style guide

## Layout

Work at 1080 × 1920 and 30 fps. Keep required text within x 60–960 and y 220–1500. Reserve y 1326–1500 for captions. The kit uses an 840 px column beginning at x 96; compare cards split it into two 404 px cards. The progress segments below the caption band are optional furniture.

Use Inter 800 for key headline words and Inter 700 in light rose for the rest, at 68 px on standard scenes and 86 px on statements. Headline words arrive one at a time in reading order, 10 frames apart, each easing in over 9 frames. Use JetBrains Mono for code, URLs and labels. Keep required text at 28 px or larger on the master; reserve that floor for labels and code. Shorten or split a scene when a headline or code card needs more room. Inspect at phone size before approving a shot.

| Layout | Reading order | Cards |
|---|---|---|
| Compare | Kinetic headline → two browser cards typing side by side → outcome pills → note → source | A in rose, B in cream on slate, sliding in from their sides. Letter chips carry the sides without colour. |
| Code | Kinetic headline → one wide browser card typing → selected line → note → source | One card, one changed line. The marked line fills rose at the reveal. |
| Diagram | Kinetic headline → line diagram → outcome pills → note → source | Thin strokes on the blueprint grid. The second home fades in at the reveal. |
| Statement | Display headline → struck phrase draws → note → source | One phrase is struck through in cream at the reveal. Use for the turn in the argument. |
| Checklist | Kinetic headline → lettered rows reveal → note → source | Rows A/B/C arrive one by one just before the reveal; the note lands at the reveal. |

## Color

| Color | Hex | Use |
|---|---|---|
| Navy | `#1A1D46` | Canvas, ink on rose, recess text ground |
| Recess | `#11132F` | URL pills, deep diagram faces |
| Panel | `#24274F` | Browser card ground |
| Slate | `#3B3B5E` | Side B ground, diagram fills |
| Grid | `#2A2B52` | Blueprint grid lines, card alt ground |
| Line | `#50507A` | Card rules, rings, dashed guides |
| Cream | `#F4F0EB` | Text, side B borders and chip, strike line |
| Light rose | `#EBD6D5` | Soft headline words, secondary text |
| Rose | `#D5B0B0` | The one accent: side A, key words, selection |

Use navy text on rose, cream text on navy or slate, and a letter, border or icon for meaning that survives without colour. A key word appears in rose text while the headline builds, then fills rose with navy text at the reveal. Side A is always rose with an `A` chip; side B is always cream-bordered slate with a `B` chip. Paper `#FBF9F6` and panel alt `#262952` may support panels. No other hues.

## Motion

The [30-second sample](preview/neon-blueprint-30s-silent.mp4) runs five 6-second scenes. Set the order, duration and reveal timing to fit each story; these are the patterns to reuse.

| Sample time | Layout | Motion to reuse |
|---|---|---|
| 0–6 s | Compare | Whip in from big (1.16×), words land one by one, cards pop in and type, key word boxes at the reveal, pills and note arrive. |
| 6–12 s | Code | Whip in from small (0.86×); the card pops in and types, then the changed line fills rose. |
| 12–18 s | Diagram | Side whip from the left (1.12×); the diagram pops in, the second home fades in at the reveal. |
| 18–24 s | Statement | Deep dive from below (1.18×); large words land, then the struck phrase draws its cream line. |
| 24–30 s | Checklist | Small rise from the right (0.88×); rows A/B/C slide in, the key word boxes at the reveal. |

**Transition whips.** Every scene exits over its last 10 frames: zoom to 1.10×, rise 44 px, blur to 14 px. The next scene enters over 14 frames with an ease-out whip from its own offset, clearing from 12 px blur to sharp. Cycle the five entries by scene index — big zoom-settle (1.16×, +42 px), rise from small (0.86×, +34 px), side whip (1.12×, −66 px), deep dive (1.18×, +56 px), small rise (0.88×, +50 px). The dark canvas is continuous across the cut, so the two moves read as one camera whip.

**Camera.** Inside a scene the camera makes a slow push-in: zoom 2%, 14 px upward drift (from +6 to −8 px) and 12 px lateral drift alternating direction per scene. At the reveal a 0.8% zoom punch eases in over 10 frames and relaxes by the reveal + 52. Keep these values so the first and last frames still leave required text inside the safe area. The blueprint grid drifts 0.5 px per frame and the rings 0.24 px for parallax. Cards, the code window and the diagram pop in at their own beat: scale 0.86→1, 20 px rise and 6 px blur clearing over a 16-frame ease-out (compare cards stagger 5 frames).

Word steps are every 10 frames with a 9-frame ease; typing runs from frame 26 to six frames before the reveal with a softly pulsing cursor; the detail reveal eases over 12 frames; the strike draws over 16 frames. Nothing changes on a single frame: the keyword box sweeps its background width, the selected line fades its fill and interpolates its text colour, and pills, note, source and checklist rows fade and rise from 0 to full. Hold the clean result long enough to read it.

All motion is computed from the frame number in `seek(frame)`. Do not add CSS transitions, keyframe animations or timers: the same frame must draw identically in any seek order, forwards or backwards.

The blueprint grid, rings and cross guides are quiet furniture. Keep required text clear of the progress segments and the caption band, and leave room for platform chrome.
