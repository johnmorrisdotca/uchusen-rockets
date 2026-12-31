// What the flight view puts on its stage: the craft and their moving parts, the pads, the flames, the ground, the sky and the light through the air. three.js builds all of it without a browser; the page stands in for the pictures and the canvases.
import { strict as assert } from "node:assert";
import { Box3, type BufferGeometry, type DataTexture, type InstancedBufferAttribute, type Material, Mesh, type MeshStandardMaterial, type Object3D, Raycaster, ShaderLib, Texture, Vector3, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from "three";
import { beforeEach, describe, expect, test } from "vitest";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { craftAt, emptyState } from "../src/flightpath/index.ts";
import { AIR_KM, airTable, darkness, hazeBetween, TABLE_ANGLES, TABLE_HEIGHTS, throughAir } from "../src/replay/air.ts";
import { drawn, drop, moves, painted, turnParts, Wardrobe } from "../src/replay/craft.ts";
import { Cloud, EntryGlow, Plume, Wisps } from "../src/replay/effects.ts";
import { FROM_TOWER_1, NEAR_REACH, padMap, SITE_REACH, siteOf } from "../src/replay/ground.ts";
import { poseAt } from "../src/replay/pose.ts";
import { droneShip, LaunchTower, ON_DECK, stand, tanks } from "../src/replay/site.ts";
import { Sky, wrapEarth } from "../src/replay/sky.ts";
import { Stars, Way } from "../src/replay/track.ts";
import { type CraftDraw, loadRocket } from "../src/replay/vehicles.ts";
import type { WeatherChoice } from "../src/replay/weather.ts";
import { type PageCanvas, page, until } from "./stage.ts";

const near = (a: number, b: number, off: number, what = "") => assert.ok(Math.abs(a - b) <= off, `${what} ${a} is not within ${off} of ${b}`);
const boxOf = (node: Object3D): Box3 => {
  node.updateMatrixWorld(true);
  return new Box3().setFromObject(node, true);
};
const meshesOf = (node: Object3D): Mesh<BufferGeometry, MeshStandardMaterial>[] => {
  const out: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
  node.traverse((one) => void (one instanceof Mesh && out.push(one as Mesh<BufferGeometry, MeshStandardMaterial>)));
  return out;
};
/** Counts what is let go of a list of things. */
const letGo = (things: Iterable<{ addEventListener: (type: "dispose", listener: () => void) => void }>): { count: number; all: number } => {
  const told = { count: 0, all: 0 };
  for (const one of new Set(things)) {
    told.all++;
    let once = false;
    one.addEventListener("dispose", () => {
      if (!once) told.count++;
      once = true;
    });
  }
  return told;
};
const uniform = (mesh: Mesh<BufferGeometry, Material>, name: string) => (mesh.material as unknown as { uniforms: Record<string, { value: unknown }> }).uniforms[name]!.value;

const starship = await loadRocket("starship", "v3");
const falcon = await loadRocket("falcon-9", "block-5");

beforeEach(() => {
  page.pictures = "come";
  page.files = true;
});

describe("the light through the air", () => {
  test("is a little yellow from overhead and red at the horizon, and none comes through the Earth", () => {
    const [red, green, blue] = throughAir(0, 1);
    // the usual clear sky: what is lost is each gas's own scattering over its own height
    near(red, Math.exp(-(5.802e-3 * 8 + 4.44e-3 * 1.2 + 0.65e-3 * 15)), 0.002);
    near(green, Math.exp(-(13.558e-3 * 8 + 4.44e-3 * 1.2 + 1.881e-3 * 15)), 0.002);
    near(blue, Math.exp(-(33.1e-3 * 8 + 4.44e-3 * 1.2 + 0.085e-3 * 15)), 0.002);
    const low = throughAir(0, 0.03);
    assert.ok(low[0] > 5 * low[2], `${low}`);
    assert.ok(low[0] < red);
    assert.deepEqual(throughAir(0, -0.01), [0, 0, 0]);
    assert.deepEqual(throughAir(AIR_KM + 20, 0.4), [1, 1, 1]);
    // from high up the Sun is still seen a little under the level, through the air's edge
    const dipped = throughAir(AIR_KM + 100, -0.22);
    assert.ok(dipped[0] > dipped[2] && dipped[2] > 0 && dipped[0] < 1, `${dipped}`);
    assert.deepEqual(throughAir(AIR_KM + 100, -0.4), [0, 0, 0]);
  });

  test("grows brighter with the Sun's height and the eye's, all over the table", () => {
    const table = airTable();
    assert.equal(table.length, TABLE_ANGLES * TABLE_HEIGHTS * 4);
    const at = (row: number, column: number, k: number) => table[(row * TABLE_ANGLES + column) * 4 + k]!;
    for (let row = 0; row < TABLE_HEIGHTS; row++)
      for (let column = 0; column < TABLE_ANGLES; column++) {
        assert.equal(at(row, column, 3), 1);
        for (const k of [0, 1, 2]) {
          assert.ok(at(row, column, k) >= 0 && at(row, column, k) <= 1);
          if (column) assert.ok(at(row, column, k) >= at(row, column - 1, k) - 1e-6, `row ${row}, column ${column}`);
        }
        if (row) assert.ok(at(row, TABLE_ANGLES - 1, 2) >= at(row - 1, TABLE_ANGLES - 1, 2));
      }
  });

  test("leaves the stars to the night and to space", () => {
    assert.equal(darkness(0, 0.7), 0);
    assert.equal(darkness(0, 0), 0);
    assert.equal(darkness(0, -0.4), 1);
    assert.equal(darkness(120, 0.7), 1);
    const dusk = [-0.05, -0.1, -0.15, -0.2, -0.25].map((sine) => darkness(0, sine));
    assert.deepEqual(dusk, [...dusk].sort((a, b) => a - b));
    assert.ok(dusk[2]! > 0 && dusk[2]! < 1);
    // from high up the Sun sets later
    assert.ok(darkness(40, -0.15) < darkness(0, -0.15));
  });

  test("a craft far off in the air is dimmer, redder and hazier than one close by, and in space it is neither", () => {
    const [close, far] = [hazeBetween(1, 0, 1, 0.6, 0.2), hazeBetween(1, 0, 60, 0.6, 0.2)];
    for (const k of [0, 1, 2] as const) {
      assert.ok(close.through[k] > 0.94, `${close.through}`);
      assert.ok(far.through[k] < close.through[k]);
      assert.ok(far.added[k] > 5 * close.added[k]);
    }
    assert.ok(far.through[0] > far.through[1] && far.through[1] > far.through[2]);
    assert.ok(far.added[2] > far.added[0], "the haze is blue by day");
    const night = hazeBetween(1, 0, 60, -0.5, 0.2);
    assert.deepEqual(night.added, [0, 0, 0]);
    assert.deepEqual(hazeBetween(400, 0.1, 100, 0.6, 0.2), { through: [1, 1, 1], added: [0, 0, 0] });
    // brighter towards the Sun than away from it
    assert.ok(hazeBetween(1, 0, 60, 0.6, 0.98).added[0] > 3 * hazeBetween(1, 0, 60, 0.6, -0.5).added[0]);
  });
});

describe("the flames, the steam and the glow", () => {
  test("a plume is there while engines burn, and opens where the air is thin", () => {
    const plume = new Plume();
    const read = (name: string) => uniform(plume.mesh, name) as number;
    assert.equal(plume.mesh.visible, false);
    plume.set(4, 1, 12, -30, 2);
    assert.equal(plume.mesh.visible, true);
    assert.equal(read("uThin"), 0);
    assert.equal(read("uFloor"), -30);
    assert.equal(read("uSoft"), 2);
    const long = read("uLong");
    assert.ok(long > 4 * 25);
    plume.set(4, 0, 1_012, -1e9);
    assert.equal(read("uThin"), 1);
    assert.ok(read("uLong") > long);
    assert.equal(read("uTime"), 12, "the same picture a thousand seconds later, not coarser numbers");
    plume.set(0, 0, 0, 0);
    assert.equal(plume.mesh.visible, false);
    // the glare is drawn from the flame's own numbers
    const flare = plume.mesh.children[0] as Mesh<BufferGeometry, Material>;
    plume.set(2, 0.5, 3, 0);
    for (const name of ["uRadius", "uTime", "uThin"]) assert.equal(uniform(flare, name), read(name), name);
  });

  test("a plume points down from the engines' end", () => {
    const { geometry } = new Plume().mesh;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    near(max.y, 0, 1e-9);
    near(min.y, -1, 1e-9);
    near(max.x, 1, 1e-6);
    near(max.z, 1, 1e-6);
  });

  test("steam rises once the flame has met the ground, and has blown away a minute after", () => {
    const cloud = new Cloud();
    const seen = (age: number, thick = 0.5) => {
      cloud.set(age, 9, 210, thick);
      return cloud.mesh.visible;
    };
    assert.deepEqual([-1, 0, 0.1, 30, 64.9, 65.1].map((age) => seen(age)), [false, false, true, true, true, false]);
    assert.equal(seen(5, 0), false);
    cloud.hearth(6, 16);
    assert.deepEqual((uniform(cloud.mesh, "uHearth") as { x: number; y: number }).x, 6);
    // the same puffs every time
    const seeds = (one: Cloud) => [...one.mesh.geometry.getAttribute("seed").array];
    assert.deepEqual(seeds(cloud), seeds(new Cloud()));
    for (const seed of seeds(cloud)) assert.ok(seed >= 0 && seed < 1);
  });

  test("a craft goes through small clouds between 700 metres and 4,600", () => {
    const wisps = new Wisps();
    const much = (height: number) => {
      wisps.set(5_000, height, -7);
      return wisps.mesh.visible ? (uniform(wisps.mesh, "uMuch") as number) : 0;
    };
    assert.equal(much(600), 0);
    assert.ok(much(800) > 0 && much(800) < much(1_000));
    assert.equal(much(2_500), 1);
    assert.ok(much(4_500) > 0 && much(4_500) < 1);
    assert.equal(much(4_700), 0);
    // they come round again, so that a craft far from the pad is among them too
    assert.ok(Math.abs((uniform(wisps.mesh, "uAt") as Vector3).x) < 5_000);
  });

  test("the glow of an entry is a shell round the hull, facing out", () => {
    const { hull, height, radius } = starship.ship;
    const glow = new EntryGlow(hull, height * 1.25);
    const { position, normal } = glow.mesh.geometry.attributes as { position: InstancedBufferAttribute; normal: InstancedBufferAttribute };
    const [p, n] = [new Vector3(), new Vector3()];
    let top = 0;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i);
      near(n.length(), 1, 1e-5, `normal ${i}`);
      assert.ok(n.x * p.x + n.z * p.z >= -1e-6, `normal ${i} points into the hull`);
      assert.ok(Math.hypot(p.x, p.z) <= radius + 1e-6);
      top = Math.max(top, p.y);
    }
    near(top, height, 1, "the shell's top");
    assert.equal(uniform(glow.mesh, "uTall"), hull.at(-1)![1]);
    glow.set(0.01, [0, -1, 0], 5);
    assert.equal(glow.mesh.visible, false, "too faint to see");
    glow.set(0.6, [0, -1, 0], 5);
    assert.equal(glow.mesh.visible, true);
    assert.deepEqual((uniform(glow.mesh, "uFrom") as Vector3).toArray(), [0, -1, 0]);
  });

  test("each of them gives back all it holds", () => {
    const parent = new Mesh();
    for (const one of [new Plume(), new Cloud(), new Wisps(), new EntryGlow(starship.ship.hull, 60), new Stars()]) {
      const mesh = "mesh" in one ? one.mesh : one.points;
      parent.add(mesh);
      const held: (BufferGeometry | Material)[] = [];
      mesh.traverse((node) => held.push((node as Mesh).geometry, (node as Mesh).material as Material));
      const told = letGo(held);
      one.dispose();
      assert.equal(told.count, told.all, one.constructor.name);
      assert.equal(mesh.parent, null, one.constructor.name);
    }
  });
});

