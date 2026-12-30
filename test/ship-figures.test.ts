// The figures of the SPX fleet: they keep momentum and energy, the masses add up, the tanks hold the propellant, every ship's panel has the same rows, and the journey flies the same numbers.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { WAKUSEI_SOURCE as S } from "../demo/journey-bodies.ts";
import { type Figures, fullMassT, jetPowerFor, MARS_M, ratedG, exampleTrip, topSpeed, withFigures } from "../src/model/fleet/figures.ts";
import { BARREL, MASS as ROMURUSU, MASS_ARIAKE } from "../src/model/fleet/ship-03/dims.ts";
import { FIGURES as ROMURUSU_FIGURES } from "../src/model/fleet/ship-03/performance.ts";
import { FIGURES as HANABUSA, MASS as HANABUSA_MASS } from "../src/model/fleet/ship-01/performance.ts";
import { FIGURES as PARASOL } from "../src/model/fleet/ship-parasol/performance.ts";
import { BAYS as PARASOL_BAYS } from "../src/model/fleet/ship-parasol/spine.ts";
import { figuresOf, SPECS } from "../src/model/fleet/kaminari-concepts/specs.ts";
import { PROPELLANT_T_PER_M3, tankVolumeM3 } from "../src/model/fleet/kaminari-concepts/dims.ts";
import { COUNTS, figures, PROPELLANT_T, shipDryT, stationDryT, TANK_M3, UNIT_T } from "../src/model/fleet/ship-kyotori/performance.ts";
import { TANKS } from "../src/model/fleet/ship-kyotori/dims.ts";
import { BAYS } from "../src/model/fleet/ship-kyotori/station.ts";
import { KYOTORI_PARTS } from "../src/model/fleet/ship-kyotori/variants.ts";
import { KIT } from "../src/model/fleet/modules.ts";
import { boundsOf, meshOf, type Lathe } from "../src/model/pieces.ts";
import { partEntry, partIdOf, ROCKETS, variantOf } from "../src/index.ts";
import { ATC, BUILT } from "../src/model/fleet/craft/index.ts";
import { craftFigures, TUG_TANKS } from "../src/model/fleet/craft/performance.ts";
import { TUG } from "../src/model/fleet/craft/tug.ts";
import { C, craftOf, flipAndBurn, G0, LY_M, planTrip, PROXIMA_LY, type ContinuousCraft } from "../src/journey/index.ts";

const near = (a: number, b: number, tolerance: number, what: string) => assert.ok(Math.abs(a - b) <= tolerance, `${what}: ${a} against ${b}`);
const NOW = Date.UTC(2026, 10, 4);

const SHIPS: readonly (readonly [craft: string, figures: Figures, rocket: string, variant: string])[] = [
  ["hanabusa", HANABUSA, "fleet-ship-01", "hanabusa"],
  ["kaminari-quiver", figuresOf(SPECS.a), "fleet-kaminari", "fleet-kaminari"],
  ["emiake", figuresOf(SPECS.b), "fleet-emiake", "fleet-emiake"],
  ["romaryu", figuresOf(SPECS.c), "fleet-romaryu", "fleet-romaryu"],
  ["miyamoto", ROMURUSU_FIGURES.miyamoto, "fleet-ship-03", "miyamoto"],
  ["ariake", ROMURUSU_FIGURES.ariake, "fleet-ship-ariake", "ariake"],
  ["kyotori", figures("pair"), "fleet-kyotori", "kyotori"],
  ["parasol", PARASOL, "fleet-parasol", "parasol"],
];
const ROWS = ["Dry mass", "Propellant", "Full mass", "Cargo", "Main thrust", "Exhaust speed", "Specific impulse", "Jet power", "Propellant flow", "Acceleration", "Acceleration, tanks empty", "Delta-v, all propellant", "Top speed", "Range", "Burn time", "Earth to Mars", "Earth to Proxima Centauri"];

test("thrust is the propellant flow times the exhaust speed, with the relativistic factor, and the jet power is that flow's kinetic energy", () => {
  for (const [id, f] of SHIPS) {
    const ve = f.exhaustOfC * C;
    const gamma = 1 / Math.sqrt(1 - f.exhaustOfC ** 2);
    const flow = f.thrustN / (gamma * ve);
    if (id === "kaminari-quiver" || id === "emiake" || id === "romaryu") {
      // the concepts keep their own rule, which is the classical half F v
      near(f.jetPowerW / (0.5 * f.thrustN * ve), 1, 1e-6, `${id}: jet power`);
    } else {
      near(f.jetPowerW / (flow * (gamma - 1) * C * C), 1, 1e-9, `${id}: jet power`);
      near(jetPowerFor(f.thrustN, f.exhaustOfC) / f.jetPowerW, 1, 1e-9, id);
    }
  }
});

