# Style Generator Command Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `/style-generator` command that builds a complete new saved style directly in `studio/styles/<name>/`, with no pipeline job.

**Architecture:** One OpenCode command file plus its Claude skill mirror, both carrying the same standalone workflow; one README line. No code changes — styles are discovered by folder name.

**Tech Stack:** Markdown command/skill files (existing `/studio` pattern), Node tests in `studio/*.test.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-28-style-generator-design.md`

## Global Constraints

- Default palette verbatim: cream `#F4F0EB`, rose `#D5B0B0`, slate `#3B3B5E`, navy `#1A1D46`, from `isometric-dive` + `flat-industrial-2d`. Never from `courier-world-3d` or Three.js lighting.
- The command never creates a studio job and never edits `state.json`, `pipeline.json`, or `.current`.
- It runs in the main agent (the guard blocks `studio-*` subagents with no open job).

## Review Focus

- Command text drops the default-palette hexes or the no-job rule → generated styles drift. Covered by the grep checks in Task 1.
- Command routes through the orchestrator → guard blocks every build. Task 1 specifies main-agent execution and forbids `studio.mjs` job commands.
- README line lands in the wrong section. Task 2 places it beside the `/studio` usage lines and verifies with git diff.

---

### Task 1: Command and skill files

**Files:**
- Create: `.opencode/commands/style-generator.md`
- Create: `.claude/skills/style-generator/SKILL.md`

**Interfaces:**
- Consumes: `$ARGUMENTS` (description and/or reference file paths); existing style anatomy in `studio/styles/*/`.
- Produces: a runnable command whose workflow creates `studio/styles/<name>/` plus `studio/<name>.test.mjs` and a `studio/styles/README.md` row when invoked.

- [ ] **Step 1: Write `.opencode/commands/style-generator.md`** — frontmatter `description` + `$ARGUMENTS`; body sections: No job (main agent, no `studio.mjs` job commands, no state edits), Input and questions, Default palette (exact hexes + rule above), Reference analysis, Build (style anatomy, kit rules, preview, 1080×1920 safe bands), Tests (`studio/<name>.test.mjs` modeled on `editorial-depth.test.mjs`, must pass), Register (README table row), Verify and report.
- [ ] **Step 2: Mirror as `.claude/skills/style-generator/SKILL.md`** — skill frontmatter (`name: style-generator`, one-line `description`), same body.
- [ ] **Step 3: Verify content**

Run: `Select-String -Path .opencode\commands\style-generator.md,.claude\skills\style-generator\SKILL.md -Pattern '#F4F0EB','#D5B0B0','#3B3B5E','#1A1D46','never.*job|no.*job'`
Expected: palette hexes and the no-job rule present in both files.

### Task 2: README mention and regression check

**Files:**
- Modify: `README.md` (add one line after the `Style:` usage line, ~line 40)

**Interfaces:**
- Consumes: Task 1 files exist.
- Produces: discoverable command in the Run section.

- [ ] **Step 1: Add the line** — ``To create a new saved look without opening a job: `/style-generator <description or reference file>`.``
- [ ] **Step 2: Run existing style tests**

Run: `node --test studio/editorial-depth.test.mjs studio/style-choice.test.mjs`
Expected: all pass.
- [ ] **Step 3: Check the diff**

Run: `git --no-pager status --short`
Expected: only the two new command files, two docs, and `README.md`.
