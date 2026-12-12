// From the website checkout, after npm ci in the game checkout:
// node _scripts/build-ash.mjs ../ash-and-aether
// Review and commit ash-and-aether/ on main to publish.
import { copyFile, mkdir, mkdtemp, readdir, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

if (!process.argv[2]) throw Error("Supply the game checkout path");
const root = resolve(process.argv[2]);
const dest = new URL("../ash-and-aether/", import.meta.url);
const { build } = await import(pathToFileURL(resolve(root, "node_modules/vite/dist/node/index.js")));
const outDir = await mkdtemp(resolve(tmpdir(), "ash-pages-"));
await build({ root, base: "/ash-and-aether/", publicDir: false, build: { outDir, sourcemap: false } });
const files = await readdir(resolve(outDir, "assets"));
if (!files.length || files.some(name => !/^[\w.-]+\.(js|css)$/.test(name))) throw Error("Review unexpected assets");
const assets = new URL("assets/", dest);
await mkdir(assets, { recursive: true });
for (const name of files) await copyFile(resolve(outDir, "assets", name), new URL(name, assets));
for (const file of ["@babylonjs/core/license.md", "@babylonjs/core/NOTICE.md", "dexie/LICENSE", "dexie/NOTICE"]) {
  await copyFile(resolve(root, "node_modules", file), new URL(file.replaceAll("/", "-") + ".txt", dest));
}
await copyFile(resolve(outDir, "index.html"), new URL("index.html", dest));
for (const old of await readdir(assets)) {
  if (!files.includes(old) && /-[\w-]{8}\.(js|css)$/.test(old)) await unlink(new URL(old, assets));
}
