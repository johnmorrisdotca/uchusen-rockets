// The kids' sheets: every rocket offered has a drawing, every sheet draws on every paper in all three languages, the sizes are the sourced heights, the text fits its room, no mark or maker's name is on a sheet and a hostile value is escaped.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "vitest";
import { DEFAULT_MARGIN_MM, PAGE_NAMES, printableSize, TYPE_PRESETS } from "@johnmorrisdotca/kazoku-ui/print";
import { build, COMPARES } from "../src/build/index.ts";
import { check } from "../src/fit.ts";
import { variantOf } from "../src/rockets.ts";
import { BODY_MM, kidsOrientation, kidsRoom, kidsSvg, NAME_MM, OUTLINE_MM, textWidth, wrap } from "../src/sheets/svg.ts";
import { buildingsHigh, cleanKidsKind, cleanKidsRocket, KIDS_KINDS, KIDS_ROCKETS, kidsFacts, kidsFirstFlight, kidsHeight, kidsNumber, kidsRocketName, kidsTitle, LINEUP_ROCKETS, peopleHigh, SAY, type KidsRocket } from "../src/sheets/data.ts";

const LANGS = ["en", "ja", "fr"] as const;
const BRANDS = /spacex|nasa\b|logo|wordmark|boring company|tesla|musk/i;
const numbers = (svg: string, attribute: string): number[] => [...svg.matchAll(new RegExp(`${attribute}="(-?[\\d.]+)"`, "g"))].map((m) => Number(m[1]));
/** The text of a sheet with the place each line has on the page, adding the `translate` of the group it is in. */
const texts = (svg: string): { x: number; y: number; size: number; anchor: string; body: string }[] =>
  [...svg.matchAll(/<text x="(-?[\d.]+)" y="(-?[\d.]+)" font-size="([\d.]+)"([^>]*)>([^<]*)<\/text>/g)].map((m) => {
    const moved = [...svg.slice(0, m.index).matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)">/g)].at(-1);
    return { x: Number(m[1]) + Number(moved?.[1] ?? 0), y: Number(m[2]) + Number(moved?.[2] ?? 0), size: Number(m[3]), anchor: /text-anchor="(\w+)"/.exec(m[4]!)?.[1] ?? "start", body: m[5]! };
  });
const sheet = (kind: (typeof KIDS_KINDS)[number], rocket: string, page: (typeof PAGE_NAMES)[number], lang: (typeof LANGS)[number]): { svg: string; room: { widthMm: number; heightMm: number } } => {
  const room = kidsRoom(page, kidsOrientation(kind));
  return { svg: kidsSvg(kind, rocket, { ...room, lang }), room };
};
const rocketsOf = (kind: (typeof KIDS_KINDS)[number]): readonly KidsRocket[] => (kind === "lineup" ? [KIDS_ROCKETS[0]] : KIDS_ROCKETS);

test("every rocket offered builds, has a sourced height and a first flight, and its drawn height is that height", () => {
  assert.equal(new Set(KIDS_ROCKETS).size, KIDS_ROCKETS.length);
  for (const key of KIDS_ROCKETS) {
    const [rocket, variant] = key.split(":");
    const named = variantOf(rocket, variant);
    assert.ok(named, key);
    assert.equal(check({ rocket, variant: named.id }).ok, true, key);
    assert.ok(named.facts.height.source !== null && named.facts.height.estimate !== true, `${key}: its height is sourced, not worked out`);
    assert.equal(kidsHeight(key), named.facts.height.value);
    assert.ok(named.firstFlight.source !== null && kidsFirstFlight(key) !== null, `${key}: its first flight is sourced`);
    const built = build({ rocket, variant: named.id });
    const bounds = built.boundsOf(built.shows[0]);
    assert.ok(Math.abs(bounds.max[1] - bounds.min[1] - kidsHeight(key)) < 0.01, `${key}: the drawing is ${bounds.max[1] - bounds.min[1]} m tall, its height ${kidsHeight(key)} m`);
    assert.ok(built.svg().startsWith("<svg"), key);
    assert.ok(kidsRocketName(key, "en") !== "" && kidsRocketName(key, "ja") !== "" && kidsRocketName(key, "fr") !== "", key);
  }
  for (const key of LINEUP_ROCKETS) assert.ok(KIDS_ROCKETS.includes(key), `${key} is one of the rockets offered`);
  assert.deepEqual(KIDS_KINDS, ["colouring", "cutout", "lineup"]);
  assert.equal(kidsOrientation("colouring"), "landscape");
  assert.equal(kidsOrientation("cutout"), "portrait");
  assert.equal(kidsOrientation("lineup"), "portrait");
});

