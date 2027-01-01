# V2 upgrade: before and after (2027-01-01)

Branch `feature/pipeline-upgrade`. Experimental: not to be merged until the CEO says so.

## Verdict
V2's machinery works, its render path runs end to end, and for a "two systems" story its pictures are now close to V1. **No speed-up has been measured**, because no V2 job has run with agents. The CEO has not approved the V2 look, so the preset stays `pilot`.

## V1 baseline (from job histories, `node studio/metrics.mjs`)
Ten delivered jobs, 2026-12-25 to 2026-12-31.

| Measure | Median | Range |
|---|---|---|
| Agent runs | 45 | 32 to 67 |
| Agent time | 5.7 h | 2.9 to 10.1 h |
| Revisions | 8 | 3 to 14 |
| Output tokens | about 0.75M | 0.5M to 1.2M (6 jobs with transcripts) |

The slowest stages on average: storyboard (86 min), animatic (57), animation (57), assets and camera (32). Tokens count subagents in Claude Code only, not the orchestrator, and not opencode runs. Job names are matched to stages, so older jobs with renamed stages fall under "other".

## V2 so far

| Measure | V2 | Note |
|---|---|---|
| Scheduled agent runs | 7 | V1 nominal 25, actual median 45. Retries not yet known |
| CEO gates | 3 | V1: 6 |
| Own-voice alignment | 39 s | 61 s of audio, on this PC |
| Stills (16 frames) | about 2 min | GitHub |
| Full render, 61.5 s video | about 3 min | GitHub, 12 machines |
| Agent time and tokens | not measured | |

Alignment against the approved Postgres vs Redis timings: median difference 0.01 s, 90th percentile 0.075 s, worst 0.61 s, over 172 words.

## Picture comparison
The approved Postgres vs Redis video was rebuilt as a V2 storyboard on its real voice (`studio/jobs/_v2-pilot/pilot.mp4`, local only; preset 1.1.0).
- **Now in V2:** the cabinet with notebook and drawers, the whiteboard with its cells, the copy with its timer, old-data bars and wiping arm, records travelling on the track, the game handset, the photo, the power cut with the fallen plug and dark state, only-the-photo-comes-back, the order rail, leader labels, the two-machine summary and the closing whiteboard.
- **Still behind V1:** one-off gestures made for that video (folder sway, pressed plates, slip animations, card rolls), its finer camera choreography and its hand-placed hold timings. The summary drawers are unlabelled.
- **Limit:** the works floor fits stories about two systems (cabinet and whiteboard). Other subjects use the simpler templates or need a new drawn scene.

## Not done
- No end-to-end V2 run with agents (it needs your approvals and model quota).
- No CEO approval of the V2 look, so the preset is `pilot` and its reference frames are candidates.
- Only `flat-industrial-2d` has a V2 renderer; eight styles run on V1.
- No per-shot rendering: any change renders the whole video.
- Gate 1 has one reviewer (facts and story). No separate creative director.
- No Kokoro or Piper adapter. An AI voice file can still be given as your own recording.
- The Speechify path runs the existing `tts.mjs`; it was not called (no quota used).
- The delivery step was tested with a stand-in publisher, not the real dry run.
- One GitHub machine of 12 once failed to start Chrome; a retry passed. `render.mjs` was not changed.

## One rule to confirm
Your rule allows only CC0 and CC-BY assets, but also requires devicons logos, which are MIT. V2 allows MIT only for an asset marked `"use": "brand-icon"`.

## Next
1. Watch the pilot and say what the templates miss.
2. Run one short V2 video with your mid-tier model, without uploading, and compare with `metrics.mjs`.