describe("the way round the Earth", () => {
  test("is one line without a gap, at the craft's own heights, and a booster's starts where the stack parts", async () => {
    const path = await loadFlightPath("starship-flight-16");
    for (const vehicle of ["ship", "booster"] as const) {
      const way = new Way(path, vehicle, "#ffffff");
      const { a, b } = way.mesh.geometry.attributes as { a: InstancedBufferAttribute; b: InstancedBufferAttribute };
      assert.equal(way.mesh.geometry.instanceCount, a.count);
      for (let i = 0; i < a.count; i++) {
        if (i) for (const k of [0, 1, 2, 3]) assert.equal(a.getComponent(i, k), b.getComponent(i - 1, k), `a gap at ${i}`);
        assert.ok(b.getW(i) >= a.getW(i), `back in time at ${i}`);
        const height = craftAt(path, vehicle, a.getW(i), emptyState()).height / 1000;
        near(Math.hypot(a.getX(i), a.getY(i), a.getZ(i)) - height, 6_367, 12, `${vehicle} at ${a.getW(i)}`);
      }
      assert.equal(a.getW(0), Math.fround(vehicle === "ship" ? path.tracks.stack.t[0]! : path.tracks.booster!.t[0]!));
      way.set(300, 0.005, 800, 450, 2);
      assert.equal(way.mesh.visible, false);
      way.set(300, 0.8, 800, 450, 2);
      assert.equal(way.mesh.visible, true);
      assert.equal(uniform(way.mesh, "uNow"), 300);
      assert.ok((uniform(way.mesh, "uWide") as number) >= 2 * 2, "as wide on a screen with twice the dots");
      const told = letGo([way.mesh.geometry, way.mesh.material]);
      way.dispose();
      assert.equal(told.count, 2);
    }
  });

  test("a craft with no path of its own has no line", async () => {
    const path = await loadFlightPath("falcon-9-starlink-2019");
    const { booster: _, ...tracks } = path.tracks;
    const way = new Way({ ...path, tracks }, "booster", "#ffffff");
    assert.equal(way.mesh.geometry.instanceCount, 0);
  });
});

