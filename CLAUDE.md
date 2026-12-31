# Crown Studio

Working directory: `D:\dev\CariDuit\The Crown Studio`. This is an AI video studio that makes 9:16 vertical videos (1080x1920, 30 fps). Read `README.md` for the full picture.

## Workflow
- Video work goes through the studio pipeline, run by the orchestrator (`/studio`).
- One subagent at a time, in the order in `studio/pipeline.json`.
- Run `node studio/studio.mjs next` before any stage. It says what is allowed. Use `status` to see history.
- After the script is approved, always ask the user whether they will provide the voice-over audio or want the Speechify API. Record the answer with `studio.mjs voice own "<file>"` or `voice api`.
- Before the storyboard, ask the user which style the video should have, a saved one or a new one, unless they already said so for this video. Record it with `studio.mjs style saved <name>` or `style new "<description>"`.
- Delivery is **upload-ready**: after the final cut gate is approved, 7-delivery produces `7-delivery/packaging.md` (exact cms-publish format, dry-run proved), `7-delivery/thumbnail.png` (Thumbnail Standard — dense, big icons, see `studio/company.md` and `.claude/skills/studio-packaging-designer/SKILL.md`) and `delivery.md` with the exact publish command, idempotency key and guards. Only upload when the user tells you to: re-run the guards, then run the publish command in `delivery.md`.
- **Subject icons (CEO, 2026-12-30):** non-OSI videos about a programming language, AI model/tool/company or other tech product must show that subject's real icon/logo on screen, adapted to the video's style (sources: `devicons` and `icons-d2` MCPs). Checked from storyboard → assets → animation → thumbnail → reviews. The OSI Video series keeps its own style and is exempt.
- CEO gates (`approve`, `reject`, `unblock`, `cancel`), `park`, `resume`, `voice` and `style` need the user's explicit confirmation. Never run them on your own initiative.
- Each job lives in `studio/jobs/<date>-<title>/`. Stage outputs go in the stage folders; reviewer verdicts go in `reviews/`.

## Do not touch directly
- `studio/jobs/*/state.json` and `studio/pipeline.json`. The state machine owns them. Use `studio.mjs`.
- `studio/hooks/claude-guard.mjs`. It is the safety guard for subagent spawns.
- `.env` and any API key. Use `.env.example` as the template. Never print or commit secrets.

## Commands
- Setup check: `node studio/studio.mjs doctor`
- Tests (guards and pipeline rules): `node --test studio/*.test.mjs scripts/*.test.mjs`
- Voice: `node studio/tts.mjs`
- Rendering on GitHub: `node studio/cloud.mjs` (`stills`, `video`, `page`, `collect`). Job files are uploaded locked, only this way.

## Conventions
- Brand facts (colours, fonts, languages, licence rule) come from `studio/company.md`. Do not invent them.
- Claims in scripts must be verified against primary sources (`studio-fact-checker`).
- One renderer per job (`Renderer:` in `request.md`, default `studio`). Captions are added once, in `5-animation`.
- Only use licence-clean assets (CC0 or CC-BY). Record the source and licence.
- Commit only when the user asks. Commit messages use the `Co-Authored-By` trailer.

## Project config
- Shared permissions and the spawn guard live in `.claude/settings.json`. Personal overrides go in `.claude/settings.local.json` (git-ignored).
- Role agents live in `.claude/agents/`. Their skills live in `.claude/skills/`.
