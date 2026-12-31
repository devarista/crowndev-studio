// `render.mjs --page` reports text problems in style frames. Needs Chrome, so it is skipped without it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const render = fileURLToPath(new URL("styles/courier-world-3d/kit/render.mjs", import.meta.url));
const chrome = process.env.CHROME || (process.platform === "linux" ? "google-chrome" : "C:/Program Files/Google/Chrome/Application/chrome.exe");
const found = existsSync(chrome) || spawnSync(chrome, ["--version"]).status === 0;
const skip = found ? false : "Chrome is not installed";

function check(t, body) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "studio-layout-"));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
  const page = path.join(dir, "frames.html");
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>body{margin:0;width:1080px;height:2400px;position:relative;font:48px sans-serif;overflow:hidden}div{position:absolute;white-space:nowrap}</style>${body}`);
  const r = spawnSync(process.execPath, [render, "--page", page, "--out", path.join(dir, "frames.png")], { encoding: "utf8", timeout: 90000 });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split("\n").filter((l) => l.startsWith("LAYOUT"));
}

test("text drawn over other text is reported, also below the first screen and in SVG", { skip }, (t) => {
  const lines = check(t, `<div style="left:100px;top:100px">Alpha headline</div><div style="left:140px;top:110px">Bravo</div>
    <svg width="1080" height="200" style="position:absolute;top:2100px"><text x="100" y="100" font-size="48">Charlie plate</text><text x="130" y="105" font-size="48">Delta</text></svg>`);
  assert.ok(lines.some((l) => /overlap/.test(l) && l.includes("Alpha headline") && l.includes("Bravo")), lines.join("\n"));
  assert.ok(lines.some((l) => /overlap/.test(l) && l.includes("Charlie plate") && l.includes("Delta")), lines.join("\n"));
});

test("text cut off by its box, or off the page, is reported", { skip }, (t) => {
  const lines = check(t, `<div style="left:100px;top:100px;width:60px;overflow:hidden">Echo is far too long for this box</div>
    <div style="left:1000px;top:400px">Foxtrot runs off</div>`);
  assert.ok(lines.some((l) => /cut off/.test(l) && l.includes("Echo")), lines.join("\n"));
  assert.ok(lines.some((l) => /off the page/.test(l) && l.includes("Foxtrot")), lines.join("\n"));
});

test("tidy text, tight headlines, shadow copies and hidden text are not reported", { skip }, (t) => {
  const lines = check(t, `<div style="left:100px;top:100px;line-height:0.9;white-space:pre">Golf line one\nGolf line two</div>
    <div style="left:100px;top:400px">Hotel</div><div style="left:103px;top:403px">Hotel</div>
    <div style="left:100px;top:600px">India</div><div style="left:100px;top:600px;opacity:0">Juliett</div>
    <div style="left:100px;top:600px;display:none">Kilo</div><div style="left:100px;top:600px;visibility:hidden">Lima</div>`);
  assert.equal(lines.length, 1, lines.join("\n"));
  assert.match(lines[0], /no problems found/);
});

test("a page with no text elements says it was not checked", { skip }, (t) => {
  const lines = check(t, `<canvas width="1080" height="400"></canvas>`);
  assert.match(lines.join("\n"), /not checked/);
});