test("the room is the paper inside kazoku-ui's margins, less the header and footer", () => {
  assert.equal(OUTLINE_MM, TYPE_PRESETS.kid.lineMm);
  assert.ok(Math.abs(BODY_MM - (TYPE_PRESETS.kid.bodyPt * 25.4) / 72) < 1e-9);
  assert.ok(Math.abs(NAME_MM - (TYPE_PRESETS.kid.namePt * 25.4) / 72) < 1e-9);
  for (const page of PAGE_NAMES)
    for (const turn of ["portrait", "landscape"] as const) {
      const paper = printableSize(page, turn, DEFAULT_MARGIN_MM);
      const room = kidsRoom(page, turn);
      assert.ok(Math.abs(room.widthMm - paper.widthMm) < 1e-9 && room.heightMm < paper.heightMm - 70 && room.heightMm > 60, `${page} ${turn}`);
    }
  assert.deepEqual(kidsRoom("nonsense" as "a4"), kidsRoom("a4"));
});

test("every sheet draws on every paper in all three languages, for the room it has, with no bad number", () => {
  for (const page of PAGE_NAMES)
    for (const kind of KIDS_KINDS)
      for (const lang of LANGS)
        for (const key of rocketsOf(kind)) {
          const { svg, room } = sheet(kind, key, page, lang);
          const label = `${kind} ${key} ${page} ${lang}`;
          assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"), label);
          assert.ok(svg.includes(`viewBox="0 0 ${Math.round(room.widthMm * 100) / 100} ${Math.round(room.heightMm * 100) / 100}"`), `${label}: the viewBox is the room`);
          assert.ok(!/NaN|undefined|Infinity/.test(svg), `${label} has a bad number`);
          assert.ok(svg.includes(`data-kids-sheet="${kind}"`) && svg.includes(`<title>${kidsTitle(kind, key, lang).replace("&", "&amp;")}</title>`), label);
          assert.ok(svg.length < 150_000, `${label}: ${svg.length} bytes`);
        }
});

test("no sheet carries a logo, a maker's name, a picture, a script or an address", () => {
  for (const kind of KIDS_KINDS)
    for (const lang of LANGS)
      for (const key of rocketsOf(kind)) {
        const { svg } = sheet(kind, key, "a4", lang);
        assert.ok(!BRANDS.test(svg), `${kind} ${key} ${lang}: ${BRANDS.exec(svg)?.[0]}`);
        assert.ok(!/<image|<script|<foreignObject|href=|onload|javascript:/i.test(svg), `${kind} ${key} ${lang}`);
      }
  for (const lang of LANGS) for (const word of Object.values(SAY[lang]).flat()) assert.ok(!BRANDS.test(word), word);
  for (const word of Object.values(SAY.fr).flat()) assert.doesNotMatch(word, / [:;!?]/, `${word}: French takes a no-break space before a colon and none before the others`);
});

test("the lines are a child's: the outline 1.2 mm, none thinner than half of it, and no weld lines", () => {
  for (const kind of ["colouring", "cutout"] as const)
    for (const key of KIDS_ROCKETS) {
      const svg = sheet(kind, key, "a4", "en").svg;
      const widths = numbers(svg, "stroke-width");
      assert.ok(widths.length >= 5, `${kind} ${key} has lines`);
      assert.ok(Math.min(...widths) >= 0.5, `${kind} ${key}: thinnest line ${Math.min(...widths)} mm`);
      assert.ok(Math.max(...widths) <= OUTLINE_MM, `${kind} ${key}: thickest line ${Math.max(...widths)} mm`);
      assert.ok(widths.includes(OUTLINE_MM), `${kind} ${key} has its 1.2 mm outline`);
      assert.ok(!/opacity="\.6"/.test(svg), `${kind} ${key}: no weld lines`);
    }
});

test("a rocket to colour lies across the page as long as it can, at its sourced length", () => {
  for (const page of PAGE_NAMES)
    for (const key of KIDS_ROCKETS) {
      const { svg, room } = sheet("colouring", key, page, "en");
      const [unit] = numbers(svg, "data-unit");
      const [lengthMm] = numbers(svg, "data-height-mm");
      assert.ok(Math.abs(lengthMm! - kidsHeight(key) * unit!) / lengthMm! < 0.01, `${key} ${page}: ${lengthMm} mm is not ${kidsHeight(key)} m at ${unit} mm a metre`);
      assert.ok(lengthMm! <= room.widthMm + 0.01 && lengthMm! >= room.widthMm * 0.5, `${key} ${page}: ${lengthMm} mm long in a room ${room.widthMm} mm wide`);
    }
});