describe("the sky", () => {
  test("puts a picture in, lets the old one go, and knows which it has", () => {
    const sky = new Sky(false);
    const { uHas } = sky.uniforms;
    assert.deepEqual(uHas.value.toArray(), [0, 0, 0]);
    for (const [name, has] of [["uDay", [1, 0, 0]], ["uCloud", [1, 0, 1]], ["uNight", [1, 1, 1]], ["uNear", [1, 1, 1]]] as const) {
      const [before, texture] = [sky.uniforms[name].value, new Texture()];
      const told = letGo([before]);
      sky.picture(name, texture);
      assert.equal(told.count, 1, `${name}: the old picture is let go`);
      assert.equal(sky.uniforms[name].value, texture);
      assert.deepEqual(uHas.value.toArray(), has);
      // the reflections see the same picture
      assert.equal(sky.round.uniforms[name]!.value, texture);
    }
    const pictures = Object.values(sky.uniforms).map((one) => one.value).filter((one) => one instanceof Texture);
    assert.equal(pictures.length, 8);
    const told = letGo([...pictures, sky.screen.geometry, sky.screen.material, sky.round]);
    sky.dispose();
    assert.equal(told.count, told.all);
  });

  test("draws in fewer steps on a small screen, and leaves the Sun's disc out of the reflections", () => {
    const [full, light] = [new Sky(false), new Sky(true)];
    assert.ok(Number(light.screen.material.defines!.STEPS) < Number(full.screen.material.defines!.STEPS));
    assert.ok("LIGHT" in light.screen.material.defines! && !("LIGHT" in full.screen.material.defines!));
    assert.equal(full.uniforms.uDisc.value, 1);
    assert.equal(full.round.uniforms.uDisc!.value, 0);
    full.uniforms.uSun.value.set(0, 0, 1);
    assert.deepEqual(full.round.uniforms.uSun!.value.toArray(), [0, 0, 1], "one Sun for both");
    const air = full.uniforms.uAir.value as DataTexture;
    assert.deepEqual([air.image.width, air.image.height], [TABLE_ANGLES, TABLE_HEIGHTS]);
  });

  test("a picture of the Earth goes round it without a seam", () => {
    const texture = wrapEarth(new Texture(), 8);
    assert.notEqual(texture.wrapS, texture.wrapT);
    assert.equal(texture.anisotropy, 8);
    assert.equal(texture.colorSpace, "srgb");
  });
});

