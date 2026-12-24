// Writes what src/element/planets.ts takes from wakusei-planets into dist/element/planets.js, so the published package imports nothing a reader has not installed. Part of `pnpm build`, after tsc.
import { statSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const file = join(fileURLToPath(new URL("..", import.meta.url)), "dist", "element", "planets.js");
const LIMIT = 120 * 1024;
await build({ entryPoints: [file], outfile: file, allowOverwrite: true, bundle: true, format: "esm", minify: true, target: "es2022", banner: { js: "/* From @johnmorrisdotca/wakusei-planets (MIT). Sources: NOTICE.md. */" } });
const { size } = statSync(file);
if (size > LIMIT) {
  console.error(`dist/element/planets.js is ${size} bytes, over ${LIMIT}`);
  process.exit(1);
}
console.log(`planets.js: ${(size / 1024).toFixed(0)} KB, with nothing left to install`);
