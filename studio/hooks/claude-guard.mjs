// Claude Code PreToolUse hook. Exit code 2 blocks the subagent.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { guard } from "../lib.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw).tool_input || {};
    guard(root, input.subagent_type, input.run_in_background === true);
  } catch (e) { console.error("Studio guard: " + e.message); process.exit(2); }
});