/** What three.js would send to the graphics card for a material. */
const compiled = (material: MeshStandardMaterial) => {
  const shader = { uniforms: { ...ShaderLib.standard.uniforms }, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader } as unknown as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  return shader;
};

describe("the craft", () => {
  const craft: [string, CraftDraw][] = [["Super Heavy", starship.booster], ["Starship", starship.ship], ["Falcon 9's first stage", falcon.booster], ["Falcon 9's upper stage", falcon.ship]];

  test("every material is made once, and one that is not known is steel", () => {
    const wardrobe = new Wardrobe(4, false);
    const steel = wardrobe.get("steel", true);
    assert.equal(wardrobe.get("steel", true), steel);
    assert.notEqual(wardrobe.get("steel", false), steel);
    assert.equal(wardrobe.get("no-such-thing", false).color.getHex(), wardrobe.get("steel", false).color.getHex());
    assert.ok(wardrobe.owns(steel));
    assert.equal(wardrobe.owns(new Mesh().material as unknown as MeshStandardMaterial), false);
    const told = letGo([steel, wardrobe.get("tile-hex", true, true)]);
    wardrobe.dispose();
    assert.equal(told.count, 2);
    assert.equal(wardrobe.owns(steel), false);
  });

  test("the air, the heat and the loss of a craft reach three.js's own shader", () => {
    for (const light of [false, true]) {
      const wardrobe = new Wardrobe(4, light);
      const [steel, tiles, others] = [wardrobe.get("dark", false), wardrobe.get("tile-hex", true, true), wardrobe.get("tile-hex", true)];
      for (const material of [steel, tiles, others]) {
        const { fragmentShader, uniforms } = compiled(material);
        assert.match(fragmentShader, /uLeft\) discard;/, `${material.name} does not fade when the craft is lost`);
        assert.match(fragmentShader, /outgoingLight = outgoingLight \* airLeft/, `${material.name} has no air in front of it`);
        assert.equal(uniforms.uThrough, wardrobe.haze.uThrough);
        assert.equal(uniforms.uLeft, wardrobe.loss.uLeft);
      }
      assert.match(compiled(tiles).fragmentShader, /totalEmissiveRadiance \+= vec3\(1\.0, 0\.2, 0\.035\) \* uHeat/);
      assert.equal(compiled(tiles).uniforms.uHeat, wardrobe.heat);
      assert.equal(compiled(others).uniforms.uHeat, undefined, "only a tiled hull glows");
      // three.js shares a program between materials that give the same key
      assert.equal(new Set([steel, tiles, others].map((one) => one.customProgramCacheKey())).size, 3);
    }
  });

  test.each(craft)("%s is as tall as the flight takes it to be", (_, draw) => {
    const wardrobe = new Wardrobe(4, false);
    const { group, movers } = drawn(draw.pieces, wardrobe, draw.tiled);
    const { min, max } = boxOf(group);
    near(max.y, draw.sheds?.height ?? draw.height, draw.height * 0.03, "the top");
    for (const pieces of draw.sheds?.pieces ?? []) near(boxOf(drawn(pieces, wardrobe, false).group).max.y, draw.height, draw.height * 0.03, "the top with its shells on");
    // a nozzle may stand down into what is under it
    assert.ok(min.y > -5 && min.y < 1, `the foot is at ${min.y}`);
    for (const { geometry } of meshesOf(group)) assert.ok(geometry.getAttribute("position").array.every(Number.isFinite));
    if (draw.folding) assert.ok(movers.length > 0);
  });

  test("Starship's flaps fold up on the way in and stand by its hull on the way up", async () => {
    const path = await loadFlightPath("starship-flight-16");
    const { group, movers } = drawn(starship.ship.pieces, new Wardrobe(4, false), true);
    const reach = (t: number) => {
      turnParts(movers, poseAt(path, "ship", craftAt(path, "ship", t, emptyState()), false));
      const { min, max } = boxOf(group);
      return Math.max(max.x, -min.x, max.z, -min.z);
    };
    const flip = path.events.find((one) => one.id === "flip")!.t;
    const [up, landing] = [reach(100), reach(flip + 6)];
    assert.ok(up > landing + 1, `flat out ${up}, folded ${landing}`);
    assert.equal(movers.length, 4);
    near(reach(100), up, 1e-9, "the same moment gives the same pose");
  });

  test("Falcon 9's legs lie along the hull, and stand wide and under it for the landing", async () => {
    const path = await loadFlightPath("falcon-9-starlink-2019");
    const end = path.tracks.booster!.t.at(-1)!;
    const wardrobe = new Wardrobe(4, false);
    const plain = drawn(falcon.booster.pieces, wardrobe);
    const paint = await painted("https://models.test/models/falcon-9-block-5-first-stage.glb", wardrobe);
    assert.ok(moves(paint, plain), "the painted stage has every part that moves");
    assert.equal(moves(plain, { ...paint, movers: [...paint.movers, { ...paint.movers[0]!, name: "wings" }] }), false);
    const feet: number[] = [];
    for (const [name, model] of [["drawn", plain], ["painted", paint]] as const) {
      const at = (t: number) => {
        turnParts(model.movers, poseAt(path, "booster", craftAt(path, "booster", t, emptyState()), true));
        return boxOf(model.group);
      };
      const [start, landed] = [at(60), at(end)];
      const wide = (box: Box3) => box.max.x - box.min.x;
      assert.ok(wide(start) < 7, `${name}: ${wide(start)} m wide on the way up`);
      assert.ok(wide(landed) > 15 && wide(landed) < 22, `${name}: ${wide(landed)} m wide on its legs`);
      assert.ok(landed.min.y < start.min.y - 0.3, `${name}: its feet are under its engines`);
      feet.push(landed.min.y);
    }
    near(feet[0]!, feet[1]!, 0.3, "both stand on the same deck");
  });

  test("a painted craft is dressed as the drawn one, and gives back its own pictures", async () => {
    const wardrobe = new Wardrobe(4, false);
    for (const [name, draw] of craft) {
      if (!draw.file) continue;
      const model = await painted(`https://models.test/models/${draw.file}`, wardrobe, draw.tiled);
      const { max } = boxOf(model.group);
      near(max.y, draw.height, draw.height * 0.03, name);
      const own = meshesOf(model.group).map((one) => one.material);
      for (const material of own) assert.match(compiled(material).fragmentShader, /airLeft/, `${name}: ${material.name}`);
      if (draw.tiled) assert.ok(own.some((one) => one.name === "tile-hex" && compiled(one).uniforms.uHeat === wardrobe.heat), "its tiles can glow");
      const shapes = letGo(meshesOf(model.group).map((one) => one.geometry));
      const mine = letGo(own.filter((one) => !wardrobe.owns(one)));
      const shared = letGo(own.filter((one) => wardrobe.owns(one)));
      drop(model.group, wardrobe);
      assert.equal(shapes.count, shapes.all);
      assert.equal(mine.count, mine.all);
      assert.equal(shared.count, 0, "the wardrobe's materials are still worn by others");
    }
  });
});

