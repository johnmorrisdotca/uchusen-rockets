// <uchusen-short> on a page: it puts the right flight in its place, hands on the reader's choices, judges what was measured, and goes through a mission of two flights.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, describe, test, vi } from "vitest";
import type { LandState } from "../src/land/element.ts";
import type { LaunchState } from "../src/launch/element.ts";
import { WORDS as LAUNCH } from "../src/launch/words.ts";
import type { ShortState, UchusenShort } from "../src/short/element.ts";
import { type PageNode, page, Reflections, Renderer, until } from "./stage.ts";

const made = vi.hoisted(() => ({}) as { Renderer: unknown; Reflections: unknown });
vi.mock("three", async (original) => ({
  ...(await original<typeof import("three")>()),
  get WebGLRenderer() {
    return made.Renderer;
  },
  get PMREMGenerator() {
    return made.Reflections;
  },
}));
Object.assign(made, { Renderer, Reflections });
const { setReplayAssets } = await import("../src/short/index.ts");
const { UchusenLand: Land } = await import("../src/land/index.ts");
setReplayAssets("https://assets.test/");

type Player = PageNode & { frames: number; given: { id?: string; landing?: { id: string } } | null };
const nameOf = (player: Player): string => (player instanceof Land ? "land" : "launch");

async function open(attributes: Record<string, string> = {}) {
  const short = document.createElement("uchusen-short") as UchusenShort;
  const node = short as unknown as PageNode;
  const told: ShortState[] = [];
  short.addEventListener("uchusen-short", (event) => told.push((event as CustomEvent<ShortState>).detail));
  for (const [name, value] of Object.entries(attributes)) short.setAttribute(name, value);
  page.body.append(node);
  const player = (): Player => short.flown as unknown as Player;
  /** Brings the flight in place into sight, and waits for its first picture. */
  const ready = async (): Promise<void> => {
    const now = player();
    Object.assign(now.shadowRoot!.all("stage")[0]!, { clientWidth: 1000, clientHeight: 560 });
    page.sight(true);
    await until(() => {
      page.frame();
      return now.frames > 0;
    }, "the first picture");
  };
  await ready();
  /** Ends the flight in place as if this had been measured. */
  const ends = (detail: Partial<LandState> | Partial<LaunchState>): void => {
    player().dispatchEvent(new CustomEvent(`uchusen-${nameOf(player())}`, { detail: { phase: "over", ...detail } }));
  };
  return { short, told, player, ready, ends };
}
const touch = (given: object): Partial<LandState> => ({ loss: null, retried: false, touch: { on: "deck", speed: 1.5, down: 1.4, side: 0.5, distance: 2, tilt: 0.4, left: 4_000, burned: 20, ...given } });

beforeEach(() => {
  vi.stubGlobal("localStorage", undefined);
  Object.assign(page, { webgl: false, files: true, pictures: "come", focus: null });
  page.media.clear();
  page.tab("visible");
});
afterEach(() => {
  page.body.replaceChildren();
  vi.unstubAllGlobals();
  assert.equal(page.observers.size, 0, "it still watches the page after it has left");
});

