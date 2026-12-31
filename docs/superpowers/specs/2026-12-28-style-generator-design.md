# Style Generator Command — Design

## Intent

Creating a new saved style currently has no command. `editorial-depth` was
started as a pipeline job, turned out not to fit the video pipeline (style-only
scope), and left a parked job record that had to be deleted by hand. The other
styles were built directly in `studio/styles/<name>/` on branches. This command
makes that standalone route the normal one.

## What it is

`/style-generator <description or reference file>` — a full generator, not a
scaffold. It builds a complete saved style: `STYLE.md`, `style-guide.md`,
`lessons.md`, topic-free `kit/`, rendered `preview/`, a test file, and a row in
`studio/styles/README.md`. The style is then usable via `Style: <name>`.

## Constraints found in the project

- The guard plugin (`studio/lib.mjs` `guard()`) refuses `studio-*` subagents
  when no job is open, so the command must run in the main agent, never through
  the orchestrator. It must not run `studio.mjs new/next/park/resume` or touch
  `state.json`, `pipeline.json`, or `.current`.
- A style is discovered by folder name (`savedStyles()` in `studio/styles.mjs`);
  no registry code change is needed.
- Existing pattern: OpenCode command in `.opencode/commands/` plus a Claude
  skill mirror in `.claude/skills/`, as `/studio` does.

## Default palette (CEO rule, 2026-12-28)

Default colours come from the 2D families — `isometric-dive` and
`flat-industrial-2d` — which agree exactly: cream `#F4F0EB`, rose `#D5B0B0`,
slate `#3B3B5E`, navy `#1A1D46` (plus their documented tints). Never derive the
palette from a 3D kit (`courier-world-3d`: navy/ice-cyan/amber) or from
Three.js lighting/shading: colour is fixed in the 2D layer first; any 3D only
adds depth/shape/motion with materials matched to those hexes. A CEO-supplied
palette overrides the default for that style.

## Non-goals

No pipeline changes, no CLI scaffold command, no changes to existing styles or
to any open job.
