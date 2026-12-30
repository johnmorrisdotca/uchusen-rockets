// Builds the static demo for GitHub Pages into ./site: the page, its styles, its scripts bundled with three.js, the shipped assets and the docs. Every address in it is relative, so it works at the Pages address
// (https://johnmorrisdotca.github.io/uchusen-rockets/) and anywhere else. `pnpm site` builds first.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { publishThumbnails, thumbnailHead } from "./family-thumbnail.mjs";
import { renderIndex, renderShowcase, showcasePages } from "./page.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = join(root, "site");
rmSync(site, { recursive: true, force: true });
mkdirSync(site, { recursive: true });
// The demo's page, with the family's card in its <head> (og:image, twitter:image, the icon), published beside it.
const ALT = "Uchusen Rockets: Saturn V, Starship, the Space Shuttle, Falcon Heavy and SLS, painted in 3D, side by side.";
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
writeFileSync(join(site, "index.html"), renderIndex().replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "compare.html"), renderIndex("compare.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "journey.html"), renderIndex("journey.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "replay.html"), renderIndex("replay.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "land.html"), renderIndex("land.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "launch.html"), renderIndex("launch.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "mission.html"), renderIndex("mission.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "short.html"), renderIndex("short.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "poster.html"), renderIndex("poster.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "kids.html"), renderIndex("kids.html").replace("__VERSION__", pkg.version).replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "beam.html"), renderIndex("beam.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "swarm.html"), renderIndex("swarm.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "inspect.html"), renderIndex("inspect.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
for (const [file, page] of showcasePages()) writeFileSync(join(site, file), renderShowcase(file, page));
writeFileSync(join(site, "fleet-db.html"), renderIndex("fleet-db.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "fleet-compare.html"), renderIndex("fleet-compare.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "yard.html"), renderIndex("yard.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
writeFileSync(join(site, "embed-page.html"), renderIndex("embed-page.html").replace("</head>", `  ${thumbnailHead(pkg, { alt: ALT })}\n  </head>`));
// The builder's policy requires local files for the family's scripts, Help stylesheet and Menu styles.
const styles: string[] = [];
const scripts: string[] = [];
const builder = renderIndex("builder.html")
  .replace("<kazoku-theme-switch address ", "<kazoku-theme-switch ")
  .replace(/ (data-say-label="[^"]+"|data-say-title="helpTip") style="([^"]+)"/g, (_, attribute, style) => {
    styles.push('[' + attribute + '] { ' + style + ' }');
    return " " + attribute;
  })
  .replace(/<script>([\s\S]*?)<\/script>/g, (_, script: string) => {
    scripts.push(script.replace(/var STYLE = "([^"]+)";[\s\S]*?document.head.appendChild\(style\);/, (_, style) => {
      styles.push(style);
      return "";
    }));
    return "";
  })
  .replace("</head>", '  <link rel="stylesheet" href="builder-family.css" />\n  </head>')
  .replace('<script type="module" src="kazoku-parts.js">', '<script src="builder-family.js"></script>\n    <script type="module" src="kazoku-parts.js">');
writeFileSync(join(site, "builder-family.css"), styles.join("\n"));
writeFileSync(join(site, "builder-family.js"), scripts.join("\n"));
writeFileSync(join(site, "builder.html"), builder);
publishThumbnails(root, site);
cpSync(join(root, "demo", "cards"), join(site, "cards"), { recursive: true });
cpSync(join(root, "demo", "family"), join(site, "family"), { recursive: true });
for (const file of ["showcase.css", "demo.css", "compare.css", "journey.css", "replay.css", "land.css", "launch.css", "mission.css", "short.css", "poster.css", "kids.css", "beam.css", "swarm.css", "inspect.css", "fleet-db.css", "fleet-compare.css", "yard.css", "full-screen.css", "react-check.html", "element-check.html", "embed.html"]) cpSync(join(root, "demo", file), join(site, file));
cpSync(join(root, "dist", "assets"), join(site, "assets"), { recursive: true });
// the realistic Earth's pictures, from the package: no wider than the demo asks for (`max-texture` in demo/earth.ts)
const earthPictures = join(root, "node_modules", "@johnmorrisdotca", "chikyu-earth", "dist", "textures");
mkdirSync(join(site, "textures"));
for (const file of readdirSync(earthPictures)) if (/-(1024|2048)\.webp$/.test(file)) cpSync(join(earthPictures, file), join(site, "textures", file));
// The planets' painted maps, from the package, so a journey still is the map and not a shaded ball when the picture host is out of reach.
const planetPictures = join(root, "node_modules", "@johnmorrisdotca", "wakusei-planets", "dist", "textures");
mkdirSync(join(site, "bodies"));
for (const file of readdirSync(planetPictures)) if (file.endsWith(".webp")) cpSync(join(planetPictures, file), join(site, "bodies", file));
const { metafile } = await build({
  metafile: true,
  entryPoints: { showcase: join(root, "demo", "showcase.ts"), demo: join(root, "demo", "demo.ts"), embed: join(root, "demo", "embed.ts"), journey: join(root, "demo", "journey.ts"), compare: join(root, "demo", "compare.ts"), replay: join(root, "demo", "replay-page.ts"), land: join(root, "demo", "land-page.ts"), launch: join(root, "demo", "launch-page.ts"), short: join(root, "demo", "short-page.ts"), mission: join(root, "demo", "mission-page.ts"), poster: join(root, "demo", "poster-page.ts"), kids: join(root, "demo", "kids.ts"), beam: join(root, "demo", "beam-page.ts"), swarm: join(root, "demo", "swarm-page.ts"), inspect: join(root, "demo", "inspect-page.ts"), "fleet-db": join(root, "demo", "fleet-db.ts"), "fleet-compare": join(root, "demo", "fleet-compare.ts"), builder: join(root, "demo", "builder.ts"), "embed-page": join(root, "demo", "embed-page.ts"), yard: join(root, "demo", "yard.ts"), "full-screen": join(root, "demo", "full-screen.ts"), "react-check": join(root, "demo", "react-check.ts"), "element-check": join(root, "demo", "element-check.ts") },
  outdir: join(site, "js"),
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2022",
  minify: true,
  legalComments: "none",
  sourcemap: false,
  chunkNames: "chunks/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"' },
  // chikyu-earth's optional layers (the star sky and the city names) import these two packages on demand. The demo never turns either layer on, so they are left out of the bundle rather than carried by every visitor.
  external: ["@johnmorrisdotca/hoshi-stars/*", "@johnmorrisdotca/kuni/*"],
  logLevel: "warning",
});
// Every `import()` in the built scripts goes through the page's own loader (demo/load-again.js), which asks again for a part that did not arrive.
// parts.json lists, for each page's script and each file asked for by `import()`, the files it is built on, for the loader to ask for by name.
const parts: Record<string, string[]> = {};
const onSite = (file: string) => relative(site, resolve(file)).replaceAll("\\", "/");
const starts = Object.entries(metafile.outputs).flatMap(([file, output]) => [...(output.entryPoint ? [file] : []), ...output.imports.filter((next) => next.kind === "dynamic-import" && !next.external).map((next) => next.path)]);
for (const start of new Set(starts)) {
  const under = new Set([start]);
  for (const one of under) for (const next of metafile.outputs[one]?.imports ?? []) if (next.kind === "import-statement" && !next.external) under.add(next.path);
  under.delete(start);
  if (under.size) parts[onSite(start)] = [...under].map(onSite);
}
writeFileSync(join(site, "js", "parts.json"), JSON.stringify(parts));
for (const file of Object.keys(metafile.outputs)) {
  if (!file.endsWith(".js")) continue;
  const code = readFileSync(file, "utf8");
  writeFileSync(file, code.replace(/\bimport\("(\.\.?\/[^"]+\.js)"\)/g, '(globalThis.uchusenGet?.(import.meta.url,"$1")??import("$1"))'));
}
// The family header's language picker and theme switch: one small module for the page.
writeFileSync(join(site, "kazoku-parts.src.js"), `import "@johnmorrisdotca/kazoku-ui/language-picker/define";\nimport "@johnmorrisdotca/kazoku-ui/theme-switch/define";\nimport "@johnmorrisdotca/kazoku-ui/page-frame/define";\n`);
await build({ entryPoints: [join(site, "kazoku-parts.src.js")], outfile: join(site, "kazoku-parts.js"), bundle: true, format: "esm", minify: true, logLevel: "warning", absWorkingDir: root });
rmSync(join(site, "kazoku-parts.src.js"));
writeFileSync(join(site, ".nojekyll"), "");
console.log("site/ is ready");
