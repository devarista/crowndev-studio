// Locked packages for GitHub rendering: files -> gzip -> AES-256-GCM. Shared by cloud.mjs (PC) and cloud-runner.mjs (GitHub).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const MAGIC = Buffer.from("CROWN1");
export const MAX_BYTES = 95 * 1024 * 1024; // GitHub refuses files over 100 MB

export const newKey = () => crypto.randomBytes(32).toString("base64");
function keyBytes(key) {
  const k = Buffer.from(String(key || "").trim(), "base64");
  if (k.length !== 32) throw new Error("RENDER_KEY is missing or not valid.");
  return k;
}

// `purpose` ties a package to one render and one direction, so packages cannot be swapped.
export function lock(content, key, purpose) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", keyBytes(key), iv);
  c.setAAD(Buffer.from(purpose));
  const body = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(content))), c.final()]);
  return Buffer.concat([MAGIC, iv, c.getAuthTag(), body]);
}
export function unlock(data, key, purpose) {
  if (!data.subarray(0, 6).equals(MAGIC)) throw new Error("Not a locked render package.");
  const d = crypto.createDecipheriv("aes-256-gcm", keyBytes(key), data.subarray(6, 18));
  d.setAAD(Buffer.from(purpose));
  d.setAuthTag(data.subarray(18, 34));
  let body;
  try { body = Buffer.concat([d.update(data.subarray(34)), d.final()]); }
  catch { throw new Error("The package does not open with this RENDER_KEY."); }
  return JSON.parse(zlib.gunzipSync(body));
}

export const packFile = (file, name) => ({ name, data: fs.readFileSync(file).toString("base64") });
export function unpackFiles(files, dir) {
  for (const f of files) {
    const target = path.resolve(dir, f.name);
    if (!target.startsWith(path.resolve(dir) + path.sep)) throw new Error(`Unsafe file name in package: ${f.name}`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.from(f.data, "base64"));
  }
}

// Source files only: no secrets, hidden files, earlier renders or links.
export function collectFiles(dir, prefix) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || /\.(env|mp4|mov|webm|log|pem|key)$/i.test(e.name) || ["node_modules", "stills", "out"].includes(e.name)) continue;
    const p = path.join(dir, e.name), name = `${prefix}/${e.name}`;
    if (e.isDirectory()) out.push(...collectFiles(p, name));
    else if (e.isFile()) out.push(packFile(p, name));
  }
  return out;
}
