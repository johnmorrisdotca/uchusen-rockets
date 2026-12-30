// The 3D view of a flight, with a renderer that goes over the scene without drawing it: where the craft, the pads, the flames and the light are at known moments of real flights, what each camera has in its picture, and that everything is given back.
import { strict as assert } from "node:assert";
import { Box3, DirectionalLight, Group, type InstancedMesh, type Mesh, type Object3D, type PerspectiveCamera, Points, Quaternion, Ray, type ShaderMaterial, Texture, Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { FLIGHT_PATHS, loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, emptyState, type FlightPath } from "../src/flightpath/index.ts";
import { between, type CameraName, type Reader, type Shot, UNMOVED } from "../src/replay/cameras.ts";
import { endOf, flightAt, flyers, hurryAt, type Timeline, timelineOf, trackOf, watched } from "../src/replay/clock.ts";
import type { UchusenReplay } from "../src/replay/element.ts";
import { frameAt } from "../src/replay/place.ts";
import { HELD } from "../src/replay/pose.ts";
import type { LaunchTower } from "../src/replay/site.ts";
import type { Sky } from "../src/replay/sky.ts";
import { drawOf, loadRocket, type Rocket } from "../src/replay/vehicles.ts";
import type { ByHand, ReplayView, ViewOptions } from "../src/replay/view.ts";
import type { FlightWeather } from "../src/replay/weather.ts";
import { WORDS } from "../src/replay/words.ts";
import { WORLD } from "../src/replay/world.ts";
import { type PageCanvas, type PageNode, page, Reflections, Renderer, renderers, until } from "./stage.ts";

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
const { ReplayView: View } = await import("../src/replay/view.ts");
const { setReplayAssets } = await import("../src/replay/element.ts");

type Craft = string;
type FlightId = (typeof FLIGHT_PATHS)[number]["id"];
/** The parts of the view that the tests look at. */
interface Inside {
  parts: Record<Craft, { group: Group; body: Group; shape: Group; plume: { mesh: Mesh }; flames: { group: Group }; shells: { at: number; halves: Group[] } | null }>;
  sky: Sky;
  sun: { color: { r: number; g: number; b: number }; castShadow: boolean };
  blaze: { intensity: number; position: Vector3 };
  tower: LaunchTower | null;
  tanks: Group | null;
  twin: Group | null;
  mount: Group | null;
  zones: { group: Group }[];
  afloat: Group | null;
  cloud: { mesh: Mesh };
  water: Mesh;
  glow: { mesh: Mesh<never, ShaderMaterial> } | null;
  ways: { mesh: Mesh<never, ShaderMaterial> }[];
  wardrobe: { heat: { value: number }; loss: { uLeft: { value: number } } };
}
interface Stage {
  view: ReplayView;
  inside: Inside;
  renderer: Renderer;
  path: FlightPath;
  rocket: Rocket;
  line: (follow: Craft) => Timeline;
  /** Draws a moment, and moves the clock of the page on by a second. */
  at: (t: number, looking?: { follow?: Craft; camera?: CameraName; kept?: boolean; reader?: Partial<Reader> }, rate?: number) => void;
  show: (id: FlightId) => Promise<void>;
  changed: () => number;
}

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const placeOf = (node: Object3D): Vector3 => node.getWorldPosition(new Vector3());
const across = (a: Vector3, b: Vector3): number => Math.hypot(a.x - b.x, a.z - b.z);
const flamesOf = (one: Inside["parts"][Craft]): number => (one.flames.group.children[0] as InstancedMesh).count;
const crafts = (path: FlightPath): Craft[] => (flyers(path).length ? flyers(path) : ["ship"]);
const open = new Set<ReplayView>();
let moments = 0;

/** A view with a flight on it, 800 by 450. */
async function stage(id: FlightId, options: Partial<ViewOptions> = {}): Promise<Stage> {
  let changes = 0;
  const view = new View({ assets: "https://assets.test/", earth: null, light: false, still: false, changed: () => changes++, ...options });
  open.add(view);
  const one: Stage = {
    view,
    inside: view as unknown as Inside,
    renderer: renderers.at(-1)!,
    line: (follow) => timelineOf(one.path, follow),
    at: (t, { follow = crafts(one.path)[0]!, camera = "chase", kept = false, reader = {} } = {}, rate = 0) => view.draw(one.line(follow), t, rate, { follow, camera, kept, reader: { ...UNMOVED, ...reader } }, 1_000 * ++moments),
    show: async (which) => {
      const entry = FLIGHT_PATHS.find((flight) => flight.id === which)!;
      one.path = watched(await loadFlightPath(which));
      one.rocket = await loadRocket(entry.rocket, entry.variant);
      view.show(one.path, one.rocket);
      view.resize(800, 450);
    },
    changed: () => changes,
  } as Stage;
  await one.show(id);
  return one;
}

beforeEach(() => {
  page.webgl = true;
  page.pictures = "come";
  page.files = true;
  page.images.length = 0;
});
afterEach(() => {
  for (const view of open) view.dispose();
  open.clear();
  page.body.replaceChildren();
  page.media.clear();
});

describe.each(FLIGHT_PATHS.map((one) => one.id))("%s", (id) => {
  test("the stack is one until it parts, each craft burns the engines the read-out says, and nothing is drawn nowhere", async () => {
    const { at, inside, path, rocket, renderer } = await stage(id);
    const ends = crafts(path).map((one) => endOf(path, one));
    const state = emptyState();
    for (const t of [-8, 1, 9, 60, 120, ...path.events.flatMap((one) => [one.t - 0.01, one.t + 0.01]), ...ends.flatMap((end) => [end - 3, end + 1])]) {
      at(t);
      const { ship, booster } = inside.parts;
      if (t < path.parted) {
        near(placeOf(ship.body).distanceTo(placeOf(booster.body)), rocket.mate, 0.01, `at ${t} the ship stands`);
        assert.equal(Object.values(inside.parts).reduce((sum, part) => sum + flamesOf(part), 0), craftAt(path, "stack", t, state).engines, `the rocket at ${t}`);
        assert.equal(flamesOf(ship), 0, `the ship at ${t}`);
      } else
        for (const craft of crafts(path)) {
          if (inside.parts[craft].group.visible) assert.equal(flamesOf(inside.parts[craft]), craftAt(path, craft, t, state).engines, `the ${craft} at ${t}`);
          assert.equal(inside.parts[craft].plume.mesh.visible && inside.parts[craft].group.visible, inside.parts[craft].group.visible && flamesOf(inside.parts[craft]) > 0);
        }
    }
    assert.deepEqual([...new Set(renderer.wrong)], [], "numbers that are none");
  });

  test("each camera has the craft in its picture", async () => {
    const { at, view, path, line, renderer, inside, rocket } = await stage(id);
    for (const follow of crafts(path)) {
      const { from, to } = line(follow);
      const times = [from, 0, 5, 14, 40, 100, ...path.events.map((one) => one.t), ...Array.from({ length: 12 }, (_, i) => from + ((to - from) * i) / 11)].filter((t) => t <= endOf(path, follow));
      for (const t of times) {
        for (const camera of ["chase", "ground", "board"] as const) {
          at(t, { follow, camera });
          const mark = view.marks.find((one) => one.craft === follow)!;
          if (camera === "board") {
            // on the hull: some of it is in the picture, but not always its middle
            assert.ok(mark.seen || mark.ends.some((one) => one > 0 && one < 1), `at ${t} the ${follow} looks away from itself`);
            continue;
          }
          assert.ok(mark.seen, `${camera} at ${t}: the ${follow} is not in the picture`);
          assert.ok(mark.x > 0.3 && mark.x < 0.7 && mark.y > 0.09 && mark.y < 0.9, `${camera} at ${t}: the ${follow} is at ${mark.x}, ${mark.y}`);
          if (camera === "chase") assert.ok(mark.tall > 60 && mark.tall < 300, `at ${t} it is ${mark.tall} dots tall of 450`);
        }
        // the tower looks at the part that passes it, not always at the middle
        at(t, { follow, camera: "tower" });
        const joined = t < path.parted;
        const { group, body } = inside.parts[joined ? "booster" : follow];
        const eye = renderer.pictures.at(-1)!.camera as PerspectiveCamera;
        const nose = new Vector3(0, 1, 0).applyQuaternion(group.getWorldQuaternion(new Quaternion()));
        const along = (metres: number) => placeOf(body).addScaledVector(nose, metres);
        const seen = new Vector3();
        new Ray(placeOf(eye), eye.getWorldDirection(new Vector3())).distanceSqToSegment(along(0), along(joined ? rocket.mate + rocket.ship.height : drawOf(rocket, follow).height), undefined, seen);
        seen.project(eye);
        assert.ok(Math.abs(seen.x) < 0.3 && Math.abs(seen.y) < 0.8, `tower at ${t}: the ${follow} is at ${seen.x}, ${seen.y} from the middle`);
      }
    }
  });

  test("the picture does not jump where the flight changes", async () => {
    const { at, view, path, line } = await stage(id);
    for (const follow of crafts(path)) {
      const whole = line(follow);
      const seen = (t: number, rate = 0) => {
        at(t, { follow }, rate);
        return view.marks.find((one) => one.craft === follow && one.seen);
      };
      const same = (a: ReturnType<typeof seen>, b: ReturnType<typeof seen>, what: string) => {
        assert.ok(a && b, what);
        assert.ok(Math.abs(a.x - b.x) < 0.03 && Math.abs(a.y - b.y) < 0.03, `${what}: from ${a.x}, ${a.y} to ${b.x}, ${b.y}`);
      };
      for (const t of [...path.events.map((one) => one.t), path.parted]) {
        if (t > endOf(path, follow)) continue;
        const [before, after] = [seen(t - 0.01), seen(t + 0.01)];
        same(before, after, `${follow} at ${t}`);
        near(before!.tall / after!.tall, 1, 0.03, `${follow} at ${t}, its size`);
      }
      // into a coast and out of it, picture by picture
      for (const one of whole.stretches)
        for (let i = -3; i < 30; i++) {
          const [a, b] = [flightAt(whole, one.seen + i / 60), flightAt(whole, one.seen + (i + 1) / 60)];
          same(seen(a, hurryAt(whole, a)), seen(b, hurryAt(whole, b)), `${follow} at ${a}`);
        }
    }
  });

  test("each craft ends as it did: in the arms, on the ship, in the sea, or gone", async () => {
    const { at, view, inside, path, rocket } = await stage(id);
    for (const follow of crafts(path)) {
      const end = endOf(path, follow);
      const { ending } = trackOf(path, follow)!;
      const { uFoam } = inside.sky.uniforms;
      const { group, shape } = inside.parts[follow];
      const box = () => new Box3().setFromObject(shape, true);
      at(end + 1, { follow });
      if (ending === "caught") {
        const tower = placeOf(inside.tower!.group);
        assert.ok(across(placeOf(group), tower) < 0.1, `${follow}: it hangs ${across(placeOf(group), tower)} m from where the arms close`);
        const arms = placeOf((inside.tower as unknown as { arms: Group }).arms).y;
        assert.ok(box().min.y < arms - 20 && box().max.y > arms + 5, "the arms hold it near its top");
        at(end + HELD + 5, { follow });
        assert.equal(group.visible, false, "it is taken away later");
        assert.equal(inside.water.visible, false);
        assert.equal(uFoam.value.y, 0);
      } else if (ending === "landed") {
        const { pad } = path.crafts.find(({ id: one }) => one === follow)!;
        const under = placeOf(pad ? inside.zones[Object.keys(rocket.zones!).indexOf(pad)]!.group : inside.afloat!);
        near(box().min.y - under.y, pad ? rocket.zones![pad]!.top : rocket.lands!.deck, 0.25, "its feet on the deck or the pad");
        assert.ok(across(placeOf(group), under) < 1);
        assert.equal(inside.water.visible, !pad);
      } else if (ending === "splashdown") {
        assert.equal(inside.water.visible, true);
        const [first, foam] = [uFoam.value.x, uFoam.value.y];
        assert.ok(foam > 0.9);
        assert.equal(inside.cloud.mesh.visible, true, "spray");
        at(end + 15, { follow });
        assert.ok(uFoam.value.x > first, "the foam spreads");
        assert.ok(uFoam.value.y < foam, "and thins");
        assert.equal(inside.cloud.mesh.visible, true);
        at(end - 60, { follow });
        assert.equal(uFoam.value.y, 0, "none before it comes");
      } else if (ending === "orbit") {
        assert.deepEqual([group.visible, inside.water.visible, uFoam.value.y], [true, false, 0]);
      } else {
        const left = inside.wardrobe.loss.uLeft;
        const shown: number[] = [];
        for (const t of [-0.5, 0.01, 1, 2.4]) {
          at(end + t, { follow });
          assert.equal(group.visible, true, `${t} s after`);
          shown.push(left.value);
        }
        assert.equal(shown[0], 1);
        assert.deepEqual(shown, [...shown].sort((a, b) => b - a), "it fades");
        assert.ok(shown[3]! < 0.1);
        at(end + 3, { follow });
        assert.equal(group.visible, false);
        assert.equal(view.marks.find((one) => one.craft === follow)?.lost, true, "a mark stays where it was lost");
        at(end - 10, { follow });
        assert.equal(view.marks.find((one) => one.craft === follow)!.lost, false);
        assert.equal(left.value, 1);
      }
    }
  });
});

describe("the light", () => {
  const starsOf = ({ renderer }: Stage) => renderer.pictures[0]!.drawn.some(({ node }) => node instanceof Points);
  const red = ({ inside }: Stage) => inside.sun.color.r / Math.max(1e-6, inside.sun.color.b);

  test("the globe takes over from either local sky and gives it back on descent", async () => {
    const sky = { dome: new Group(), sun: new DirectionalLight(), environment: new Texture(), set: vi.fn(), aim: vi.fn(), air: vi.fn(), drift: vi.fn(), dispose: vi.fn() };
    const weather: FlightWeather = { choice: { sky: "clouds", time: "night" }, createSky: () => sky, changed: new Set() };
    const { at, inside, renderer } = await stage("starship-flight-16", { weather });
    Object.assign(renderer, { getPixelRatio: () => 1, getClearAlpha: () => 1, setClearAlpha: vi.fn() });
    const layers: number[] = [];
    vi.spyOn(renderer, "render").mockImplementation((_, camera) => { layers.push(camera.layers.mask); });
    const { uOrbit, uLow, uHigh, uGroundFade, uMoon, uLight, uLift, uWeather, uSun, uEarth } = inside.sky.uniforms;
    sky.sun.intensity = 0.0384;
    at(27);
    assert.deepEqual([uOrbit.value, uLow.value, uGroundFade.value, sky.dome.visible], [0, 0, 1, true]);
    assert.deepEqual([uLight.value, uLift.value], [sky.sun.intensity, 0]);
    at(40);
    assert.ok(uOrbit.value > 0 && uOrbit.value < 1);
    near(uGroundFade.value, 1 - uOrbit.value, 1e-6);
    assert.equal(uMoon.value, uOrbit.value);
    assert.ok(uLight.value > sky.sun.intensity && uLight.value < 0.16);
    at(60);
    assert.deepEqual([uOrbit.value, uLow.value, uGroundFade.value, uMoon.value, sky.dome.visible], [1, 1, 0, 1, false]);
    assert.ok(uHigh.value > 0);
    near(uLight.value, 0.16, 1e-6);
    assert.ok(uLift.value > 0);
    assert.equal(sky.air.mock.calls.length, 2);
    assert.deepEqual(layers.slice(-2), [1, 2], "the flames follow the air pass");
    const elevation = () => Math.asin(uSun.value.clone().applyMatrix3(uEarth.value.clone().transpose()).y) * 180 / Math.PI;
    sky.sun.position.set(1, -0.052, 0);
    sky.sun.intensity = 0;
    weather.choice = { sky: "clear", time: "dusk" };
    at(27);
    assert.equal(uLight.value, 0);
    at(60);
    near(elevation(), -0.5, 0.01);
    assert.ok(uLight.value > 1);
    assert.equal(uLift.value, 0);
    weather.choice = { sky: "clouds", time: "golden" };
    at(60);
    near(elevation(), 5, 0.01);
    sky.sun.intensity = 0.62;
    weather.choice = { sky: "clouds", time: "day" };
    at(35);
    assert.ok(uWeather.value && uLow.value > 0);
    assert.match(inside.sky.screen.material.fragmentShader, /puffAt > 0\.0 && \(!uWeather \|\| ground >= 0\.0\)/);
    weather.choice = { sky: "clear", time: "day" };
    at(60);
    assert.equal(uLight.value, sky.sun.intensity);
    assert.deepEqual([uLow.value, uMoon.value, sky.dome.visible], [0, 0, false]);
    at(370, { follow: "booster" });
    assert.ok(uOrbit.value > 0 && uOrbit.value < 1);
    assert.equal(uLow.value, 0);
    at(377, { follow: "booster" });
    assert.deepEqual([uOrbit.value, sky.dome.visible], [0, true]);
  });

  test("is white by day, red when the Sun is low, and gone at night, when the stars and the engines light the picture", async () => {
    const day = await stage("starship-flight-16");
    day.at(10);
    const dusk = await stage("starship-flight-14");
    dusk.at(10);
    const night = await stage("starship-flight-4");
    const end = endOf(night.path, "ship");
    night.at(end - 3);
    const { uWeather, uLight, uLift, uMoon } = night.inside.sky.uniforms;
    assert.deepEqual([uWeather.value, uLight.value, uLift.value, uMoon.value], [false, 5, 0, 0]);
    assert.ok(red(day) < 2 && red(dusk) > 2 * red(day), `${red(day)}, ${red(dusk)}`);
    assert.deepEqual([starsOf(day), starsOf(dusk), starsOf(night)], [false, false, true]);
    assert.deepEqual([day, dusk, night].map((one) => one.inside.sun.castShadow), [true, true, false]);
    assert.ok(night.renderer.toneMappingExposure > 1.5 * day.renderer.toneMappingExposure, "the eye opens at night");
    assert.equal(day.inside.blaze.intensity, 0, "by day the Sun is far brighter than a flame");
    assert.ok(night.inside.blaze.intensity > 1_000);
    assert.ok(night.inside.sky.uniforms.uBlaze.value.w > 0, "the flame lights the sea");
    assert.ok(night.inside.sky.uniforms.uLeast.value > day.inside.sky.uniforms.uLeast.value);
    night.at(end + 1);
    assert.equal(night.inside.blaze.intensity, 0, "its engines are out");
    assert.equal(night.inside.sky.uniforms.uBlaze.value.w, 0);
  });

  test("shows the stars in space even by day", async () => {
    const one = await stage("starship-flight-16");
    one.at(400, { follow: "ship" });
    assert.ok(craftAt(one.path, "ship", 400, emptyState()).height > 100_000);
    assert.equal(starsOf(one), true);
  });

  test("an entry glows on the side with the tiles, after orbit and not on the way up or at the landing", async () => {
    const { at, inside, path } = await stage("starship-flight-16");
    const entry = path.events.find((one) => one.id === "entry")!.t;
    const glow = (t: number) => {
      at(t, { follow: "ship" });
      return inside.glow!.mesh.visible ? inside.wardrobe.heat.value : 0;
    };
    for (const t of [0, 60, 200, 400, 30_000, endOf(path, "ship") - 60, endOf(path, "ship")]) assert.equal(glow(t), 0, `at ${t}`);
    const hot = Array.from({ length: 40 }, (_, i) => entry + i * 30).reduce((a, b) => (glow(b) > glow(a) ? b : a));
    assert.ok(glow(hot) > 0.4);
    const from = inside.glow!.mesh.material.uniforms.uFrom!.value as Vector3;
    near(from.length(), 1, 1e-6);
    assert.ok(from.z > 0.7, `the wind comes from ${from.toArray()}, and the tiles are on +z`);
  });

  test("what the hull reflects is made again only when the light has changed, and one is held", async () => {
    const { at, view, line } = await stage("starship-flight-16");
    const before = Reflections.made;
    at(10);
    const first = Reflections.made;
    assert.ok(first > before);
    for (let i = 0; i < 5; i++) at(10);
    assert.equal(Reflections.made, first, "the same moment, the same reflection");
    at(130);
    assert.equal(Reflections.made, first + 1);
    // not more than about twice a second
    const looking = { follow: "ship", camera: "chase", reader: UNMOVED } as const;
    for (let i = 0; i < 10; i++) view.draw(line("ship"), 140 + i * 20, 1, looking, 1e9 + i * 40);
    assert.equal(Reflections.made, first + 2);
    assert.equal(Reflections.held, 1);
  });
});

describe("the pads", () => {
  test("Starbase's other tower is on the side where it is, and a Falcon 9 has a stand and a ship instead", async () => {
    const one = await stage("starship-flight-16");
    const { inside } = one;
    await until(() => inside.tower?.painted && inside.twin, "the painted towers");
    one.at(-5);
    /** The other tower's place from this pad, east and south. */
    const other = () => placeOf(inside.twin!).sub(placeOf(inside.tower!.group));
    const second = other();
    assert.ok(second.x > 300 && inside.tanks!.position.x > 300, `the first tower is east of the second pad: ${second.toArray()}`);
    await one.show("starship-flight-5");
    one.at(-5);
    const first = other();
    assert.ok(first.x < -300 && inside.tanks!.position.x === 0);
    near(first.x, -second.x, 1);
    near(first.z, -second.z, 1);
    await one.show("falcon-9-starlink-2019");
    one.at(-5);
    assert.equal(inside.tower!.group.visible, false);
    assert.equal(inside.tanks!.visible, false);
    assert.equal(inside.twin!.parent, null);
    assert.ok(inside.mount && inside.afloat);
    near(new Box3().setFromObject(inside.mount!).max.y - placeOf(inside.mount!).y, craftAt(one.path, "stack", 0, emptyState()).base + 0.5, 0.05, "it is held at its engines' end");
    await one.show("starship-flight-16");
    one.at(-5);
    assert.equal(inside.tower!.group.visible, true);
    assert.equal(inside.tanks!.visible, true);
    assert.equal(inside.mount, null);
    assert.equal(inside.afloat, null);
  });

  test("the arms are open at liftoff, closed on a caught craft, and at every flight's own hull", async () => {
    const { at, inside, path } = await stage("starship-flight-5");
    const swing = () => Math.abs((inside.tower as unknown as { swing: { left: Group } }).swing.left.rotation.y);
    at(0);
    assert.ok(swing() > 0.2);
    at(endOf(path, "booster") - 20, { follow: "booster" });
    assert.ok(swing() > 0.2);
    at(endOf(path, "booster"), { follow: "booster" });
    near(swing(), 0, 1e-6);
  });

  test("the pad is in the picture from the ground, and not drawn once the craft is far from it", async () => {
    const { at, inside, renderer, path } = await stage("starship-flight-16");
    const drawn = () => {
      let own = 0;
      inside.tower!.group.traverse((node) => void (renderer.pictures.at(-1)!.drawn.some((one) => one.node === node) && own++));
      return own;
    };
    for (const t of [-5, 5, 12]) {
      at(t, { camera: "ground" });
      assert.ok(drawn() > 0, `at ${t}`);
    }
    for (const t of [path.parted, 400]) {
      at(t);
      assert.equal(drawn(), 0, `at ${t}`);
    }
  });

  test("a Falcon Heavy's side boosters stand beside its core, and come down on two pads that one picture shows", async () => {
    const { at, inside, view, path } = await stage("falcon-heavy-arabsat-6a");
    at(-5);
    const [left, core, right] = ["side-left", "booster", "side-right"].map((craft) => placeOf(inside.parts[craft]!.body));
    for (const side of [left!, right!]) near(across(side, core!), 4.25, 0.01);
    near(across(left!, right!), 8.5, 0.01);
    // seen from where all three hulls are apart
    const marks = () => ["side-left", "booster", "side-right"].map((craft) => view.marks.find((one) => one.craft === craft)!);
    const [a, b, c] = marks().map((one) => one.x);
    assert.ok(Math.abs(a! - b!) > 0.01 && Math.abs(b! - c!) > 0.01, `${a}, ${b}, ${c}`);
    at(path.tracks["side-left"]!.t.at(-1)! - 2, { follow: "side-left" });
    const [, , other] = marks();
    assert.ok(other!.seen && other!.x > 0.05 && other!.x < 0.95, `the other one is at ${other!.x}`);
    assert.deepEqual(inside.zones.map(({ group }) => group.visible), [true, true]);
    near(placeOf(inside.zones[0]!.group).distanceTo(placeOf(inside.zones[1]!.group)), 309, 2);
    // the pads are out of sight again far off, and back when the clock is turned back
    at(570, { follow: "booster" });
    assert.deepEqual([...inside.zones.map(({ group }) => group.visible), inside.afloat!.visible], [false, false, true]);
    at(470, { follow: "side-right" });
    assert.deepEqual(inside.zones.map(({ group }) => group.visible), [true, true]);
  });

  test("a Falcon 9's upper stage flies on ahead, lights its engine and drops the halves of its fairing", async () => {
    const { at, inside, path } = await stage("falcon-9-starlink-2019");
    const { ship, booster } = inside.parts;
    const ahead = [0.5, 5, 10, 30, 60].map((since) => {
      at(path.parted + since);
      assert.equal(flamesOf(ship), since > 8 ? 1 : 0, `${since} s after`);
      return placeOf(ship.group).distanceTo(placeOf(booster.group));
    });
    assert.deepEqual(ahead, [...ahead].sort((a, b) => a - b));
    const { at: drops, halves } = ship.shells!;
    assert.equal(drops, path.events.find((one) => one.id === "fairing")!.t);
    const apart = (t: number) => {
      at(t, { follow: "ship" });
      return halves.map((one) => (one.visible ? placeOf(one).distanceTo(placeOf(ship.body)) : null));
    };
    assert.deepEqual(apart(drops - 1), [0, 0]);
    assert.ok(apart(drops + 3).every((one) => one! > 30 && one! < 60));
    assert.deepEqual(apart(drops + 40), [null, null]);
  });
});

describe("the cameras", () => {
  test("what is left of a craft is drawn only in the picture that shows that craft, and neither picture cuts the other's craft anew", async () => {
    const { view, inside, line, path, renderer } = await stage("falcon-9-starlink-2019");
    const { remains } = view as unknown as { remains: Record<string, { group: Group; pieces: unknown[] }> };
    const t = path.parted + 20;
    const hand = (craft: Craft, broken: boolean): ByHand => {
      const state = craftAt(path, craft, t, emptyState());
      const home = frameAt(state.latitude, state.longitude, state.height);
      const chunk = (from: number, to: number) => ({ from, to, mid: (from + to) / 2, at: [0, from, 0] as const, turn: [0, 0, 0, 1] as const });
      const lost = { home, t: 1, tall: 40, radius: 2, chunks: [chunk(0, 20), chunk(20, 40)], bursts: [{ kind: "fire" as const, at: [0, 0, 0] as const, t: 0, wide: 30, lasts: 3 }], fire: null, scar: null };
      return { state, pose: { finsOut: 0, fins: 0, legs: 0 }, shot: null, arms: 0, dust: null, legs: null, lost: broken ? lost : null };
    };
    const draw = (broken: string[]) => {
      const [main, small] = ["booster", "ship"].map((follow) => ({ follow, camera: "chase" as const, reader: UNMOVED, hand: hand(follow, broken.includes(follow)) }));
      view.draw(line("booster"), t, 1, main!, 1_000 * ++moments, { looking: small!, box: { x: 10, y: 10, width: 200, height: 120 } });
      const shown = (craft: Craft, picture: { drawn: { node: Object3D }[] }) => {
        let has = false;
        remains[craft]?.group.traverse((node) => (has ||= picture.drawn.some((one) => one.node === node)));
        return has;
      };
      const [, big, , little] = renderer.pictures;
      return ["booster", "ship"].map((craft) => [shown(craft, big as never), shown(craft, little as never)]);
    };
    draw([]);
    await until(() => (draw([]), Boolean(remains.booster && remains.ship)), "the shapes of both wrecks");
    assert.deepEqual(draw([]), [[false, false], [false, false]], "both are whole");
    assert.deepEqual(draw(["booster"]), [[true, false], [false, false]], "the large picture has the lost one");
    assert.deepEqual(draw(["ship"]), [[false, false], [false, true]], "the small one has it");
    assert.deepEqual(draw(["booster", "ship"]), [[true, false], [false, true]], "both are lost");
    const cut = [remains.booster!.pieces, remains.ship!.pieces];
    assert.equal(inside.parts.ship.group.visible, false, "in pieces");
    assert.deepEqual(draw([]), [[false, false], [false, false]], "whole again");
    draw(["ship"]);
    assert.ok(remains.booster!.pieces === cut[0] && remains.ship!.pieces === cut[1], "cut once");
  });

  test("the map shows the Earth and the ways, with no craft too small to see, and the others have no lines across the sky", async () => {
    const { at, renderer, inside } = await stage("starship-flight-16");
    const lines = () => inside.ways.map((one) => one.mesh).filter((mesh) => renderer.pictures[0]!.drawn.some(({ node }) => node === mesh)).length;
    at(20_000, { camera: "map" });
    assert.equal(renderer.pictures.length, 1, "nothing near is drawn");
    assert.equal(lines(), 2);
    assert.equal(inside.ways[0]!.mesh.material.uniforms.uNow!.value, 20_000);
    for (const camera of ["chase", "ground", "tower"] as const) {
      at(20, { camera });
      assert.equal(renderer.pictures.length, 2);
      assert.equal(lines(), 0, camera);
    }
    // a coast played fast is seen from far, the same coast standing still from close by
    at(20_000, {}, 1_000);
    assert.equal(renderer.pictures.length, 1);
    at(20_000, {}, 1);
    assert.equal(renderer.pictures.length, 2);
  });

  test("drawing back to the map, the camera keeps to the craft and only then turns to the Earth, without a jerk", () => {
    const [close, far]: Shot[] = [{ eye: [200, 40, 30], look: [0, 0, 0], up: [0, 1, 0], fov: 34 }, { eye: [-2e6, 1.5e7, 3e6], look: [0, -6.5e6, 0], up: [0, 0, -1], fov: 34 }];
    const way = ({ eye, look }: Shot) => new Vector3(...look).sub(new Vector3(...eye)).normalize();
    const steps = Array.from({ length: 401 }, (_, i) => between(close!, far!, i / 400));
    assert.deepEqual([steps[0], steps[400]], [close, far]);
    for (const [i, shot] of steps.entries()) {
      if (i < 280) assert.ok(way(shot).angleTo(new Vector3(...shot.eye).negate()) < 0.001, `it looks past the craft at ${i / 400}`);
      if (!i) continue;
      assert.ok(way(shot).angleTo(way(steps[i - 1]!)) < 0.05, `a jerk at ${i / 400}`);
      assert.ok(Math.hypot(...shot.eye) > Math.hypot(...steps[i - 1]!.eye), "always further off");
    }
  });

  test("the tower's camera gives way to the ground's when the craft is out of its reach, unless it was asked for", async () => {
    const { at, renderer } = await stage("starship-flight-16");
    const eye = (t: number, camera: CameraName, kept = false) => {
      at(t, { camera, kept });
      return placeOf(renderer.pictures.at(-1)!.camera).toArray();
    };
    assert.notDeepEqual(eye(3, "tower"), eye(3, "ground"));
    assert.deepEqual(eye(40, "tower"), eye(40, "ground"));
    assert.notDeepEqual(eye(40, "tower", true), eye(40, "ground"));
  });

  test("a stage that lands at sea is watched from the ship", async () => {
    const { at, renderer, inside, path, rocket } = await stage("falcon-9-starlink-2019");
    at(endOf(path, "booster") - 2, { follow: "booster", camera: "tower" });
    const eye = placeOf(renderer.pictures.at(-1)!.camera).sub(placeOf(inside.afloat!));
    assert.ok(Math.hypot(eye.x, eye.z) < 45 && eye.y > rocket.lands!.deck, `${eye.toArray()}`);
  });

  test("a reader turns, tilts and zooms", async () => {
    const { at, view, renderer } = await stage("starship-flight-16");
    const eye = (reader: Partial<Reader>) => {
      at(300, { reader });
      return placeOf(renderer.pictures.at(-1)!.camera);
    };
    const plain = eye({});
    const { tall } = view.marks.find((one) => one.craft === "ship")!;
    assert.ok(eye({ tilt: 20 }).y > plain.y + 20);
    const turned = eye({ yaw: 90 });
    near(new Vector3(plain.x, 0, plain.z).angleTo(new Vector3(turned.x, 0, turned.z)), Math.PI / 2, 0.25);
    eye({ zoom: 2 });
    near(view.marks.find((one) => one.craft === "ship")!.tall / tall, 2, 0.1);
  });

  test("close to burning engines the picture trembles a little, and not for a reader who wants less movement", async () => {
    const [lively, still] = [await stage("starship-flight-16"), await stage("starship-flight-16", { still: true })];
    const way = (one: Stage, t: number) => {
      one.at(t);
      return one.renderer.pictures.at(-1)!.camera.getWorldDirection(new Vector3());
    };
    const off = (t: number) => (way(lively, t).angleTo(way(still, t)) * 180) / Math.PI;
    const all = [4, 4.1, 4.2, 4.3].map(off);
    assert.ok(Math.max(...all) > 0.005 && Math.max(...all) < 0.2, `${all} degrees`);
    near(off(-5), 0, 1e-6, "no engine burns yet");
    near(off(100), 0, 1e-6, "far from the ground");
  });
});

describe("the pictures and the models", () => {
  test("without pictures of the Earth the land is painted from its outline", async () => {
    const { inside, changed } = await stage("starship-flight-16");
    const { uDay, uHas } = inside.sky.uniforms;
    await until(() => uHas.value.x === 1, "the painted Earth");
    assert.deepEqual(uHas.value.toArray(), [1, 0, 0]);
    const canvas = uDay.value.image as unknown as PageCanvas;
    assert.deepEqual([canvas.width, canvas.height], [2048, 1024]);
    assert.equal(canvas.strokes.filter(([name]) => name === "fill").length, WORLD.length);
    const points = canvas.strokes.filter(([name]) => name === "lineTo") as unknown as [string, number, number][];
    // steps of a twentieth of a degree, on the whole globe
    for (const [, x, y] of points) assert.ok(Math.abs(x) <= 3_605 && Math.abs(y) <= 1_800, `${x}, ${y}`);
    assert.ok(changed() > 0, "it asks for a new picture");
  });

  test("the pictures of the Earth come from the folder that is given, smaller for a phone", async () => {
    for (const [light, wide] of [[false, 2048], [true, 1024]] as const) {
      page.images.length = 0;
      const { inside, renderer } = await stage("starship-flight-16", { earth: "https://earth.test/", light });
      await until(() => inside.sky.uniforms.uHas.value.x + inside.sky.uniforms.uHas.value.y + inside.sky.uniforms.uHas.value.z === 3, "the three pictures");
      assert.deepEqual(page.images.map((one) => one.src).filter((url) => url.startsWith("https://earth")), ["day", "night", "clouds"].map((name) => `https://earth.test/${name}-${wide}.webp`));
      assert.equal(renderer.shadowMap.enabled, !light);
    }
  });

  test("a phone gets no shadows", async () => {
    const { at, inside } = await stage("starship-flight-16", { light: true });
    at(10);
    assert.equal(inside.sun.castShadow, false);
  });

  test("the ground is the pad's own, and its photographs take the map's place", async () => {
    page.pictures = "wait";
    const { inside, show, changed } = await stage("starship-flight-16");
    const { uGround, uNear } = inside.sky.uniforms;
    const urls = () => page.images.map((one) => one.src).filter((url) => url.includes("/ground/"));
    assert.deepEqual(urls(), ["site", "coast", "region"].map((name) => `https://assets.test/ground/starbase-${name}.webp`));
    assert.equal(uGround.value.x, 0);
    const plain = uNear.value;
    const late = [...page.images];
    page.images.length = 0;
    await show("falcon-9-starlink-2019");
    assert.deepEqual(urls(), ["site", "coast", "region"].map((name) => `https://assets.test/ground/cape-${name}.webp`));
    const cape = uNear.value;
    assert.notEqual(cape, plain);
    const before = changed();
    for (const one of late) one.settle(true);
    await new Promise((done) => setTimeout(done, 5));
    assert.equal(uGround.value.x, 0, "Starbase's photographs came too late to be shown at the Cape");
    for (const one of page.images) one.settle(true);
    await until(() => uGround.value.x === 1, "the photographs");
    assert.notEqual(uNear.value, cape);
    assert.ok(changed() > before);
  });

  test("the painted craft take the drawn ones' places, and stand where those stood", async () => {
    const { inside, at, rocket } = await stage("starship-flight-16");
    const box = (craft: Craft) => {
      at(-5);
      return new Box3().setFromObject(inside.parts[craft].shape, true);
    };
    const plain = { ship: inside.parts.ship.shape, booster: inside.parts.booster.shape };
    const before = { ship: box("ship"), booster: box("booster") };
    for (const craft of ["ship", "booster"] as const) {
      await until(() => inside.parts[craft].shape !== plain[craft], `the painted ${craft}`);
      const after = box(craft);
      near(after.max.y, before[craft].max.y, drawOf(rocket, craft).height * 0.03, `${craft}, its top`);
      assert.equal(plain[craft].parent, null);
    }
    assert.ok(page.fetched.includes("https://assets.test/models/starship-v3-ship.glb"));
  });

  test("a view without its models and pictures still flies", async () => {
    page.files = false;
    page.pictures = "fail";
    // a folder of its own: three.js shares a file that is still on its way for another view
    const { at, inside, renderer } = await stage("starship-flight-16", { assets: "https://nothing.test/", earth: "https://nothing.test/" });
    await until(() => page.fetched.filter((url) => url.startsWith("https://nothing.test/models/")).length === 5, "every model asked for");
    await new Promise((done) => setTimeout(done, 20));
    at(30);
    assert.equal(inside.tower!.painted, false);
    assert.ok(renderer.pictures.at(-1)!.drawn.length > 20);
    assert.equal(inside.sky.uniforms.uGround.value.x, 0);
  });
});

describe("what it holds", () => {
  test("another flight keeps nothing of the last, and a view that is let go gives everything back", async () => {
    const { at, show, renderer, view, path, inside } = await stage("starship-flight-5");
    const full = async () => {
      // a painted craft is one scene in its group, a drawn one has many shapes
      await until(() => inside.tower?.painted && inside.sky.uniforms.uGround.value.x === 1 && [inside.parts.ship, inside.parts.booster].every(({ shape }) => shape.children.length === 1), "the pictures and the models");
      for (const t of [0, 10, 200, 3_000]) for (const camera of ["chase", "map"] as const) at(t, { follow: "ship", camera });
      return { ...renderer.info.memory };
    };
    const first = await full();
    for (const id of ["starship-flight-1", "falcon-9-starlink-2019", "starship-flight-9"] as const) {
      await show(id);
      at(10);
    }
    await show("starship-flight-5");
    const again = await full();
    assert.ok(again.geometries <= first.geometries && again.textures <= first.textures, `${JSON.stringify(first)} and then ${JSON.stringify(again)}`);
    assert.deepEqual(view.drawn, { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...again });
    assert.ok(view.drawn.calls > 0 && view.drawn.triangles > 1_000);
    page.body.append(view.canvas as unknown as PageNode);
    view.dispose();
    open.delete(view);
    assert.deepEqual([renderer.held.shapes.size, renderer.held.materials.size, renderer.held.textures.size, Reflections.held], [0, 0, 0, 0]);
    assert.deepEqual([renderer.gone, renderer.lost, page.body.children.length], [true, true, 0], "the context goes back too");
    // a picture asked for just before is not drawn any more
    view.draw(timelineOf(path, "ship"), 10, 0, { follow: "ship", camera: "chase", reader: UNMOVED }, 0);
  });

  test("what comes after the view is gone is let go", async () => {
    page.pictures = "wait";
    const { view, inside, changed } = await stage("starship-flight-16", { earth: "https://earth.test/" });
    const { tower } = inside;
    view.dispose();
    open.delete(view);
    const before = changed();
    for (const one of page.images) one.settle(true);
    await new Promise((done) => setTimeout(done, 100));
    assert.equal(changed(), before, "it asks for no picture");
    assert.equal(tower!.painted, false);
    assert.deepEqual(inside.sky.uniforms.uHas.value.toArray(), [0, 0, 0]);
  });

  test("the picture has the screen's dots up to twice, is not set again for nothing, and gets fewer for a slow screen", async () => {
    const { view, renderer } = await stage("starship-flight-16");
    assert.deepEqual(renderer.sizes, [[800, 450]]);
    const full = renderer.ratio;
    assert.ok(full > 1 && full <= 2);
    view.resize(800, 450);
    assert.equal(renderer.sizes.length, 1);
    view.resize(400, 300);
    assert.deepEqual(renderer.sizes.at(-1), [400, 300]);
    let steps = 0;
    while (view.ease()) assert.ok(++steps < 10);
    assert.ok(steps >= 2);
    assert.ok(renderer.ratio < 0.6 * full && renderer.ratio >= 0.4 * full, `${renderer.ratio} of ${full}`);
  });
});

describe("the element with WebGL", () => {
  async function element(attributes: Record<string, string> = {}) {
    const replay = document.createElement("uchusen-replay") as UchusenReplay;
    for (const [name, value] of Object.entries(attributes)) replay.setAttribute(name, value);
    const node = replay as unknown as PageNode;
    page.body.append(node);
    const root = node.shadowRoot!;
    const picture = root.all("stage")[0]!;
    Object.assign(picture, { clientWidth: 800, clientHeight: 450 });
    page.sight(true);
    const canvas = () => picture.children.find((one) => one.tagName === "canvas") as PageCanvas | undefined;
    await until(() => canvas() || replay.flat, "a picture");
    page.frame();
    return { replay, root, canvas };
  }

  test("draws in 3D, behind its numbers, and says what a picture costs", async () => {
    const { replay, root, canvas } = await element();
    assert.equal(replay.flat, false);
    assert.equal(canvas()!.getAttribute("aria-hidden"), "true");
    assert.equal(root.all("stage")[0]!.children[0], canvas(), "under everything else");
    assert.equal(root.all("said")[0]!.textContent, "");
    assert.ok(replay.cost.calls > 10 && replay.cost.geometries > 10);
  });

  test("looks for its files where it is told", async () => {
    setReplayAssets("https://all.test/rockets");
    await element({ "earth-texture": "https://earth.test/pictures" });
    assert.ok(page.images.some((one) => one.src === "https://all.test/rockets/ground/starbase-site.webp"));
    assert.ok(page.images.some((one) => one.src === "https://earth.test/pictures/day-2048.webp"));
    page.images.length = 0;
    page.body.replaceChildren();
    page.media.add("(pointer: coarse), (max-width: 600px)");
    await element({ assets: "https://own.test/", "earth-texture": "https://earth.test/pictures/" });
    assert.ok(page.images.some((one) => one.src === "https://own.test/ground/starbase-site.webp"));
    assert.ok(page.images.some((one) => one.src === "https://earth.test/pictures/day-1024.webp"));
  });

  test("makes its picture again when the browser takes the context away, and shows the flat map after three times", async () => {
    const { replay, root, canvas } = await element({ at: "T+100" });
    for (let i = 1; i <= 3; i++) {
      const [lost, renderer] = [canvas()!, renderers.at(-1)!];
      lost.dispatchEvent(new Event("webglcontextlost"));
      assert.equal(renderer.gone, true);
      await until(() => replay.flat || (canvas() && canvas() !== lost), "the next picture");
      assert.equal(replay.flat, i === 3, `after ${i}`);
      // a context that is lost late, of a view that is gone, counts for nothing
      lost.dispatchEvent(new Event("webglcontextlost"));
    }
    page.frame();
    assert.equal(root.all("said")[0]!.textContent, WORDS.en.flat);
    assert.equal(replay.time, 100);
  });

  test("falls back to the flat map when three.js gets no context", async () => {
    page.webgl = false;
    const { replay } = await element();
    assert.equal(replay.flat, true);
  });

  test("draws fewer dots on a screen that stays slow", async () => {
    const { replay } = await element();
    const renderer = renderers.at(-1)!;
    const full = renderer.ratio;
    replay.play();
    for (let i = 0; i < 80; i++) page.frame(1000 / 60);
    assert.equal(renderer.ratio, full);
    for (let i = 0; i < 100; i++) page.frame(60);
    assert.ok(renderer.ratio < full, `${renderer.ratio} of ${full}`);
  });

  test("keeps the tower's camera when it is asked for while the craft is high, until the craft is low again", async () => {
    const { replay } = await element({ at: "T+40" });
    const eye = () => {
      page.frame();
      return placeOf(renderers.at(-1)!.pictures.at(-1)!.camera).toArray();
    };
    replay.setAttribute("camera", "ground");
    const ground = eye();
    replay.setAttribute("camera", "tower");
    const tower = eye();
    expect(tower).not.toEqual(ground);
    replay.seek(2);
    eye();
    replay.seek(40);
    expect(eye(), "it was low in between").toEqual(ground);
  });
});