test("a rocket to cut out stands at its sourced height, with feet to fold, and says how big the paper one is", () => {
  for (const key of KIDS_ROCKETS)
    for (const page of PAGE_NAMES) {
      const { svg, room } = sheet("cutout", key, page, "en");
      const [unit] = numbers(svg, "data-unit");
      const [heightMm] = numbers(svg, "data-height-mm");
      assert.ok(Math.abs(heightMm! - kidsHeight(key) * unit!) / heightMm! < 0.01, key);
      assert.ok(heightMm! + 18 + 2 * OUTLINE_MM <= room.heightMm + 0.01, `${key} ${page}: ${heightMm} mm and its feet in a room ${room.heightMm} mm tall`);
      assert.ok(svg.includes('data-cut-foot=""') && svg.includes('data-cut-slit=""') && svg.includes('data-fold=""') && svg.includes("stroke-dasharray"), key);
      const said = texts(svg).map((one) => one.body).join(" ");
      assert.ok(said.includes(`The real one is ${kidsHeight(key)} m tall.`), said);
      assert.ok(Math.abs(Number(/This one is ([\d.]+) cm\./.exec(said)![1]) * 10 - heightMm!) <= 0.6, said);
    }
});

test("the line-up stands the person, the building and the rockets on one ground at one scale, by height, each numbered under it", () => {
  const heights = new Map<string, number>([["person", COMPARES.person.height], ["building", COMPARES.building.height], ...LINEUP_ROCKETS.map((key): [string, number] => [key, kidsHeight(key)])]);
  assert.equal(COMPARES.person.height, 1.8);
  assert.equal(COMPARES.building.height, 30);
  const order = [...heights.keys()].sort((a, b) => heights.get(a)! - heights.get(b)!);
  for (const page of PAGE_NAMES)
    for (const lang of LANGS) {
      const { svg, room } = sheet("lineup", KIDS_ROCKETS[0], page, lang);
      const label = `${page} ${lang}`;
      const groups = [...svg.matchAll(/<g data-(?:item|rocket)="([^"]+)" data-unit="([\d.]+)" data-height-mm="([\d.]+)"/g)].map((m) => ({ name: m[1]!, unit: Number(m[2]), mm: Number(m[3]) }));
      assert.deepEqual(groups.map((one) => one.name), order, `${label}: by height from the shortest`);
      for (const one of groups) {
        assert.ok(Math.abs(one.mm - heights.get(one.name)! * one.unit) / one.mm < 0.01, `${label} ${one.name}: ${one.mm} mm is not ${heights.get(one.name)} m at ${one.unit} mm a metre`);
        assert.equal(one.unit, groups[0]!.unit, `${label} ${one.name}: one scale`);
      }
      const badges = [...svg.matchAll(/<circle cx="(-?[\d.]+)" cy="[\d.]+" r="[\d.]+" fill="#000" data-badge="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      assert.deepEqual(badges.map((b) => b[1]), groups.map((_, i) => i + 1), label);
      for (let i = 1; i < badges.length; i += 1) assert.ok(badges[i]![0] - badges[i - 1]![0] >= 8.8, `${label}: numbers ${i} and ${i + 1} are ${(badges[i]![0] - badges[i - 1]![0]).toFixed(1)} mm apart`);
      assert.ok(badges[0]![0] >= 4.4 - 0.01 && badges.at(-1)![0] <= room.widthMm - 4.4 + 0.01, `${label}: the numbers are inside the page`);
      const named = texts(svg).filter((one) => /\d[ \u00a0]m$|\dm$/.test(one.body));
      assert.equal(named.length, heights.size, `${label}: every item is named in the legend with its height`);
      for (const [name, height] of heights) assert.ok(named.some((one) => one.body.includes(kidsNumber(height, lang))), `${label}: ${name}'s ${height} m is said`);
    }
});

test("the facts are worked out from the sourced height and first flight", () => {
  assert.deepEqual(kidsFacts("saturn-v:saturn-v", "en"), ["110.64 m tall: as tall as 61 people on top of each other.", "3.7 times as tall as a ten-storey building (30 m).", "This version first flew in 1967."]);
  assert.deepEqual(kidsFacts("electron:electron", "en"), ["18 m tall: as tall as 10 people on top of each other.", "A ten-storey building (30 m) is taller.", "This version first flew in 2017."]);
  assert.equal(kidsFacts("electron:electron", "ja")[0], "たかさは 18m。ひと 10にんぶんの たかさ。");
  assert.deepEqual(kidsFacts("saturn-v:saturn-v", "fr"), ["110,64\u00a0m de haut\u00a0: aussi haut que 61 personnes empilées.", "3,7 fois la hauteur d’un immeuble de dix étages (30\u00a0m).", "Cette version a fait son premier vol en 1967."]);
  assert.equal(kidsFacts("electron:electron", "fr")[1], "Un immeuble de dix étages (30\u00a0m) est plus haut.");
  assert.equal(kidsTitle("cutout", "saturn-v:saturn-v", "fr"), "À découper\u00a0: Saturn V");
  assert.equal(kidsRocketName("space-shuttle:stack", "fr"), "Navette spatiale");
  assert.equal(kidsNumber(1.5, "fr"), "1,5");
  assert.equal(kidsNumber(1.5, "en"), "1.5");
  assert.equal(peopleHigh(124.4), 69);
  assert.ok(Math.abs(buildingsHigh(60) - 2) < 1e-9);
  for (const key of KIDS_ROCKETS)
    for (const lang of LANGS) {
      const facts = kidsFacts(key, lang);
      assert.equal(facts.length, 3, `${key} ${lang}`);
      assert.equal(new Set(facts).size, 3);
      for (const fact of facts) assert.ok(fact.length > 12 && !/NaN|undefined|null/.test(fact), `${key} ${lang}: ${fact}`);
    }
});

test("the text fits: every line is inside the room, in type no smaller than the kid body size, and no two rows run into each other", () => {
  for (const page of PAGE_NAMES)
    for (const kind of KIDS_KINDS)
      for (const lang of LANGS)
        for (const key of rocketsOf(kind)) {
          const { svg, room } = sheet(kind, key, page, lang);
          const lines = texts(svg).filter((one) => one.body.length > 1);
          assert.ok(lines.length >= 3, `${kind} ${key}: text found`);
          for (const line of lines) {
            const width = textWidth(line.body, line.size);
            const left = line.anchor === "middle" ? line.x - width / 2 : line.x;
            assert.ok(left >= -0.01 && left + width <= room.widthMm + 0.01, `${kind} ${key} ${page} ${lang}: "${line.body}" is ${width.toFixed(1)} mm wide at ${left.toFixed(1)}, the room is ${room.widthMm}`);
            assert.ok(line.y <= room.heightMm + 0.01 && line.y - line.size >= -0.01, `${kind} ${key} ${page} ${lang}: "${line.body}" is outside the room (y ${line.y})`);
            assert.ok(line.size >= BODY_MM - 0.01, `"${line.body}" is ${line.size} mm, under the body size`);
          }
          const column = Math.min(...lines.map((one) => one.x));
          const rows = [...new Set(lines.filter((one) => Math.abs(one.x - column) < 0.01).map((one) => Math.round(one.y * 10) / 10))].sort((a, b) => a - b);
          for (let i = 1; i < rows.length; i += 1) assert.ok(rows[i]! - rows[i - 1]! >= BODY_MM, `${kind} ${key} ${page} ${lang}: two lines of text are ${(rows[i]! - rows[i - 1]!).toFixed(1)} mm apart`);
        }
});

test("a sentence wraps at spaces (English, French) or after a full stop (Japanese) and never runs past the width", () => {
  const text = "Fold the feet along the dashed line: one forward, one back.";
  const lines = wrap(text, 80, 6.35);
  assert.ok(lines.length >= 2 && lines.join(" ") === text);
  for (const line of lines) assert.ok(textWidth(line, 6.35) <= 80);
  for (const line of wrap("てんせんで あしを おります。ひとつは まえへ、ひとつは うしろへ。", 60, 6.35)) assert.ok(textWidth(line, 6.35) <= 60, line);
});

test("a value from outside is a known rocket and kind, and nothing hostile reaches the markup", () => {
  assert.equal(cleanKidsRocket("saturn-v:saturn-v"), "saturn-v:saturn-v");
  assert.equal(cleanKidsRocket('"><svg onload=alert(1)>'), KIDS_ROCKETS[0]);
  assert.equal(cleanKidsRocket(undefined), KIDS_ROCKETS[0]);
  assert.equal(cleanKidsKind("lineup"), "lineup");
  assert.equal(cleanKidsKind("<script>"), "colouring");
  const hostile = '"><script>alert(1)</script><svg onload=alert(1)>';
  for (const kind of [hostile, ...KIDS_KINDS])
    for (const lang of [hostile, "ja", "fr", "en"]) {
      const svg = kidsSvg(kind as "lineup", hostile, { widthMm: Number.NaN, heightMm: -5, lang: lang as "en" });
      assert.ok(svg.startsWith("<svg") && !/<script|onload|alert|NaN/.test(svg), `${kind} ${lang}`);
      assert.equal((svg.match(/<svg/g) ?? []).length, 1);
    }
  assert.equal(kidsRocketName(hostile as "h3:22s", "en"), kidsRocketName(KIDS_ROCKETS[0], "en"));
});

test("the sheets' code needs no DOM, no three.js and no kazoku-ui", () => {
  for (const file of readdirSync("src/sheets")) {
    const code = readFileSync(`src/sheets/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    assert.ok(!/\bdocument\b|\bwindow\b|from "three|kazoku-ui/.test(code), file);
  }
});
