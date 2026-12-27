# Editorial depth: reusable news and explainer style

## Intent and approval

Create one reusable Crown Studio style for general news, coding/tech news, and illustrated explanations. The user approved the editorial-first hybrid proposal with "yes please do it" after seeing the three layouts, palette, and Three.js approach.

This approves the style direction. It does not approve a narration, a finished video, a production render, changes to another job, or changes to the studio pipeline.

## Reference

User-uploaded video:
`C:\Users\arzaa\AppData\Local\Temp\opencode\uploads\c6332206-f45b-4d49-ae9d-7ccb1657bd23\App-mu masih nongkrong di laptop karena takut biaya server 💻Rilis app pertama bisa modal Rp0 pak.mp4`

Measured duration: 49.236042 seconds; picture: 720x1280 at 30 fps.
Sampled frames show sparse editorial cards, light/dark sections, selection-box highlights, code windows, progressive diagrams, and charts. A sampled two-second sequence shows a database illustration filling while labels and a chart appear progressively.

Borrow the information hierarchy and motion techniques. Do not copy its wording, logos, exact compositions, assets, audio, or music.

## Approaches

- Selected: editorial-first hybrid. Screen-aligned text, code, images, and charts sit above shallow Three.js geometry. This supports all three content types without forcing text into a perspective view.
- Considered: illustration-first Three.js scenes. Useful for object explanations, but less suitable for long headlines, screenshots, and code.
- Considered: separate looks for each content type. Rejected because the user approved one reusable style with three layouts.

## Visual system

Proposed saved style name: `editorial-depth`.

The user requested the `flat-isometric-2d` palette. That exact saved name was not found. The proposal explicitly identified the existing `flat-industrial-2d` / `isometric-dive` palette, and the user approved proceeding:

| Token | Hex | Use |
|---|---|---|
| Cream | #F4F0EB | Light canvas and reversed text |
| Rose | #D5B0B0 | Current focus and selection |
| Slate | #3B3B5E | Objects and dark cards |
| Navy | #1A1D46 | Text, outlines, dark canvas |

Use the existing palette's documented tints. Rose must not be the only indication of status or a comparison winner. Images retain their source colors inside a bounded image region; interface chrome and drawn illustrations use the palette.

Builder proposals, not separately supplied user requirements:
- Canvas: 1080x1920, 30 fps, matching Crown Studio.
- Required text: x 60-960, y 220-1500; caption area y 1326-1500 remains clear of other content.
- Inter for headings/body; a bundled licensed monospace font for code.
- At least 28 px for necessary text after projection/scaling. Reflow or split long content; never shrink indefinitely.
- Light is the default. Dark sections need a content reason.

## Layouts

- General news: headline, bounded image, short context, quote or timeline, and a source/date line. No terminal or code decoration.
- Coding/tech news: code or terminal window, screenshot, changed-line highlight, before/after or short impact statement.
- Explainer: one main mechanism with staged labels, connected steps, annotated images, or a comparison.

All layouts share spacing, type, colors, captions, and highlight behavior. Content and evidence change by topic.

## Depth and motion

Three.js provides real shallow-depth cards, simple flat-shaded objects, diagrams, occlusion, and restrained camera movement. Use an orthographic camera by default.

Text, source labels, code, and captions stay screen-aligned in HTML/SVG. Camera movement never reduces readability. Stop the camera during reading holds. Reveal one important idea at a time; avoid continuous floating, decorative spins, and obligatory isometric worlds.

Use deterministic frame-number evaluation. Support the existing studio renderer's `window.ready`, async `init()`, `seek(frame)`, and `memory()` contract. Captions are drawn once by the animation layer when real voice timing exists. No fabricated voice file.

## Scope and safeguards

Deliver a saved style guide, lessons, reusable kit, explicit demo fixtures, tests, and a visual preview after the necessary approvals. A static preview should show all three layouts.

No new narration, voice generation, music, full sample video, publication, paid asset purchase, or pipeline changes are included. A moving sample needs its own approved treatment and applicable review gates.

Do not create production/job files before applicable gates. Do not change the OSI trailer, the parked database job, existing styles, or unrelated working-tree changes.

## Execution constraint

On inspection, `node studio/studio.mjs next` returned job `2026-12-27-osi-01-trailer`, step 9/31, `WAIT_FOR_CEO`, gate `Script approved`.

The local rules require studio sequencing and allow parking only at the user's request. Ask permission before parking this job and starting separate style development. Do not spoof state, skip stages, or dispatch a studio role that `next` has not named. If style-only development requires an exception to the video workflow, obtain that exception explicitly.