test("the masses add up to what each design states, and the dry mass of Kyotori to its parts", () => {
  near(fullMassT(HANABUSA), HANABUSA_MASS.full, 1e-9, "Hanabusa");
  near(fullMassT(PARASOL), 108000, 1e-9, "Parasol");
  near(fullMassT(ROMURUSU_FIGURES.miyamoto), ROMURUSU.full, 1e-9, "Miyamoto");
  near(fullMassT(ROMURUSU_FIGURES.ariake), MASS_ARIAKE.full, 1e-9, "Ariake");
  for (const spec of Object.values(SPECS)) near(fullMassT(figuresOf(spec)), spec.fullT, 1e-6, spec.id);
  near(figures("a").dryT, shipDryT("a"), 1, "ship A alone");
  near(figures("pair").dryT, stationDryT() + shipDryT("a") + shipDryT("b"), 1, "the station with two ships");
  near(figures("four").dryT, stationDryT() + (["a", "b", "c", "d"] as const).reduce((sum, id) => sum + shipDryT(id, 2), 0), 1, "the station with four");
  assert.equal(figures("four").thrustN, figures("a").thrustN * 4);
  // the kit's modules are weighed as the kit weighs them
  for (const [id, mass] of Object.entries(UNIT_T)) if (id in KIT) assert.equal(mass, KIT[id]!.mass, id);
  assert.equal(COUNTS.dockBays, BAYS.length);
});

test("the tanks hold the propellant", () => {
  // Kyotori's are the seven that are drawn: three long and four short
  const drawn = KYOTORI_PARTS.find((part) => part.id === "k-tanks")!.pieces().filter((piece): piece is Lathe => piece.kind === "lathe" && piece.material === "hull-white" && piece.body === true);
  assert.equal(drawn.length, TANKS[0].count + TANKS[1].count);
  const sizes = drawn.map((tank) => { const b = boundsOf(meshOf([tank])); return [Math.round(((b.max[0] - b.min[0]) / 2) * 10) / 10, Math.round(b.max[1] - b.min[1])].join(" x "); });
  for (const tank of TANKS) assert.equal(sizes.filter((size) => size === `${tank.r} x ${tank.length}`).length, tank.count, `${tank.r} m tanks`);
  near(PROPELLANT_T, TANK_M3 * PROPELLANT_T_PER_M3, 0.5, "Kyotori");
  const tanks = partEntry(partIdOf("fleet-parasol", "parasol", "parasol-tanks"))!.pieces()
    .filter((piece): piece is Lathe => piece.kind === "lathe" && piece.body === true && piece.material === "hull-white");
  assert.equal(tanks.length, 2 * PARASOL_BAYS);
  let volume = 0;
  for (const { profile } of tanks) {
    for (let i = 1; i < profile.length; i++) {
      const [r, y] = profile[i - 1];
      const [s, top] = profile[i];
      volume += Math.PI * (top - y) * (r * r + r * s + s * s) / 3;
    }
  }
  assert.ok(volume * PROPELLANT_T_PER_M3 >= PARASOL.propellantT, "Parasol's twenty tanks");
  for (const spec of Object.values(SPECS)) assert.ok(spec.propellantT <= spec.tanks * spec.tankM3 * PROPELLANT_T_PER_M3 + 0.5, spec.id);
  assert.ok(4 * tankVolumeM3(BARREL.r, BARREL.length) * PROPELLANT_T_PER_M3 >= ROMURUSU.propellant, "Miyamoto's four barrels");
});

test("every ship's panel has the same rows, and keeps the ones it had", () => {
  for (const [id, , rocket, variant] of SHIPS) {
    const names = variantOf(rocket, variant)!.inspector!.spec.map(([name]) => name);
    for (const row of ROWS) assert.equal(names.filter((name) => name === row).length, 1, `${id}: ${row}`);
  }
  const panel = Object.fromEntries(variantOf("fleet-parasol", "parasol")!.inspector!.spec);
  assert.match(panel["Propellant flow"], /^0\.0917 kg\/s /);
  assert.match(panel["Burn time"], /^24\.2 years at full thrust /);
  assert.deepEqual(withFigures([{ name: "Dry mass", value: "as stated" }], HANABUSA).filter((row) => row.name === "Dry mass"), [{ name: "Dry mass", value: "as stated" }]);
});

test("delta-v is the rocket equation on the mass ratio, and the top speed is what the usable propellant or the shield allows", () => {
  for (const [id, f] of SHIPS) {
    const delta = f.exhaustOfC * Math.log(fullMassT(f) / (fullMassT(f) - f.propellantT));
    const [, value] = variantOf(SHIPS.find((ship) => ship[0] === id)![2], SHIPS.find((ship) => ship[0] === id)![3])!.inspector!.spec.find(([name]) => name === "Delta-v, all propellant")!;
    assert.ok(value.startsWith(`${delta.toFixed(2)} c`), `${id}: ${value}`);
    const usable = fullMassT(f) / (fullMassT(f) - f.propellantT + f.reserveT);
    near(topSpeed(f), Math.min(Math.tanh((f.exhaustOfC * Math.log(usable)) / 2), f.shieldOfC ?? 1), 1e-12, id);
  }
});

