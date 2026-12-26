import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as pluginModule from "../.opencode/plugins/studio-guard.js";
import { done, newJob, next, steps } from "./lib.mjs";

test("OpenCode V2 admits only the next new agent and waits for its result", async (t) => {
  const root = mkdtempSync(path.join(process.env.TEMP || "/tmp", "studio-guard-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio", "jobs"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("pipeline.json", import.meta.url)), path.join(root, "studio", "pipeline.json"));
  newJob(root, "Guard test");

  const hooks = new Map();
  const child = Promise.withResolvers();
  const waitStarted = Promise.withResolvers();
  const sessionID = "ses_test_child";
  assert.equal(pluginModule.default?.id, "studio-guard");
  await pluginModule.default.setup({
    location: { directory: root },
    tool: { hook: (name, callback) => hooks.set(name, callback) },
    session: {
      wait: (input) => {
        assert.deepEqual(input, { sessionID });
        waitStarted.resolve();
        return child.promise;
      },
      get: async () => ({ outcome: "succeeded" }),
    },
  });

  const before = hooks.get("execute.before");
  const after = hooks.get("execute.after");
  const launch = { tool: "subagent", input: { agent: "studio-researcher" } };
  assert.throws(() => before({ ...launch, input: { agent: "studio-producer" } }), /Wrong agent/);
  assert.throws(() => before({ ...launch, input: { ...launch.input, sessionID } }), /new session/);
  assert.equal(next(root).status, "SPAWN");
  before(launch);
  assert.equal(next(root).status, "RUNNING");
  assert.throws(() => before(launch), /already running/);
  assert.throws(() => done(root), /Missing or empty output/);

  const completion = {
    ...launch,
    status: "completed",
    result: { metadata: { sessionID, status: "running" }, content: "Running" },
  };
  const finished = after(completion);
  await waitStarted.promise;
  assert.equal(completion.result.content, "Running");
  writeFileSync(path.join(root, next(root).write[0]), "Verified research");
  child.resolve();
  await finished;
  assert.match(completion.result.content, /finished/);
  assert.equal(done(root).step, `2/${steps(root).length}`);
});
