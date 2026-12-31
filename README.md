# crowndev-studio

An AI video studio for short vertical videos (9:16, 1080x1920, 30 fps). You are the CEO. You give a topic, and a team of role agents takes it from research to a finished MP4, thumbnail and publishing text. Every stage is reviewed, and you approve at six gates.

It runs inside [Claude Code](https://claude.com/claude-code) or opencode. The studio's own code is a small Node state machine that decides which agent may run next.

## Sample work

Finished videos made by the studio. The stills are frames taken from the finished files; the job folders themselves are local-only and not in git.

<table>
<tr>
<td><img src="docs/samples/linux-7-4-rust-binder.jpg" width="200" alt="Linux 7.4 and Rust Binder"></td>
<td><img src="docs/samples/postgres-vs-redis.jpg" width="200" alt="Postgres vs Redis"></td>
<td><img src="docs/samples/browser-ram-one-tab.jpg" width="200" alt="Can One Tab Really Eat 4GB of RAM?"></td>
<td><img src="docs/samples/document-vs-relational-database.jpg" width="200" alt="Document vs Relational Database"></td>
</tr>
<tr>
<td>Linux 7.4 and Rust Binder<br>58s</td>
<td>Postgres vs Redis<br>62s</td>
<td>Can One Tab Really Eat 4GB of RAM?<br>56s</td>
<td>Document vs Relational Database<br>72s</td>
</tr>
<tr>
<td><img src="docs/samples/osi-01-trailer.jpg" width="200" alt="OSI Episode 1 trailer"></td>
<td><img src="docs/samples/osi-02-physical.jpg" width="200" alt="OSI Episode 2: The Physical Layer"></td>
<td><img src="docs/samples/wi-fi-home-network.jpg" width="200" alt="Wi-Fi Home Network"></td>
<td><img src="docs/samples/ai-dev-tools-weekly-recap.jpg" width="200" alt="AI Dev Tools Weekly Recap"></td>
</tr>
<tr>
<td>OSI Episode 1 (trailer)<br>47s</td>
<td>OSI Episode 2: The Physical Layer<br>57s</td>
<td>Wi-Fi Home Network<br>71s</td>
<td>AI Dev Tools Weekly Recap, Dec 16–29<br>101s</td>
</tr>
</table>

Saved looks, as silent topic-free samples. Click a sheet to play the sample video where one is committed.

<table>
<tr>
<td><a href="studio/styles/paper-invert/preview/paper-invert-30s-silent.mp4"><img src="studio/styles/paper-invert/preview/sheet.png" width="220" alt="paper-invert sample"></a></td>
<td><a href="studio/styles/object-lab/preview/object-lab-15s-silent.mp4"><img src="studio/styles/object-lab/preview/style-frames.png" width="220" alt="object-lab sample"></a></td>
<td><a href="studio/styles/editorial-depth/preview/editorial-depth-15s-silent.mp4"><img src="studio/styles/editorial-depth/preview/sheet.png" width="220" alt="editorial-depth sample"></a></td>
</tr>
<tr>
<td>paper-invert, 30s silent</td>
<td>object-lab, 15s silent</td>
<td>editorial-depth, 15s silent</td>
</tr>
<tr>
<td><a href="studio/styles/neon-blueprint/preview/neon-blueprint-30s-silent.mp4"><img src="studio/styles/neon-blueprint/preview/sheet.png" width="220" alt="neon-blueprint sample"></a></td>
<td><a href="studio/styles/landscape-cutaway/preview/landscape-cutaway-15s-silent.mp4"><img src="studio/styles/landscape-cutaway/preview/sheet.png" width="220" alt="landscape-cutaway sample"></a></td>
<td><a href="studio/styles/cutout-desk/preview/cutout-desk-20s-silent.mp4"><img src="studio/styles/cutout-desk/preview/style-frames.png" width="220" alt="cutout-desk sample"></a></td>
</tr>
<tr>
<td>neon-blueprint, 30s silent</td>
<td>landscape-cutaway, 15s silent</td>
<td>cutout-desk, 20s silent</td>
</tr>
<tr>
<td><a href="studio/styles/isometric-dive/preview/sample.mp4"><img src="studio/styles/isometric-dive/preview/sheet.png" width="220" alt="isometric-dive sample"></a></td>
<td><img src="studio/styles/courier-world-3d/preview/sheet.png" width="220" alt="courier-world-3d sample"></td>
<td><img src="studio/styles/flat-industrial-2d/preview/sheet.png" width="220" alt="flat-industrial-2d sample"></td>
</tr>
<tr>
<td>isometric-dive, sample video</td>
<td>courier-world-3d, frame sheet</td>
<td>flat-industrial-2d, frame sheet</td>
</tr>
</table>

## What a job produces

Each job gets a folder in `studio/jobs/<date>-<title>/`:

| Folder | Contents |
|---|---|
| `0-research` | Verified research pack with sources |
| `1-brief` | Brief |
| `2-script` | Timed script |
| `2b-voice` | Voice direction (API voice only), `voice.wav`, word timings |
| `3-storyboard` | Storyboard, style guide, style frames |
| `3b-assets` | Asset list, 3D direction, camera plan |
| `4-animatic`, `5-animation` | Fast draft for timing and camera, then the final animation |
| `6-post` | SFX/music mix and `final.mp4` |
| `7-delivery` | Delivery note, titles and thumbnail text |
| `reviews/` | Every reviewer's verdict, one file per round |

## Setup

1. Install Node 22.19+, FFmpeg (with `ffprobe`) and Google Chrome. Chrome is needed by the studio renderer; set `CHROME` if it is not in the default Windows path.
2. Run `node studio/studio.mjs doctor` to check Node and FFmpeg.
3. Fill in `studio/company.md`: brand, colours, fonts, languages, licence rule. Agents must not invent these.
4. Voice-over by API (not needed if you always supply your own audio): copy `.env.example` to `.env` and add your Speechify API key. Never commit or paste it. `.env` is git-ignored.
5. Open the folder in Claude Code or opencode and accept the workspace trust prompt and the project hooks.

## Run

```
/studio Make a 60s video about how DNS works
```

Run `/studio` with no text to continue the current job. You can stop in one app and continue in the other, but do not run both at once.

To use a saved look, name it: `/studio ... style courier-world-3d`.

To create a new saved look without opening a job: `/style-generator <description or reference file>`.

## The pipeline

31 steps: 25 agent runs and 6 CEO gates. With your own voice recording it is 30, because the voice director is skipped. One agent runs at a time, in the order in `studio/pipeline.json`.

```
research        researcher > fact-checker
brief           producer > creative director                          > CEO
script          scriptwriter > fact-checker > creative director       > CEO
voice           CEO chooses: own audio or API
                voice director (API only) > sound designer > senior editor > CEO
storyboard      CEO chooses: saved style or new look
                storyboard artist > art director                      > CEO
assets/camera   asset designer > 3D artist > art director
draft animatic  motion designer > animation director                  > CEO
animation       motion designer > animation director
post            sound designer > video editor > senior editor         > CEO
delivery        packaging designer > producer > senior editor
```

A REVISE verdict or a CEO rejection sends the stage back to its owner, and every reviewer checks again. In a stage with two owners, a reviewer can name the one to start from (`FROM: <role>`), so the owner before it is not run again. A CEO rejection can also name an earlier stage to redo, for example animation from the final cut gate; that stage and everything after it then run again, gates included. After 3 rounds the job escalates to you.

## Commands

`node studio/studio.mjs <command>`

| Command | Does |
|---|---|
| `new "<title>"` | Open a job |
| `next` | Say what is allowed now |
| `status` | `next` plus recent history |
| `done` | Close the finished step |
| `approve` / `reject "<why>"` | CEO gate decisions |
| `reject --stage <stage id> "<why>"` | Reject and go back to an earlier stage, such as `5-animation` |
| `voice own "<audio file>"` / `voice api` | Your answer on where the voice-over comes from |
| `style saved <name>` / `style new "<description>"` | Your answer on the look of the video |
| `unblock "<guidance>"` | Continue after an escalation |
| `release` / `cancel` | Free a stuck step / cancel the job |
| `park` / `resume [job]` | Set the open job aside to start another / bring it back at the same step |
| `scan` | List global skills into `studio/skills-inventory.md` |
| `doctor` | Check Node and FFmpeg |

## Styles

Saved looks live in `studio/styles/`. A style holds the look only (palette, type, characters, lighting, motion, a topic-free renderer kit), never a topic. See `studio/styles/README.md`.

Before the storyboard starts, the studio asks which style the video should have: a saved one, or a new look you describe. If you already said it when you asked for the video, it is recorded then and not asked again. Your description wins over the brand colours in `company.md` for that video only.

A job opts in to a saved look with a `Style: <name>` line in its `request.md`. When a job that used a style is delivered, `studio/styles.mjs` records the CEO's comments and the reviewers' corrections in that style's `history.md`, and keeps the renderer as an example. The orchestrator then turns them into general rules in `lessons.md`, which the next job reads first.

Current style: `courier-world-3d`.

## Renderer and captions

Each job states one renderer in its `request.md`. `Renderer: studio` is the default and works with any look, saved or new. `Renderer: hyperframes` is the alternative, for when you ask for it. `next` shows the choice at every agent step and flags a conflict.

Captions are drawn once, by the motion designer in the animation stage. The video editor checks them but does not add any.

## Rendering on GitHub

Renders with the studio renderer run on GitHub's machines instead of your computer. The agents use `node studio/cloud.mjs`:

1. It locks the scene and voice files with your key, and pushes them to a temporary `render/<id>` branch. Your own branch and working folder are not touched.
2. `.github/workflows/studio-render.yml` renders them. The animatic renders as a fast draft (half size, every second frame), the animation in full quality. A video is split over 12 machines and joined again, then its size, frame rate and frame count are checked.
3. The locked result is downloaded into the job folder and the temporary branch is deleted. The reviewers and you check it here, as before.

One-time setup: run `node studio/cloud.mjs setup`. It saves a key in `.env` and tells you how to add the same key on GitHub as the secret `RENDER_KEY`. Then run `node studio/cloud.mjs test`. If you lose the key, run setup again; only renders in progress are lost.

The repository is public, so anyone can see that a render ran and how large it was, but not open it. Combining the finished picture with the sound still runs on your computer, and so do reviews. `render.yml` is separate: it renders HyperFrames projects committed to the repo.

The machines install FFmpeg from a copy that `ffmpeg-cache.yml` saves on GitHub twice a week. If there is no copy, they download it, which can add a few minutes. To save one right away, run "Save FFmpeg" on the Actions page.

## Voice

After you approve the script, the studio asks whether you will provide the voice-over audio or want it made with the Speechify API. No voice agent can start until you answer, and it asks again if you later reject the script or the voice. Your own recording (`.wav`, `.mp3`, `.m4a`, `.aac`, `.flac`, `.ogg`, `.opus`) is copied into the job, its speed and wording are left alone, and Speechify is blocked for that job. Its word timings come from an offline aligner on your computer.

With the API, `studio/tts.mjs` calls Speechify using `studio/voice.json` (voice, model, language, `text_normalization`). Speechify has no speed option, so the `speed` value (default 1.25) is applied afterwards with FFmpeg `atempo`, and the word timings are scaled to match. It never runs outside the voice stage, and it skips the call when the script and settings are unchanged so no quota is spent.

Check Speechify's terms before publishing: AI-voice disclosure is required, and commercial-use wording is not consistent across its pages.

## Thumbnails and publishing-ready delivery

Every job gets a purpose-built **1080×1920 thumbnail** at `7-delivery/thumbnail.png`, made by the packaging designer at 7-delivery (a required pipeline output). The standard (CEO, 2026-12-30): dense and big — big brand/subject icons from the icon MCPs (devicons, icons-d2) or the video's own subject art on large tiles, a huge two-line headline, the wordmark, a hook plate, a bottom band/CTA and a packed footer strip, in the video's own style palette; all key content inside the centre 3:4 crop and legible at 360 px. It is an HTML page in `7-delivery/thumbnail-src/` rendered with `node studio/cloud.mjs page`; source, icons/fonts and `NOTES.md` stay with the job. Worked examples: the AI dev tools weekly recap and the Postgres vs Redis covers under `studio/jobs/*/7-delivery/thumbnail-src/`.

**Upload-ready:** when the final cut gate is approved, 7-delivery also writes `7-delivery/packaging.md` in the exact cms-publish format (parsed by `D:\dev\content-management-service\scripts\read-packaging.mjs`, checked with `publish.mjs --packaging ... --dry-run`) and `7-delivery/delivery.md` with the exact publish command, idempotency key and the guards to re-run at publish time. When the CEO later says "upload", the orchestrator re-checks the guards and runs the publish command — no further prep.

**Subject icons (CEO, 2026-12-30):** any video about a programming language, AI model/tool/company or other tech product must put that subject's real icon/logo on screen, adapted to the video's own style (full colour on style tiles, or flat / recoloured / line in the palette). Marks come from the `devicons` and `icons-d2` MCPs; storyboard, assets, animation, thumbnail and the reviews check for it. The OSI Video series keeps its own style and is exempt.

## Assets and licences

`studio/assets/` holds music, sound effects and 3D props with a per-file ledger (`LICENSES.md`). Only CC0 and CC-BY assets are allowed, and CC-BY credits must be carried into the video description. Fonts are Inter and Caveat (OFL).

## Repo layout

```
.claude/        Claude Code agents, skills and settings (hooks)
.opencode/      opencode agents, command and plugin
studio/         pipeline, state machine, voice tool, styles, assets
studio/jobs/    your videos (git-ignored, local only)
CLAUDE.md, AGENTS.md   project instructions
```

## Limits

- The guard blocks wrong, repeated, parallel and background agents. It cannot judge work quality.
- It guards agent spawning only. A model with shell access could still try to get around it, so read the permission prompts.
- `done` needs every output file of the step to be real, non-empty and saved during that step. In a redo, a file that needs no change must still be saved again.
- Reviewers read frames and measure audio but cannot watch or listen. Final cuts need a human playback on a phone.
- Job folders are not in git. Back them up yourself.