test("the journey flies every ship on the figures its panel prints", () => {
  for (const [id, f, rocket, variant] of SHIPS) {
    const craft = craftOf(id) as ContinuousCraft;
    assert.equal(craft.rocket, rocket, id);
    assert.equal(craft.variant, variant, id);
    assert.ok(ROCKETS[rocket], rocket);
    assert.equal(craft.g.value, ratedG(f), id);
    assert.equal(craft.exhaustOfC.value, f.exhaustOfC, id);
    near(craft.dryT.value + (craft.payloadT?.value ?? 0) + craft.propellantT.value, fullMassT(f), 1e-6, `${id}: full mass`);
    assert.equal(craft.reserveT?.value ?? 0, f.reserveT, id);
    const trip = planTrip(S, craft, "earth", "mars", NOW);
    assert.equal(trip.verdict.level, "ok", `${id}: ${trip.verdict.line}`);
    assert.equal(trip.propellantCarriedT, f.propellantT - f.reserveT, id);
    near(trip.propellantUsedT!, fullMassT(f) * (1 - 1 / trip.massRatio!), 1e-6, `${id}: fuel`);
    near(trip.frameS, flipAndBurn(trip.pathKm * 1000, craft.g.value * G0, craft.flipS.value).frameSeconds, 1, `${id}: time`);
    assert.equal(trip.payload.kg, f.payloadT ? f.payloadT * 1000 : null, id);
  }
});

test("a trip too long for the tanks is flown with a coast, and the panel says so", () => {
  for (const [id, f, rocket, variant] of SHIPS) {
    const proxima = exampleTrip(f, PROXIMA_LY * LY_M);
    const [, value] = variantOf(rocket, variant)!.inspector!.spec.find(([name]) => name === "Earth to Proxima Centauri")!;
    assert.equal(value.startsWith("cannot burn all the way"), !proxima.burnsAllTheWay, `${id}: ${value}`);
    if (!proxima.burnsAllTheWay) assert.ok(proxima.neededT > f.propellantT - f.reserveT || (f.shieldOfC ?? 1) < 1, id);
    assert.ok(proxima.peakOfC <= topSpeed(f) + 1e-9, `${id}: never faster than its top speed`);
    assert.ok(exampleTrip(f, MARS_M).burnsAllTheWay, `${id}: Mars`);
  }
  // the journey refuses the same way, through the verdict it already has
  const short = craftOf("kyotori") as ContinuousCraft;
  const refused = planTrip(S, { ...short, propellantT: { ...short.propellantT, value: short.reserveT!.value + 10 } }, "earth", "neptune", NOW);
  assert.equal(refused.verdict.level, "cannot");
  assert.match(refused.verdict.line, /the ship can spend 10 t\.$/);
});

test("the figures page prints the figures the code works out", () => {
  const page = readFileSync("docs/fleet/figures.md", "utf8");
  for (const [id, , rocket, variant] of SHIPS) {
    const spec = Object.fromEntries(variantOf(rocket, variant)!.inspector!.spec);
    for (const name of ["Full mass", "Main thrust", "Top speed", "Jet power"]) {
      const number = spec[name]!.split(" (")[0]!.split(" at ")[0]!;
      assert.ok(page.includes(number), `${id}: ${name} ${number}`);
    }
    if (id === "parasol") {
      const mars = spec["Earth to Mars"].split(" on board")[0];
      assert.ok(page.split("\n").some((row) => row.startsWith("| Parasol ") && row.includes(`| ${mars} |`)));
    }
  }
});

test("the small craft keep momentum and energy, their mass ratio gives their delta-v, and the panel prints it", () => {
  assert.equal(TUG_TANKS.r, TUG.tank);
  for (const id of BUILT) {
    const f = craftFigures(id, ATC[id]!.envelope);
    near(f.thrustN, f.flowKgS * f.exhaustMs, 1e-9, `${id}: thrust`);
    near(f.jetPowerW, 0.5 * f.flowKgS * f.exhaustMs ** 2, 1e-3, `${id}: power`);
    near(f.fullT, f.dryT + f.propellantT, 1e-9, `${id}: mass`);
    near(f.deltaVMs, f.exhaustMs * Math.log(f.fullT / f.dryT), 1e-9, `${id}: delta-v`);
    assert.ok(f.dryT > 0 && f.accelerationG > 0 && f.emptyAccelerationG > f.accelerationG, id);
    const spec = Object.fromEntries(variantOf("fleet-atc", id)!.inspector!.spec);
    assert.ok(spec["Delta-v, all propellant"] && spec["Main thrust"] && spec["Dry mass"], id);
  }
});