describe("the pads", () => {
  test("Starbase's arms are wide for a craft that leaves, and close on the hull of one that comes back", () => {
    const wardrobe = new Wardrobe(4, false);
    const tower = new LaunchTower(wardrobe);
    /** How near the arms come to the craft's axis, on each side of it. */
    const gap = (): number[] => {
      const arms = tower.group.children.at(-1)!;
      const { min, max } = boxOf(arms);
      return [1, -1].map((side) => {
        let least = Number.POSITIVE_INFINITY;
        for (let y = min.y; y < max.y; y += 0.25)
          for (const x of [-1, 0, 1]) least = Math.min(least, new Raycaster(new Vector3(x, y, 0), new Vector3(0, 0, side)).intersectObject(arms)[0]?.distance ?? least);
        return least;
      });
    };
    tower.set(0, 123);
    const wide = gap();
    tower.set(1, 123);
    const shut = gap();
    for (const side of [0, 1]) {
      assert.ok(shut[side]! >= starship.booster.radius - 0.05, `an arm goes ${starship.booster.radius - shut[side]!} m into the hull`);
      assert.ok(shut[side]! < starship.booster.radius + 1.5, `an arm stays ${shut[side]! - starship.booster.radius} m off the hull`);
      assert.ok(wide[side]! > shut[side]! + 2, `open ${wide[side]}, shut ${shut[side]}`);
    }
    // the rails go where they are told
    const arms = tower.group.children.at(-1)!;
    const before = arms.position.y;
    tower.set(1, 100);
    near(before - arms.position.y, 23, 1e-9);
    const told = letGo(meshesOf(tower.group).map((one) => one.geometry));
    tower.dispose();
    assert.equal(told.count, told.all);
  });

  test("the painted tower takes the plain one's place, and the other tower is a copy of it", async () => {
    const wardrobe = new Wardrobe(4, false);
    const tower = new LaunchTower(wardrobe);
    const plain = letGo(meshesOf(tower.group).map((one) => one.geometry));
    const tall = boxOf(tower.group).max.y;
    assert.equal(tower.painted, false);
    await tower.paint("https://models.test/models/");
    assert.equal(tower.painted, true);
    assert.equal(plain.count, plain.all, "the plain tower is let go");
    near(boxOf(tower.group).max.y, tall, 4, "as tall as the plain one");
    const [one, two] = [tower.twin(true), tower.twin(false)];
    assert.deepEqual([one.position.x, one.position.z], [...FROM_TOWER_1]);
    assert.deepEqual([two.position.x, two.position.z], [-FROM_TOWER_1[0], -FROM_TOWER_1[1]]);
    const shapes = new Set(meshesOf(tower.group).map((mesh) => mesh.geometry));
    for (const mesh of meshesOf(one)) assert.ok(shapes.has(mesh.geometry), "it shares its shapes");
  });

  test("a tower that is taken down while its paint is on the way keeps nothing of it", async () => {
    const wardrobe = new Wardrobe(4, false);
    const tower = new LaunchTower(wardrobe);
    const coming = tower.paint("https://models.test/models/");
    tower.dispose();
    await coming;
    assert.equal(tower.painted, false);
    assert.equal(meshesOf(tower.group).length, 0);
  });

  test("other rockets leave from a round stand that holds them at their engines' end", () => {
    const wardrobe = new Wardrobe(4, false);
    for (const top of [6, 9]) {
      const { min, max } = boxOf(stand(wardrobe, top));
      near(max.y, top + 0.5, 0.01, "its arms reach the hull");
      near(max.x, 62, 0.1);
      assert.ok(min.y < 0, "the apron goes into the ground");
    }
  });

  test("the drone ship floats with its deck where a stage lands, and its camera stands over it", () => {
    const { deck } = falcon.lands!;
    const ship = droneShip(new Wardrobe(4, false), falcon.lands!);
    const { min, max } = boxOf(ship);
    assert.ok(min.y < -1, "part of it is under water");
    assert.ok(deck > 3 && deck < max.y);
    const [x, y, z] = ON_DECK;
    assert.ok(x < max.x && x > min.x && z < max.z && z > min.z, "the camera is on board");
    assert.ok(y > 2);
    // where the stage stands it is flat, at that height
    for (const [across, along] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]] as const) {
      const [hit] = new Raycaster(new Vector3(across, 60, along), new Vector3(0, -1, 0)).intersectObject(ship);
      near(hit!.point.y, deck, 0.1, `the deck at ${across}, ${along}`);
    }
  });

  test("night dims only the tank farm, even when the rocket uses the same paint", () => {
    const wardrobe = new Wardrobe(4, false);
    const weather: { choice: WeatherChoice } = { choice: { sky: "clear", time: "night" } };
    const farm = tanks(wardrobe, weather);
    const white = meshesOf(farm).find((mesh) => mesh.material.name === "white")!;
    const { fragmentShader, uniforms: { uTankLight } } = compiled(white.material);
    assert.match(fragmentShader, /outgoingLight \*= uTankLight/);
    assert.equal(uTankLight!.value, 0.08);
    weather.choice = { sky: "clouds", time: "night" };
    assert.equal(uTankLight!.value, 0.08);
    assert.equal(compiled(wardrobe.get("white", white.geometry.hasAttribute("uv"))).uniforms.uTankLight, undefined);
    weather.choice = { sky: "clouds", time: "day" };
    assert.equal(uTankLight!.value, 1);
    drop(farm, wardrobe);
    wardrobe.dispose();
  });

  test("Starbase's tanks stand clear of both towers", () => {
    const farm = tanks(new Wardrobe(4, false));
    const p = new Vector3();
    let [least, tallest] = [Number.POSITIVE_INFINITY, 0];
    for (const mesh of meshesOf(farm)) {
      const position = mesh.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        tallest = Math.max(tallest, p.y);
        for (const [x, z] of [[0, 0], FROM_TOWER_1] as const) least = Math.min(least, Math.hypot(p.x - x, p.z - z));
      }
    }
    assert.ok(tallest > 5);
    assert.ok(least > 40, `a tank stands ${least} m from a pad`);
  });
});

