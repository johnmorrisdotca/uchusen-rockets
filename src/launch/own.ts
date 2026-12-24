// The rocket that a reader built from parts, as one that can be flown: its stages by their figures, the boosters beside it, and what it carries. It loads only when such a rocket is asked for. Pure.
import type { Figure } from "../data/types.ts";
import { check, type Description, type SlotPart } from "../fit.ts";
import { partEntry } from "../model/registry.ts";
import { placesFor } from "../layout.ts";
import { loadsOf } from "./plan.ts";
import { LAUNCH_ROCKETS, type LaunchRocket, type Sides, type Stage } from "./rockets.ts";
import { FAIRING_SHEET, LATER, RING_SHEET, STAGES, TOPS, UNFLOWN } from "./stages.ts";

/** A part of the rocket where it stands: metres from the foot of the first stage. */
export interface Placed extends SlotPart {
  at: readonly [x: number, y: number, z: number];
}

/** A stage with all that leaves with it, or the boosters of one kind, or what rides on top. */
export interface Built {
  rocket: LaunchRocket;
  /** The name of what was built, and whether that ever flew so. */
  label: string;
  /** Kilograms on top that the reader chose, or this package for the reader. */
  load: number;
  custom: boolean;
  /** For each stage its parts, the stage itself first. The last one has all that it carries. */
  stacks: readonly (readonly Placed[])[];
  sides: readonly (readonly Placed[])[];
}

/** Why it cannot be flown: its parts do not fit, a stage has no published figures, its stages are one shape here, or one stage alone does not reach orbit. */
export interface Refused {
  why: "fit" | "figures" | "shape" | "single";
  /** The part without figures. */
  part?: string;
}

/** The Falcon Heavy's middle is one part with its upper stage and fairing here. It is flown, and drawn, as the three parts of the Falcon 9 that they are close to. */
const OPENS: Readonly<Record<string, readonly (readonly [part: string, figures: string])[]>> = {
  "falcon-heavy-falcon-heavy-centre": [["falcon-9-block-5-first-stage", "falcon-heavy-falcon-heavy-core"], ["falcon-9-block-5-second-stage", "falcon-heavy-falcon-heavy-upper"], ["falcon-9-block-5-fairing", "falcon-heavy-falcon-heavy-shells"]],
};
const BURNS = /^(booster|ship|(first|second|third|fourth|fifth)-stage)$/;
const BESIDE = /^(solid-booster|liquid-booster|first-stage)$/;
/** Sideways the hull's outline fills about this much of its height times its width. */
const FILLS = 0.85;
/** Seconds between two stages. Only the Falcon 9's 8 are published: most of the others light sooner. */
const COASTS = 4;

const sheet = (part: SlotPart["part"], each: number, about: string): Figure => ({ value: Math.round(Math.PI * part.diameter * part.height * each), source: null, estimate: true, derivation: about });
const topOf = (id: string, part: SlotPart["part"]): { mass: Figure; leaves?: true } => TOPS[id] ?? (part.kind === "fairing" ? { mass: sheet(part, FAIRING_SHEET, "By its size, from the Falcon 9's and the Atlas V's fairings."), leaves: true } : { mass: sheet(part, RING_SHEET, "By its size, from the Atlas V's ring between its stages.") });

/** The boosters' figures are kept once for all that stand beside a rocket. */
const sideId = (id: string): string => id.replace(/-(booster-\d|(side|srb)-[a-z]+)$/, "-side");

