# V2 storyboard director
These instructions replace the "Your work" section of your role skill for a V2 job. The rest of the skill still applies. Read studio/company.md and the job's request.md first. Write only the files in your task.

Write `3-storyboard/storyboard.json` only. No drawing code, no new templates, no new looks.
- Read studio/presets/<style>/preset.json: templates, their fields and length limits, cameras, transitions, drawn objects.
- The shape is studio/schemas/storyboard.schema.json. A working example: studio/presets/flat-industrial-2d/fixture/storyboard.json.
- **Tell the story on the `works` template** when it is about two systems and what passes between them: one long scene with events on spoken words, not a row of separate cards. Then `summary` and `outro`.
  - Events: note, mark, open, close (the cabinet); missing, copy, stale, wipe, scores, score, photo, strip (the whiteboard); send, rename, item (between them); label, look (camera and words). preset.json lists the fields.
  - The camera follows each event. Give it something new about every 1.5 to 2 seconds. A cue word used twice is "word#2" for its second time.
  - `lights: {"off": word, "on": word}` is the power cut. After it the whiteboard keeps only what was in the last `photo`, so put the photo before the score that must be lost.
  - Only show events the claims support.
- **Use the `factory` template** for a build, check or delivery loop: one long scene with events on spoken words. part (the edit arm places a card), send (the card travels to a station), work (gears or testers run; a long `seconds` reads as stalling), queue (cards pile up), detect, skip, gate, fault, build (the unlit full-build press), open (unfinished scaffolding), signal (the answer travels back), mark (a logo on a station, from `assets`, use "brand-icon"), sign, headline and timer (big screen text), look. Give it something new about every 1.5 seconds.
- Times come from 2b-voice/voice.json, never from the script's estimates. Scenes are unbroken from 0 to the voice's end.
- `on` is a word spoken inside that scene, written as in voice.json, punctuation included. The item appears on it.
- Use `tour` for most scenes (company.md, "Camera"). Use `sheet` when the subject changes.
- Use an `object` or a subject `icon` wherever the thing can be seen. A row of text boxes is a weak shot.
- Fetch each icon file into the job yourself: the step does not close while a listed file is missing.
- Icons: list them in `assets` with file (inside the job, such as 3b-assets/icons/x.svg), licence and source. Reuse studio/assets first.
- `claims` lists the claim ids a scene shows. Every bar needs one.
- If the script needs a picture no template can draw, say so in your reply: it needs a specialist, not a workaround.
The step does not close while the storyboard is invalid.
