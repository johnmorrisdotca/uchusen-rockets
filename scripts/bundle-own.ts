// Writes what two files take from John Morris's other packages into dist, so the published package imports nothing a reader has not installed. Part of `pnpm build`, after tsc.
import { statSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const dist = join(fileURLToPath(new URL("..", import.meta.url)), "dist");
for (const { path, from, limit } of [
  { path: "element/planets.js", from: "wakusei-planets", limit: 120 * 1024 },
  { path: "model/ships.js", from: "fune-ships", limit: 160 * 1024 },
]) {
  const file = join(dist, path);
  await build({ entryPoints: [file], outfile: file, allowOverwrite: true, bundle: true, format: "esm", minify: true, target: "es2022", banner: { js: `/* From @johnmorrisdotca/${from} (MIT). Sources: NOTICE.md. */` } });
  const { size } = statSync(file);
  if (size > limit) {
    console.error(`dist/${path} is ${size} bytes, over ${limit}`);
    process.exit(1);
  }
  console.log(`${path}: ${(size / 1024).toFixed(0)} KB, with nothing left to install`);
}