describe("a short mission on the page", () => {
  test("a launch begins at its mission's own speed, until the reader chooses one for all", async () => {
    const { short, player } = await open({ mission: "to-spare" });
    const speeds = () => [short.speed, player().getAttribute("speed")];
    assert.deepEqual(speeds(), [4, "4"]);
    short.setAttribute("mission", "last-push");
    assert.deepEqual(speeds(), [2, "2"]);
    short.setAttribute("speed", "8");
    assert.deepEqual(speeds(), [8, "8"]);
    short.setAttribute("mission", "eight");
    assert.deepEqual(speeds(), [8, "8"]);
    short.removeAttribute("speed");
    assert.deepEqual(speeds(), [4, "4"]);
  });

  test("a landing: the reader's choices reach it, and its touchdown is judged and kept", async () => {
    const { short, told, player, ends } = await open({ mission: "first-ship", assist: "lean", lang: "ja" });
    assert.deepEqual([nameOf(player()), player().getAttribute("assist"), player().getAttribute("lang"), player().given?.landing?.id], ["land", "upright", "ja", "falcon-9-crs-8"]);
    assert.deepEqual(told.at(-1), { mission: "first-ship", assist: "lean", phase: "ready", flight: 1, flights: 1, level: null, best: 0, measures: [null], retried: false });
    short.play();
    assert.deepEqual([short.playing, told.at(-1)!.phase], [true, "flying"]);
    short.pause();
    assert.deepEqual([short.playing, told.at(-1)!.phase], [false, "paused"]);
    ends(touch({ speed: 2.5 }));
    assert.deepEqual([short.level, told.at(-1)!.best, told.at(-1)!.measures[0]!.speed], [2, 2, 2.5]);
    ends({ ...touch({}), loss: "tipped" });
    assert.deepEqual([short.level, told.at(-1)!.best, told.at(-1)!.measures], [0, 2, [null]]);
    ends({ ...touch({}), retried: true });
    assert.deepEqual([short.level, told.at(-1)!.best, told.at(-1)!.retried], [3, 2, true], "a try from a look back is not kept");
    short.restart();
    assert.deepEqual([short.playing, short.level], [true, null]);
  });

  test("a launch: the whole flight goes through it, with the engine that stops", async () => {
    const { short, told, player } = await open({ mission: "eight", speed: "8" });
    assert.deepEqual([nameOf(player()), player().getAttribute("assist"), player().getAttribute("speed")], ["launch", "both", "8"]);
    short.play();
    const said = new Set<string>();
    for (let i = 0; i < 9_000 && short.level === null; i++) {
      page.frame(100);
      said.add(player().shadowRoot!.all("advice")[0]!.textContent);
    }
    assert.ok(said.has(LAUNCH.en["say-engine"]));
    assert.deepEqual([short.level, told.at(-1)!.best, told.at(-1)!.phase], [2, 2, "over"]);
    for (let i = 0; i < 120; i++) page.frame();
    const score = player().shadowRoot!.all("score")[0]!.textContent;
    assert.ok(score.includes("of 100") && !score.includes(LAUNCH.en.real), "the real flight lost no engine");
  });

  test("the last push waits high up, with the first stage already gone", async () => {
    const { player } = await open({ mission: "last-push" });
    const read = player().shadowRoot!.all("read")[0]!.textContent;
    assert.ok(read.includes("T+2:44") && read.includes("73 km"), read);
    assert.equal(player().shadowRoot!.all("drop")[0]!.hidden, true);
  });

  test("two flights: the second follows the first, and the lower level counts", async () => {
    const { short, told, player, ready, ends } = await open({ mission: "two-at-once" });
    const first = player();
    ends(touch({ distance: 3 }));
    assert.deepEqual([told.at(-1)!.phase, told.at(-1)!.flight, short.level], ["next", 1, null]);
    short.play();
    assert.notEqual(player(), first);
    assert.deepEqual([told.at(-1)!.phase, told.at(-1)!.flight, player().given?.landing?.id], ["loading", 2, "falcon-heavy-side-right"]);
    await ready();
    assert.equal(short.playing || told.at(-1)!.phase === "ready", true);
    ends(touch({ distance: 11 }));
    assert.deepEqual([told.at(-1)!.phase, short.level, told.at(-1)!.best, told.at(-1)!.measures.map((one) => one!.distance)], ["over", 2, 2, [3, 11]]);
    short.play();
    assert.deepEqual([told.at(-1)!.flight, told.at(-1)!.measures], [1, [null, null]], "it begins with the first again");
    ends(touch({ distance: 60 }));
    assert.deepEqual([told.at(-1)!.phase, short.level], ["over", 0], "beside the pad the mission is over at once");
  });

  test("another mission or help takes its place, and what is not known is the first", async () => {
    const { short, told, player } = await open({ mission: "nothing", assist: "nothing" });
    assert.deepEqual([short.mission, short.assist, short.speed], ["jacklyn", "both", 2]);
    short.setAttribute("assist", "power");
    assert.deepEqual([player().getAttribute("assist"), told.at(-1)!.assist], ["power", "power"]);
    short.setAttribute("mission", "to-spare");
    assert.deepEqual([nameOf(player()), told.at(-1)!.mission, told.at(-1)!.phase], ["launch", "to-spare", "loading"]);
    short.setAttribute("lang", "ja");
    assert.equal(player().getAttribute("lang"), "ja");
    short.removeAttribute("lang");
    assert.equal(player().hasAttribute("lang"), false);
  });
});
