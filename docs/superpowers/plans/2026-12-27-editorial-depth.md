# Editorial Depth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Crown Studio's one-agent-at-a-time sequencing takes precedence.

**Goal:** Build the reusable `editorial-depth` style with general-news, coding-news, and explainer layouts.

**Architecture:** A screen-aligned HTML/SVG information layer sits above a shallow Three.js scene. Topic fixtures are separate from reusable palette, layout, and drawing code. Use the existing studio frame-renderer interface without modifying pipeline logic.

**Tech Stack:** JavaScript ES modules, Three.js, HTML/SVG, Node's test runner, existing Studio cloud renderer.

**Spec:** `docs/superpowers/specs/2026-12-27-editorial-depth-design.md`

## Global constraints

- Canvas: 1080x1920, 30 fps.
- Palette: cream #F4F0EB, rose #D5B0B0, slate #3B3B5E, navy #1A1D46.
- Required text: x 60-960, y 220-1500; caption area y 1326-1500 remains clear of other content.
- At least 28 px for necessary text after projection/scaling.
- No production/job files, renders, or implementation before applicable approvals.
- No new narration, voice generation, music, full sample video, publication, paid asset purchase, or pipeline changes are included.
- Do not modify unrelated work or another job; park/resume only on explicit user request.

## Review focus

- Long headlines and unbroken identifiers must reflow or split without escaping the safe band.
- Missing images and sources must not become broken assets or fabricated evidence.
- Long code lines, indentation, and HTML-like text must remain legible and render as literal code.
- Dark themes and rose selections must retain readable text and non-color status cues.
- Out-of-order frame seeking must produce the same geometry and text as sequential playback.

---

### Task 1: Obtain an execution route without disturbing the OSI trailer

**Files:** None until the user authorizes the route.

**Interfaces:**
- Consumes: Current studio status and the approved style direction.
- Produces: Explicit permission for a separate job or an explicit style-only workflow exception.

- [ ] Ask whether the user wants the OSI trailer parked for separate style development.
- [ ] If authorized, use the documented studio commands; never edit state or pipeline files.
- [ ] Follow `next` and dispatch only its named agent, one at a time.
- [ ] If a style-only exception is chosen instead, preserve its exact scope and use native execution for the tasks below.
- [ ] Present any expanded design or moving-sample treatment for approval before producing it. The current approval covers the style direction, not a script.

### Task 2: Package the style contract and registration

**Files:**
- Create: `studio/styles/editorial-depth/STYLE.md`
- Create: `studio/styles/editorial-depth/style-guide.md`
- Create: `studio/styles/editorial-depth/lessons.md`
- Create: `studio/editorial-depth.test.mjs`
- Modify: `studio/styles/README.md`

**Interfaces:**
- Consumes: Approved spec.
- Produces: The saved name `editorial-depth`, its usage instructions, and a documented light/dark palette.

- [ ] Add tests using `savedStyles(root)` and `styleOf(root, jobDir)` with an isolated temporary fixture. Assert discovery and exact style-folder resolution; never use the live job.
- [ ] Run `node --test studio/editorial-depth.test.mjs` and confirm the new-style assertions fail before the files exist.
- [ ] Write the style entry point, guide, and lessons from the spec, clearly separating user decisions from builder defaults.
- [ ] Register the look in the saved-style README; do not alter existing rows.
- [ ] Re-run the test and `node --test studio/style-choice.test.mjs`; both must pass.

### Task 3: Build deterministic layout and theme primitives

**Files:**
- Create: `studio/styles/editorial-depth/kit/look/theme.mjs`
- Create: `studio/styles/editorial-depth/kit/look/layout.mjs`
- Create: `studio/styles/editorial-depth/kit/topic/demo.mjs`
- Extend: `studio/editorial-depth.test.mjs`