describe("the ground", () => {
  const strokes = (texture: Texture) => (texture.image as unknown as PageCanvas).strokes;
  const named = (texture: Texture, name: string) => strokes(texture).filter(([one]) => one === name);

  test("a pad is found in the photographs of its own coast", async () => {
    for (const [id, name] of [["starship-flight-5", "starbase"], ["starship-flight-16", "starbase"], ["falcon-9-starlink-2019", "cape"], ["falcon-heavy-arabsat-6a", "cape"]] as const) {
      const { stack } = (await loadFlightPath(id)).tracks;
      const site = siteOf(stack.latitude[0]!, stack.longitude[0]!);
      assert.equal(site.name, name);
      // the map of the pad is cut out of the photograph, so all of it must be on it
      assert.ok(Math.max(...site.at.map(Math.abs)) + NEAR_REACH < SITE_REACH, `${id} is ${site.at} from the middle of its photograph`);
    }
    // and the pads on land that a booster comes back to
    for (const [latitude, longitude] of [[28.48583, -80.54444], [28.4878, -80.54668]] as const) assert.ok(Math.max(...siteOf(latitude, longitude).at.map(Math.abs)) < 0.84 * SITE_REACH);
    const [east, south] = siteOf(25.9961 - 0.01, -97.1544 + 0.01).at;
    near(east, 1_000, 5);
    near(south, 1_108, 1);
  });

  test("the map of the pad has roads and the flats until the photograph has come, and then the photograph", () => {
    const site = siteOf(25.9961, -97.1544);
    const [plain, over] = [padMap(site, 1024), padMap(site, 1024, {} as CanvasImageSource)];
    assert.equal(named(plain, "drawImage").length, 0);
    assert.ok(named(plain, "fillRect").length > 5);
    assert.equal(named(over, "fillRect").length, 0, "the flats would cover the photograph");
    const [, , x, y, wide, tall] = named(over, "drawImage")[0]!;
    assert.deepEqual([x, y, wide, tall], [-SITE_REACH - site.at[0], -SITE_REACH - site.at[1], 2 * SITE_REACH, 2 * SITE_REACH]);
    // both towers stand on hard ground, and the sheet reaches as far as the shader takes it to
    for (const map of [plain, over]) assert.deepEqual(named(map, "arc").map(([, x_, z]) => [x_, z]).slice(-2), [[0, 0], [...FROM_TOWER_1]]);
    assert.deepEqual(named(plain, "setTransform")[0]!.slice(1), [1024 / 2 / NEAR_REACH, 0, 0, 1024 / 2 / NEAR_REACH, 512, 512]);
  });

  test("a flight from the second pad has the map round that one, and the Cape has its own", () => {
    const second = padMap(siteOf(25.9969, -97.1577), 512);
    assert.deepEqual(named(second, "translate")[0], ["translate", -FROM_TOWER_1[0], -FROM_TOWER_1[1]]);
    const cape = siteOf(28.562, -80.5772);
    const [plain, over] = [padMap(cape, 512), padMap(cape, 512, {} as CanvasImageSource)];
    assert.equal(named(plain, "arc").length, 1);
    assert.equal(named(plain, "stroke").length, 0, "Starbase's roads are not at the Cape");
    assert.equal(named(plain, "fillRect").length, 1);
    assert.equal(named(over, "fillRect").length, 0);
    assert.equal(plain.flipY, false);
  });
});

test("a model that is not there is told, and the page's own pictures are not waited for", async () => {
  page.files = false;
  await expect(painted("https://models.test/models/none.glb", new Wardrobe(4, false))).rejects.toThrow();
  await until(() => page.fetched.some((url) => url.endsWith("none.glb")), "the request");
});
