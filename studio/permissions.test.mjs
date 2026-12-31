// The rules in CLAUDE.md, as each tool's permission settings enforce them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const GATES = ["approve", "reject", "unblock", "cancel", "park", "resume", "voice", "style"];

test("every command that needs the CEO's yes asks first, in Claude Code and OpenCode", () => {
  const claude = JSON.parse(read(".claude/settings.json")).permissions;
  const opencode = read(".opencode/agents/orchestrator.md");
  const allowAll = opencode.indexOf('"node studio/studio.mjs *": allow');
  for (const gate of GATES) {
    assert.ok(claude.ask.includes(`Bash(node studio/studio.mjs ${gate}:*)`), `Claude Code: ${gate}`);
    // the last matching rule wins in OpenCode, so the ask has to come after the allow-all
    assert.ok(opencode.indexOf(`"node studio/studio.mjs ${gate}*": ask`) > allowAll, `OpenCode: ${gate}`);
  }
});

test("Claude Code cannot edit the files the pipeline is guarded by", () => {
  const { deny } = JSON.parse(read(".claude/settings.json")).permissions;
  for (const f of ["studio/jobs/*/state.json", "studio/pipeline.json", "studio/hooks/claude-guard.mjs"]) assert.ok(deny.includes(`Edit(${f})`), f);
});