**Interfaces:**
- `themeFor(mode: "light" | "dark") -> {background, text, panel, accent}`.
- `layoutContent({kind, headline, codeLines?, image?, source?}) -> {kind, blocks, overflow}`.
- `stateAt(frame: number, fixture: object) -> object`; all animation state depends on frame and fixture alone.
- Layout kinds are exactly `news`, `coding`, and `explainer`. Blocks contain `{id, x, y, width, height, fontSize?}` in canvas coordinates.

- [ ] Write failing tests for the four exact palette colors, all three layout kinds, 28 px text floor, safe-band bounds, and reserved caption area.
- [ ] Add tests for a 160-character headline, unbroken identifier, code containing `<script>`, and missing optional image/source. Overflow must be explicit; content must not silently disappear.
- [ ] Implement the pure modules. Mark demo content visibly as illustrative, with no invented reporting, quotes, or numerical claims.
- [ ] Test `stateAt(60, fixture)` before and after seeking other frames; assert identical output and no fixture mutation.
- [ ] Run `node --test studio/editorial-depth.test.mjs`; all assertions must pass.

### Task 4: Add the Three.js scene and readable overlay

**Files:**
- Create: `studio/styles/editorial-depth/kit/index.html`
- Create: `studio/styles/editorial-depth/kit/main.js`
- Create: `studio/styles/editorial-depth/kit/look/scene.js`
- Create: `studio/styles/editorial-depth/kit/look/overlay.js`
- Create: `studio/styles/editorial-depth/kit/look/captions.js`
- Copy unchanged, after license check: existing bundled Three.js, fonts, and `render.mjs` from the studio kits.

**Interfaces:**
- `window.ready = true` after boot registration.
- `window.init() -> Promise<{gpu: string, frames: number}>`.
- `window.seek(frame: number) -> number`, returning 0 on success.
- `window.memory() -> object`.
- Scene and overlay consume `layoutContent` and `stateAt`; labels/code are DOM text nodes or safely escaped SVG.

- [ ] Implement shallow orthographic scenes: editorial panels, coding window depth, and a simple staged mechanism. Do not copy sample town/room content.
- [ ] Keep code, headlines, sources, and captions screen-aligned; no arbitrary HTML insertion from fixture strings.
- [ ] Load only bundled assets; provide deliberate missing-image treatment and omit unavailable source claims.
- [ ] Handle absent voice timings by drawing no captions. If timings exist, use their real word starts; do not fabricate them.
- [ ] Verify text bounds, both themes, all layouts, and frame-order stability in browser screenshots after permission for the preview route.

### Task 5: Preview, inspect, and hand off

**Files:**
- Create: `studio/styles/editorial-depth/preview/index.html`
- Create after rendering permission: `studio/styles/editorial-depth/preview/sheet.png`
- Update: `studio/styles/editorial-depth/STYLE.md` with verified usage instructions.

**Interfaces:**
- Preview shows all three layouts with demo labels; no audio or automatic production rendering.
- Production use selects `Style: editorial-depth` in a separately authorized job.

- [ ] Show a static preview of news, coding, and explainer layouts. Render through the approved studio route; local production rendering requires explicit permission.
- [ ] Inspect at phone size, including long content, light/dark views, literal code, missing image, and caption-safe spacing.
- [ ] Run `node --test studio/editorial-depth.test.mjs studio/style-choice.test.mjs studio/renderer.test.mjs studio/pipeline.test.mjs`.
- [ ] Compare `git diff --name-only` with the authorized file list. Do not stage or commit unrelated changes.
- [ ] Attach the guide and actual preview to work state. Report exactly what was tested and any remaining issues; do not claim a finished video.

## Plan self-review

The tasks cover the approved palette, three layouts, real Three.js depth, readable overlays, deterministic rendering, reusable packaging, and the five review conditions. No shared-kit refactor, dependency installation, other-job mutation, or automatic video render is needed. Task 1 remains blocked on the user's choice of execution route.
