# Paper-invert style guide

## Layout

Work at 1080 × 1920 and 30 fps. Keep required text within x 60–960 and y 220–1500. Reserve y 1326–1500 for captions. The kit uses an 840 px column beginning at x 96; the name row indents to x 184 beside the letter chip. The segmented progress rail and watermark below the caption band are furniture.

Use Inter 800 for the headline, name and figure, Inter 700 for the sub-line and note, JetBrains Mono for eyebrow, source and progress, and one serif italic word or line per scene. Headline words appear one at a time every 6 frames. Keep required text at 28 px or larger on the master; reserve that floor for eyebrow and source labels. Put one figure per scene. Inspect at phone size before approving a shot.

| Part | Reading order | Notes |
|---|---|---|
| Eyebrow | Step label → tag | Mono, small. The label carries the step number. |
| Headline | Words pop in left to right | One word is highlighted with a rose marker that sweeps in at the reveal. |
| Name row (step) | Letter chip → name → sub-line | One serif italic word is allowed in the sub-line. |
| Figure (step) | Counting number or glyph, then unit | Selection box lands at the reveal, sized to the measured number plus its unit (or the glyph's ink width), never the full column. |
| Chart (step) | Bars rise left to right | The last bar turns rose at the reveal. No axis labels. |
| Tiers | Two plan panels, each counting | The picked panel takes the selection box and rose border at the reveal. |
| Close | Serif lead-in → giant word | The word settles in over 14 frames; the selection box lands at the reveal. |
| Progress | One segment per scene | Past segments ink, current rose, future rule. |

## Color

| Color | Hex | Use |
|---|---|---|
| Cream | `#F4F0EB` | Light canvas; text on navy or slate |
| Paper | `#FBF9F6` | Light panel support |
| Rose | `#D5B0B0` | Selection box, marker highlight, hot bar, current progress segment |
| Slate | `#3B3B5E` | Secondary text, dark panels, bars on cream |
| Navy | `#1A1D46` | Dark canvas, ink on cream |
| Lower room | `#EADBD8` | Quiet secondary fills on cream |
| Metal | `#D9CFCB` | Inactive progress segments on cream |
| Light slate | `#50507A` | Bars, rules and inactive segments on navy |
| Dark slate | `#2A2B52` | Quiet secondary fills on navy |

Light scenes are cream with navy text. Dark scenes are navy with cream text. Rose is the only accent in both modes, and the selection box always pairs its border with corner handles so the marked figure reads without colour. The marker highlight keeps navy text on rose in both modes. Alternate modes between steps; two light or two dark scenes in a row lose the invert beat.

## Motion

The [30-second sample](preview/paper-invert-30s-silent.mp4) runs five 6-second scenes. Set the order, duration and reveal timing to fit each story; these are the patterns to reuse.

| Sample time | Scene | Motion to reuse |
|---|---|---|
| 0–6 s | Light step | Iris opens, headline words pop, figure counts up, bars rise and the marker, box and note land at the reveal. |
| 6–12 s | Dark step | The same frame flips to navy through the iris; the count runs under a dark panel. |
| 12–18 s | Light step | A glyph fades in place of a counted figure while bars and the note settle. |
| 18–24 s | Dark tiers | Two plan figures count side by side; the selection box snaps to the picked panel. |
| 24–30 s | Close | The giant word settles in; the serif lead-in holds; the selection box lands at the reveal. |

Each scene opens with a 12-frame circle iris from the centre (50% 42%), scaling to 78% radius. The count runs from frame 14 to 84 with an ease-out; bars stagger by 8 frames from frame 34 with a 24-frame ease; the glyph fades in from frame 20. The marker sweeps over 12 frames while the highlighted word interpolates colour; selection boxes fade in and scale 0.94→1, the picked panel border blends from rule to rose, and the note and source fade and rise. Nothing changes on a single frame: no hidden toggles and no instant colour flips. Hold the clean result long enough to read it. Use hard cuts between subjects when they preserve orientation.

All motion is computed from the frame number in `seek(frame)`. Do not add CSS transitions, keyframe animations or timers: the same frame must draw identically in any seek order, forwards or backwards.

Leave room for captions and the platform chrome. The watermark and progress rail sit below the caption band and must never carry required information.