/** The rocket that a description makes, with so many kilograms on top. */
export function builtOf(description: Description, payload: number | null = null): Built | Refused {
  const report = check(description);
  if (!report.ok || !report.variant) return { why: "fit" };
  const why = UNFLOWN[report.variant.rocket];
  if (why) return { why };
  const figures = new Map<string, string>();
  const parts: SlotPart[] = report.parts.flatMap((one) => OPENS[one.part.id]?.map(([id, of], i) => {
    figures.set(`${one.slot}-${i}`, of);
    return { slot: `${one.slot}-${i}`, part: partEntry(id)!.record };
  }) ?? [one]);
  const idOf = ({ slot, part }: SlotPart): string => figures.get(slot) ?? part.id;
  const places = placesFor(parts, "together", ({ diameter }) => diameter / 2);
  const placed = parts.map((one, i): Placed => ({ ...one, at: places[i]!.at }));

  const stacks: Placed[][] = [];
  const stages: Stage[] = [];
  const beside = new Map<string, Placed[]>();
  const rings: Placed[] = [];
  for (const one of placed) {
    const { part } = one;
    const id = idOf(one);
    if (part.strapOn) {
      if (!BESIDE.test(part.kind)) {
        // an escape tower or a capsule that is placed rather than stacked is carried
        if (part.kind === "orbiter" || part.kind === "tank" || part.kind === "payload") return { why: "shape" };
        stacks.at(-1)?.push(one);
        continue;
      }
      const key = sideId(id);
      if (!STAGES[key]) return { why: "figures", part: part.name };
      beside.set(key, [...(beside.get(key) ?? []), one]);
    } else if (BURNS.test(part.kind)) {
      const stage = STAGES[id];
      if (!stage) return { why: "figures", part: part.name };
      stages.push(stage);
      stacks.push([one]);
    } else if (stacks.length) stacks.at(-1)!.push(one);
    else rings.push(one);
  }
  if (rings.length) return { why: "shape" };
  if (stages.length < 2) return { why: "single" };

  // what stands between two stages leaves with the one under it
  const whole = stages.slice(0, -1).map((stage, i): Stage => {
    const between = stacks[i]!.slice(1).map((one) => topOf(idOf(one), one.part).mass);
    if (!between.length) return stage;
    return { ...stage, empty: { ...stage.empty, value: between.reduce((sum, { value }) => sum + value!, stage.empty.value!), estimate: true, derivation: "With the ring over it, whose mass goes by its size." } };
  });
  const [first, second, ...more] = [...whole, stages.at(-1)!] as unknown as [Stage, Stage, ...Stage[]];
  const tops = stacks.at(-1)!.slice(1).map((one) => topOf(idOf(one), one.part));
  const sum = (some: typeof tops): Figure => ({ value: some.reduce((all, { mass }) => all + mass.value!, 0), source: some[0]?.mass.source ?? null, ...(some.some(({ mass }) => mass.estimate) ? { estimate: true, derivation: some.flatMap(({ mass }) => mass.derivation ?? []).join(" ") } : {}) });
  const ships = sum(tops.filter(({ leaves }) => !leaves));
  const sides = [...beside].flatMap(([key, all]): { group: Sides; parts: Placed[] }[] => {
    const later = LATER[key];
    const now = all.length - (later?.count ?? 0);
    const group = (some: Placed[], lights: number) => ({ group: { stage: STAGES[key]!, count: some.length, lights }, parts: some });
    return [group(all.slice(0, now), 0), ...(later ? [group(all.slice(now), later.at)] : [])];
  });
  const wide = Math.max(...stacks.flat().map(({ part }) => part.diameter));
  const flank = FILLS * stacks.flat().reduce((all, { part }) => all + part.height * part.diameter, 0);
  const front = (Math.PI / 4) * (wide ** 2 + [...beside.values()].flat().reduce((all, { part }) => all + part.diameter ** 2, 0));
  const [model] = LAUNCH_ROCKETS;
  const rocket: LaunchRocket = {
    id: JSON.stringify(description),
    flight: model.flight,
    own: true,
    first,
    second,
    ...(more.length ? { more } : {}),
    ...(sides.length ? { sides: sides.map(({ group }) => group) } : {}),
    fairing: sum(tops.filter(({ leaves }) => leaves)),
    payload: ships,
    coasts: { value: COASTS, source: null, note: "This package's own choice." },
    body: { front, side: 2 * front, flank },
    limits: model.limits,
    bare: model.bare,
    heading: model.heading,
    orbit: model.orbit,
  };
  const carried = payload ?? (ships.value! > 0 ? 0 : (loadsOf(rocket).best ?? 0));
  return { rocket: { ...rocket, payload: { ...ships, value: ships.value! + carried } }, label: report.label, load: carried, custom: report.custom, stacks, sides: sides.map((one) => one.parts) };
}
