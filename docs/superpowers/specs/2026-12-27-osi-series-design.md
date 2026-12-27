# OSI Model Series: Design

Status: approved by the CEO, 2026-12-27.

## Intent and why
A continuous 9-episode vertical video series that explains the seven OSI layers to people who are new to networking: a trailer, one episode per layer, and a closing.

## Goals
- Each episode explains one layer in plain words, with one daily-life comparison.
- The series plays as one story, and each episode still makes sense on its own for someone who finds it first.
- Every fact is checked against a primary source: ITU-T X.200 (the same text as ISO/IEC 7498-1) for the OSI model, and the relevant standard for any real protocol named.

## Non-goals
- No packet headers, byte-level examples or protocol internals.

## Anti-goals
- A lecture. The series must not sound like a professor (CEO's 9th-grade voice rule).
- Clutter. One idea per episode, one main visual object.
- Teaching the model as if it were how the internet is built.

## Accuracy rules for every episode
- OSI is a model for understanding. The internet runs on the TCP/IP protocols. The trailer or closing must say this plainly.
- Layers 5 and 6 are usually not separate pieces in real internet software; apps and libraries do that work. Their episodes must say so.
- The Application layer is not the app on the screen. It is the set of rules the app uses to talk over the network (for example, HTTP).
- A phone sends by radio (Wi-Fi or mobile data) before the data reaches any cable.
- Layer 4 does not always guarantee delivery: TCP does, UDP does not.

## Continuity (what makes it one series)
- **One running message:** the text "Pizza?" sent from one phone to another. Chosen by the CEO, 2026-12-27.
- **The trip:** the trailer shows the message going down the seven layers on the sender's phone and up again on the receiver's. Episodes 2 to 8 then follow the receiver's climb, from signals (Layer 1) to the app (Layer 7).
- **Layer tracker:** the same seven-step stack on screen in every episode, with the current layer lit.
- **Opening:** one short line that places the viewer ("Last time, the signals arrived"), never a long recap.
- **Ending:** one line that sets up the next episode.
- **Same look, same voice, same wordmark** in all nine.

## Constraints
- Length: about 60 seconds per episode (CEO, 2026-12-27).
- Format: 1080x1920, 30 fps, vertical.
- Language: English (en-US) only.
- Sound: voice and sound effects only, no music (CEO, 2026-12-27).
- 3D: the series uses `isometric-dive`, built with Three.js. This replaces the earlier 2D-only rule for this series (CEO, 2026-12-27: "Use isometric-dive").
- Assets: CC0 or CC-BY only.
- Brand: THE TECH PROFESSOR wordmark, colours and fonts from `studio/company.md`, unless the chosen style says otherwise.
- Pipeline: one video at a time, in `studio/pipeline.json` order. Each episode is its own job in `studio/jobs/`, and its request points to this doc.
- Style: `isometric-dive` for all nine (see "Visual style").
- Voice-over: asked after each script is approved (own file or Speechify API), per the studio rule. Keep the same voice in all nine. An AI voice needs the AI-voice line, and the licence question for Speechify's free tier is still open.

## Approaches
1. **One job per episode, each briefed on its own.** Most control, but repeats decisions nine times and the episodes can drift apart.
2. **One shared series brief, then nine jobs made in order (chosen).** Running message, continuity, tone, look and length are fixed once.
3. **All nine episodes in one pipeline run.** Breaks the one-video-at-a-time rule and is too large to review.

The CEO chose approach 2 on 2026-12-27 ("plan it like continues series"), starting with the trailer.

## Episode plan
| Episode | Topic | Job name (date prefix added when created) |
|---|---|---|
| 1 | Trailer: the whole trip of one "Pizza?" | `osi-01-trailer` |
| 2 | Layer 1, Physical: turning bits into signals (radio, electricity, light) | `osi-02-physical` |
| 3 | Layer 2, Data Link: getting data to the next device on the same link | `osi-03-data-link` |
| 4 | Layer 3, Network: finding a route across many networks | `osi-04-network` |
| 5 | Layer 4, Transport: getting data to the right app, and checking it arrived when needed | `osi-05-transport` |
| 6 | Layer 5, Session: starting, keeping and ending a conversation | `osi-06-session` |
| 7 | Layer 6, Presentation: putting data in a form both sides can read | `osi-07-presentation` |
| 8 | Layer 7, Application: the rules apps use to talk over a network | `osi-08-application` |
| 9 | Closing: the full trip recapped, and a question for the viewer | `osi-09-closing` |

## Risk
The trailer is made before the layer scripts exist. It should promise only the layer names and the message's trip, with no detail a later episode might have to change.

## What is left to the builder
- Exact wording, hooks and comparisons per episode (scriptwriter, with fact checks).
- Visual details per episode (storyboard, camera, captions), once the style is chosen.

## Visual style (chosen)
`isometric-dive` for all nine episodes (CEO, 2026-12-27: tried on the trailer, then "Use isometric-dive" for episodes 2 to 9). Record it on each job with `studio.mjs style saved isometric-dive`.

Additions, approved by the CEO, 2026-12-27:
- A layer tracker: the seven-step stack with the current layer lit.
- One "room" per layer: same look, a different machine each episode.
- A small rose "Pizza?" parcel that viewers follow through the layers.
