# Crown Studio AI team (project scope)

## Setup
1. Unzip into an empty project folder. If you already have `.claude/settings.json`, `CLAUDE.md` or `AGENTS.md`, merge them instead of overwriting.
2. Install Node 22.19+ and FFmpeg, then run `node studio/studio.mjs doctor`.
3. Recommended: `npx skills add heygen-com/hyperframes` (choose project scope, not global).
4. Fill in `studio/company.md`.
5. Voice: copy `.env.example` to `.env` and paste your Speechify API key (never share it in chat). `studio/voice.json` defaults: voice `chase`, model `simba-3.2`, language `en-US`, options `text_normalization: true`, `speed: 1.15` — forwarded by `studio/tts.mjs`.

## Run
- Claude Code: open the folder, type `/studio Make a 60s video about ...`
- opencode: open the folder, type `/studio Make a 60s video about ...`
- Restart either app after unzipping so it loads the agents and hooks. Accept the workspace trust dialog and the project hooks when asked.
- You can stop in one app and continue in the other (`/studio` with no text). Do not run both at once.

## Order (36 steps: 30 agent runs and 6 CEO approvals)
researcher > fact-checker | producer > creative director > CEO | scriptwriter > fact-checker > creative director > CEO |
voice-director > sound designer (voice) > senior editor > CEO | storyboard artist > art director > CEO |
asset designer > 3D artist > art director | cameraman > animation director |
motion designer (animatic) > animation director > CEO | motion designer > animation director > creative director > caption artist |
sound designer > video editor > senior editor > QA reviewer > CEO | producer > packaging designer > senior editor

A REVISE verdict or CEO rejection sends the stage back to its first owner, and every reviewer checks again.
After 3 rounds it escalates to you.

## Limits
- The guard blocks wrong, repeated, parallel and background agents. It cannot judge work quality.
- It guards agent spawning. A model with shell access could still try to get around it, so read the permission prompts.
- `done` needs real, non-empty, updated output files.
- Commands: next, status, approve, reject, unblock, release, cancel, scan, doctor.
