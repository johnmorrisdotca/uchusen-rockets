// The Explore tab's pictures: each page's own view, 480 by 300, in demo/cards. `node scripts/page-cards.ts` after `pnpm site`; name pages to take only those. 3D is drawn in software.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";
import { chromium } from "@playwright/test";

const port = 8277;
const base = `http://127.0.0.1:${port}/uchusen-rockets/`;
/** The pages whose whole view is on the card, with room at the sides, because their subject is too tall to cut. */
const WHOLE = ["embed-page", "fleet-compare", "swarm", "beam"];
/** What is on each card: the page's address and the part of it to take. */
const VIEWS: Record<string, readonly [address: string, view: string]> = {
  journey: ["journey.html", ".jr-stage"],
  replay: ["replay.html", ".rp-stage"],
  launch: ["launch.html", ".ld-stage"],
  land: ["land.html", ".ld-stage"],
  mission: ["mission.html", ".ld-stage"],
  short: ["short.html", ".ld-stage"],
  compare: ["compare.html?picker=off", ".view-space"],
  poster: ["poster.html", "#poster-stage"],
  kids: ["kids.html", ".kids-stage"],
  "embed-page": ["embed-page.html?picker=off", ".view-space"],
  yard: ["yard.html", "#yard-stage"],
  "fleet-db": ["fleet-db.html?picker=off", ".view-space"],
  "fleet-compare": ["fleet-compare.html", "#cmp-view"],
  inspect: ["inspect.html", ".view-space"],
  swarm: ["swarm.html", "#swarm-stage"],
  beam: ["beam.html", "#beam-stage"],
  ...Object.fromEntries(readdirSync(new URL("../demo/showcase/", import.meta.url)).map((name) => (name === "hanabusa.json" ? "showcase" : `showcase-${name.slice(0, -5)}`)).map((file) => [file, [`${file}.html`, "#ship"] as const])),
};

const out = new URL("../demo/cards/", import.meta.url);
mkdirSync(out, { recursive: true });
const server = spawn(process.execPath, ["scripts/dev.ts"], { env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
const browser = await chromium.launch({ args: [...SOFTWARE_GL_ARGS] });
try {
  await new Promise((done) => setTimeout(done, 1500));
  const asked = process.argv.slice(2);
  const left = Object.entries(VIEWS).filter(([file]) => asked.length === 0 || asked.includes(file));
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let next = left.shift(); next; next = left.shift()) {
      const [file, [address, view]] = next;
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", colorScheme: "dark" });
      await page.goto(base + address);
      await page.waitForTimeout(9000);
      const taken = (await page.locator(view).first().screenshot()).toString("base64");
      const card = await page.evaluate(async ([png, whole]) => {
        const picture = new Image();
        picture.src = `data:image/png;base64,${png}`;
        await picture.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 300 });
        const scale = Math[whole ? "min" : "max"](480 / picture.width, 300 / picture.height);
        const pen = canvas.getContext("2d")!;
        pen.drawImage(picture, 0, 0, 1, 1, 0, 0, 480, 300);
        pen.drawImage(picture, (480 - picture.width * scale) / 2, (300 - picture.height * scale) / 2, picture.width * scale, picture.height * scale);
        return canvas.toDataURL("image/webp", 0.82).split(",")[1]!;
      }, [taken, WHOLE.includes(file)] as const);
      writeFileSync(new URL(`${file}.webp`, out), Buffer.from(card, "base64"));
      await page.close();
    }
  }));
} finally {
  await browser.close();
  server.kill();
}
