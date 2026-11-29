#!/usr/bin/env node
/**
 * PGLite loads pglite.data / wasm beside the bundled file. Nitro traces the
 * JS into `_libs` and leaves those files behind, so sign-in dies with ENOENT
 * on Vercel. Copy them next to every bundled `_libs` directory.
 */
import { cpSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "node_modules", "@electric-sql", "pglite", "dist");
const files = ["pglite.data", "pglite.wasm", "initdb.wasm"].map((name) => join(dist, name));

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    let st;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (!st.isDirectory() || name === "node_modules") continue;
    if (name === "_libs") out.push(p);
    walk(p, out);
  }
  return out;
}

const libs = [join(root, ".vercel", "output"), join(root, ".output")].flatMap((dir) =>
  walk(dir),
);
if (libs.length === 0) {
  console.log("[vercel-include-pglite] no _libs output — skip");
  process.exit(0);
}

for (const dir of libs) {
  for (const src of files) {
    cpSync(src, join(dir, src.split("/").pop()));
  }
  console.log("[vercel-include-pglite] copied →", dir);
}
