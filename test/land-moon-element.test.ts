// <uchusen-land landing="apollo-11"> on a page: it comes with its own ground and its own view, is flown to the score, is lost, and goes back to a landing on Earth.
import { strict as assert } from "node:assert";
import { afterEach, beforeEach, test, vi } from "vitest";
import type { LandState, UchusenLand } from "../src/land/element.ts";
import type { Fly } from "../src/land/fly.ts";
import type { Field } from "../src/land/places.ts";
import type { MoonView } from "../src/moon/view.ts";
import { type PageNode, page, Reflections, Renderer, renderers, until } from "./stage.ts";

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
const { setReplayAssets } = await import("../src/land/index.ts");
setReplayAssets("https://assets.test/");

type Inside = { fly: Fly; field: Field; view: MoonView | null; lands: readonly [number, number]; look: unknown; log: { flies: Fly[] } };
async function open(attributes: Record<string, string> = {}, [clientWidth, clientHeight] = [1000, 560]) {
  const land = document.createElement("uchusen-land") as UchusenLand;
  const node = land as unknown as PageNode;
  const told: LandState[] = [];
  land.addEventListener("uchusen-land", (event) => told.push((event as CustomEvent<LandState>).detail));
  for (const [name, value] of Object.entries({ landing: "apollo-11", ...attributes })) land.setAttribute(name, value);
  page.body.append(node);
  const part = (name: string) => node.shadowRoot!.all(name)[0]!;
  Object.assign(part("stage"), { clientWidth, clientHeight });
  page.sight(true);
  await ready(land);
  return { land, inside: land as unknown as Inside, told, part, text: () => node.shadowRoot!.all("score")[0]!.textContent };
}
const ready = (land: UchusenLand) =>
  until(() => {
    page.frame();
    return land.frames > 0;
  }, "the first picture");
const finish = (land: UchusenLand, seconds = 200): void => {
  for (let i = 0; i < seconds * 30 && land.score === null; i++) page.frame(1000 / 30);
  assert.notEqual(land.score, null, "it never came down");
};

beforeEach(() => {
  vi.stubGlobal("localStorage", undefined);
  Object.assign(page, { webgl: false, files: true, pictures: "come", focus: null });
  page.media.clear();
  page.tab("visible");
});
afterEach(() => {
  page.body.replaceChildren();
  vi.unstubAllGlobals();
  assert.equal(page.observers.size, 0);
  assert.equal(page.waiting.size, 0);
});

test("its own ground and its own view come, nothing of the Earth's, and all of it is let go of", async () => {
  page.webgl = true;
  page.fetched = [];
  const { land, inside, part, told } = await open();
  assert.equal(inside.view!.moon, true);
  assert.ok(page.fetched.some((url) => url === "https://assets.test/ground/tranquility.bin"));
  assert.ok(!page.fetched.some((url) => /cape-|starbase-|falcon/.test(url)), `${page.fetched}`);
  assert.equal(told.at(-1)!.phase, "ready");
  assert.equal(part("lands").hidden, true, "no mark for where it lands before it flies");
  land.play();
  for (let i = 0; i < 90; i++) page.frame();
  assert.equal(part("lands").hidden, false);
  const view = renderers.at(-1)!;
  assert.deepEqual(view.wrong, []);
  assert.ok(view.pictures.at(-1)!.drawn.length > 5);
  land.remove();
  assert.equal(view.gone, true);
  assert.deepEqual([...view.held.shapes, ...view.held.materials, ...[...view.held.textures].filter((one) => !one.isRenderTargetTexture)].map((one) => `${one.type} ${one.name}`), []);
});

test("left to the computer it lands short of Eagle's place, and the score has the real landing beside it", async () => {
  const { land, told, text } = await open();
  land.play();
  finish(land);
  for (let i = 0; i < 120; i++) page.frame(1000 / 30);
  assert.equal(told.at(-1)!.phase, "over");
  assert.ok(land.score! >= 60 && land.score! <= 75, `${land.score}`);
  assert.match(text(), /Landed/);
  assert.match(text(), /Distance from Eagle's place/);
  assert.match(text(), /4\.5°/);
  assert.match(text(), /The real crew took 138 s/);
});

test("a fall is lost, broken in two in the 3D picture, and the look back starts it again", async () => {
  page.webgl = true;
  const { land, inside, text, told } = await open({ assist: "none", lang: "ja" }, [390, 700]);
  land.play();
  inside.fly = { ...inside.fly, position: [1, 40, 1], velocity: [0, -12, 0], lean: [0, 0] };
  inside.log.flies[0] = inside.fly;
  finish(land, 20);
  await until(() => {
    page.frame(100);
    return inside.look !== undefined;
  }, "the look back");
  for (let i = 0; i < 60; i++) page.frame(100);
  assert.deepEqual(renderers.at(-1)!.wrong, []);
  assert.match(text(), /失敗：速すぎるまま地面にぶつかりました/);
  assert.match(text(), /振り返り/);
  land.restart();
  assert.equal(told.at(-1)!.score, null);
});

test("from the Moon to the Earth and back, each with its own view", async () => {
  page.webgl = true;
  const { land, inside } = await open();
  const before = renderers.at(-1)!;
  land.setAttribute("landing", "falcon-9");
  await until(() => {
    page.frame();
    return inside.view && !("moon" in inside.view);
  }, "the view of the Earth");
  assert.equal(before.gone, true);
  land.setAttribute("landing", "apollo-11");
  await until(() => {
    page.frame();
    return inside.view && "moon" in inside.view && inside.fly;
  }, "the view of the Moon");
  assert.ok(inside.field.ground);
});

test("without its ground there is no landing, and it says so", async () => {
  page.files = false;
  const land = document.createElement("uchusen-land") as UchusenLand;
  land.setAttribute("landing", "apollo-11");
  land.setAttribute("assets", "https://none.test/");
  page.body.append(land as unknown as PageNode);
  page.sight(true);
  const said = () => (land as unknown as PageNode).shadowRoot!.all("said")[0]!.textContent;
  await until(() => {
    page.frame();
    return /could not|not be loaded/i.test(said());
  }, "the word that it is missing");
});
