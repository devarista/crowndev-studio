import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Runs `doctor` in an empty studio, so the real .env is never read.
function doctor(t, env, dotenv) {
  const root = mkdtempSync(path.join(os.tmpdir(), "studio-doctor-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "studio"));
  for (const f of ["studio.mjs", "lib.mjs", "styles.mjs"]) copyFileSync(fileURLToPath(new URL(f, import.meta.url)), path.join(root, "studio", f));
  if (dotenv) writeFileSync(path.join(root, ".env"), dotenv);
  const clean = { ...process.env, ...env };
  for (const k of ["RENDER_KEY", "SPEECHIFY_API_KEY"]) if (!env[k]) delete clean[k];
  const r = spawnSync(process.execPath, [path.join(root, "studio", "studio.mjs"), "doctor"], { encoding: "utf8", env: clean });
  assert.equal(r.status, 0, r.stderr);
  return { out: r.stdout, report: JSON.parse(r.stdout) };
}

test("doctor reports a missing browser and missing keys", (t) => {
  const { report } = doctor(t, { CHROME: path.join(os.tmpdir(), "no-such-chrome") }, "RENDER_KEY=\n");
  assert.match(report.chrome, /^MISSING/);
  assert.match(report.RENDER_KEY, /^MISSING/);
  assert.match(report.SPEECHIFY_API_KEY, /^MISSING/);
});

test("doctor says a key is set, from .env or the environment, without printing it", (t) => {
  const { out, report } = doctor(t, { CHROME: process.execPath, SPEECHIFY_API_KEY: "secret-from-env" }, "RENDER_KEY=secret-from-file\n");
  assert.equal(report.chrome, process.execPath);
  assert.equal(report.RENDER_KEY, "set");
  assert.equal(report.SPEECHIFY_API_KEY, "set");
  assert.ok(!out.includes("secret-from"));
});
