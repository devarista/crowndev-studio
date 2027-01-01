# Crown Studio V2 (opt-in, experimental)

V1 is unchanged and stays the default. A job runs V2 only when it is opened with `--v2`.

```
node studio/studio.mjs new --v2 "<title>"
node studio/studio.mjs next      # SPAWN an agent, RUN_STEP, ASK_..., or WAIT_FOR_CEO
node studio/studio.mjs run       # runs the deterministic step `next` names
node studio/studio.mjs reopen <stage> "<why>"   # CEO only: back to a stage from anywhere
node studio/metrics.mjs [job]    # time, runs, revisions, renders, tokens
```
In Claude Code or opencode: `/studio v2 <topic>`.

## Flow: 7 agent runs, 3 gates

| Stage | Agent runs | Code step |
|---|---|---|
| 2-script | scriptwriter, fact-checker | Gate 1 |
| 2b-voice | none | `voice`: import and align, or Speechify |
| 3-storyboard | storyboard-artist, motion-designer | `preview`, then art-director, Gate 2 |
| 5-animation | none | `render` (full quality) |
| 6-post | senior-editor after it | `post`: mix and checks, Gate 3 |
| 7-delivery | packaging-designer | `delivery`: dry run and delivery.md |

Publishing is still separate: only on the CEO's word, with the command in delivery.md.

## Styles
`studio/presets/registry.json` lists all nine. Only `flat-industrial-2d` has a V2 renderer, marked `pilot` until the CEO approves its pictures. The others run on V1. No "new look" in V2.

A preset is `preset.json` (version, templates, limits, cameras, transitions) and `scenes.js` (drawing and motion). Colours, camera maths, captions and fonts come from the saved style's own kit, so there is one copy.

Change a template or the look: raise `version` in preset.json, run
`UPDATE_REFERENCE=1 node --test studio/v2-storyboard.test.mjs`, render stills, and have them reviewed.

## What is remembered
- Approvals are stored as file hashes. A changed approved file stops the job (`CHANGED_AFTER_APPROVAL`) until `reopen`.
- `voice`, `preview` and `render` skip work whose inputs did not change. A render still on GitHub is collected, not sent again.
- preview.md and qa.md name the shots that changed, so a review can be limited to them.
- The whole video renders again when any shot changes: there is no per-shot rendering.

## Needs
Node, FFmpeg, RENDER_KEY (as V1). Own recordings: Python with `faster-whisper` and the `small.en` model in the Hugging Face cache (`STUDIO_PYTHON`, `STUDIO_ALIGN_MODEL`). Delivery: `CMS_PUBLISH_SCRIPT` if the publisher is not in its usual place.
