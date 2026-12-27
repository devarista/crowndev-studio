# Editorial-depth style guide

## Layout

Work at 1080 × 1920 and 30 fps. Keep required text within x 60–960 and y 220–1500. Reserve y 1326–1500 for captions. The kit uses an 840 px column beginning at x 96. The section counter below that band is optional furniture.

Use Inter 800 for the headline and Inter 700 for explanatory text. Use JetBrains Mono for code and character-aligned labels. Keep required text at 28 px or larger on the master; reserve that floor for labels. Wrap or split a scene when a headline, quote or code window needs more room. Inspect at phone size before approving a shot.

| Layout | Reading order | Three.js |
|---|---|---|
| News | Headline → bounded image → context, quote or dated timeline → attribution | Shallow card backing. Use the actual asset’s own colors within the image. |
| Coding | Change headline → literal snippet, terminal or close screenshot → impact | One card with shallow edges. A selected line has a label and boundary as well as a fill. |
| Explainer | Question → diagram or annotated image → steps | Flat solids, occlusion and matching labels. Reveal one new relationship against a stable view. |

The news fixture uses an original illustrated route and a context line. The tech fixture highlights one literal line. The explainer uses a cross-section with two reading states. For a real story, replace the demonstration copy and add the source where it supports the claim. Keep quotes exact and clearly attributed.

## Color

| Color | Hex | Use |
|---|---|---|
| Cream | `#F4F0EB` | Default canvas; text on navy or slate |
| Rose | `#D5B0B0` | Current selection, marked parts and step numbers |
| Slate | `#3B3B5E` | Sides, secondary panels and dark code card |
| Navy | `#1A1D46` | Ink, outlines and dark canvas |

Paper `#FBF9F6`, light rose `#EBD6D5`, dusty rose `#EADBD8` and the existing slate/metal tints can support the four approved colors. Use navy text on rose, cream text on navy or slate, and a solid border, label or number for meaning that survives without color. Keep paired comparisons balanced.

## Motion

The [15-second sample](preview/editorial-depth-15s-silent.mp4) shows three ways to pace an editorial scene:

| Sample time | Layout | Motion to reuse |
|---|---|---|
| 0–5 s | General news | Hold the headline and map in place. Trace a single route with a moving marker, then reveal the context line at arrival. |
| 5–10 s | Coding news | Let the viewer see the code window, then select one line and explain its effect. Keep the code in place through the reveal and reading hold. |
| 10–15 s | Explainer | Establish the shallow Three.js diagram before revealing the next step. Keep the framing fixed as the flow arrows appear. |

Use these as starting patterns. Set the order, duration and reveal timing to fit each story.

Bring a code selection or supporting note in on the relevant beat. In an explainer, reveal a step while the headline, baseline diagram and reading position stay fixed. The demo uses a twelve-frame ease for the diagram’s new detail. Rest on the clean result long enough to read it. Use hard cuts between subject changes when they preserve orientation. Any camera move belongs to the Three.js layer; the reading layer stays still.

The kit uses an orthographic camera, matte materials and individually colored faces. Use shallow depth only where overlap, a part or the shape benefits from it. For evidence such as code, quotes and charts, preserve direct legibility. Leave room for captions and the platform chrome.
