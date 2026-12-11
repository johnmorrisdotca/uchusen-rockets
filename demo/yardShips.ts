// The three bay ships, from the same build the viewer plays, standing in the yard at true size.
import { Group, Mesh, Vector3, type Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { build } from "../src/build/index.ts";
import { buildOf, playFrame, type PlayStep } from "../src/buildPlay.ts";
import { ROCKETS } from "../src/index.ts";
import { SwarmRig, type SwarmPose } from "../src/element/swarm.ts";
import type { PartMesh } from "../src/model/pieces.ts";
import { berthRing, carries, grounded, swarmCount, swarmJobs } from "../src/swarm.ts";

export type BayId = "hall" | "spine" | "dock";

/** The ships the yard can build, and the bay each one stands in until a choice says otherwise. */
export const BUILDABLE: { rocket: string; variant: string; bay: BayId }[] = [
  { rocket: "fleet-kaminari", variant: "fleet-kaminari", bay: "hall" },
  { rocket: "fleet-ship-03", variant: "miyamoto", bay: "spine" },
  { rocket: "fleet-ship-01", variant: "hanabusa", bay: "dock" },
];

const SPECS: { id: BayId; rocket: string; variant: string; at: readonly [number, number, number]; rest: number }[] = [
  { id: "hall", rocket: "fleet-kaminari", variant: "fleet-kaminari", at: [0, 160, 0], rest: 0.45 },
  { id: "spine", rocket: "fleet-ship-03", variant: "miyamoto", at: [760, 180, 0], rest: 1 },
  { id: "dock", rocket: "fleet-ship-01", variant: "hanabusa", at: [1520, 180, 20], rest: 1 },
];

interface Bay {
  id: BayId;
  variant: string;
  label: string;
  rest: number;
  steps: readonly PlayStep[];
  slots: Map<string, Group>;
  places: Map<string, [number, number, number]>;
  boxes: Map<string, { min: [number, number, number]; max: [number, number, number] }>;
  swarm: SwarmRig;
  scale: number;
  length: [number, number];
  group: Group;
}

/** Builds the three ships once and parents them on `root`. `addMesh` is the yard's own mesh builder. */
export function mountBays(root: Object3D, addMesh: (mesh: PartMesh, parent: Group) => void, wake: () => void): {
  paint: (active: BayId | null, at: number, reduced: boolean, age?: number) => [number, number, number] | null;
  step: (id: BayId, age: number) => void;
  steps: (id: BayId) => readonly PlayStep[];
  rest: (id: BayId) => number;
  variant: (id: BayId) => string;
  name: (id: BayId) => string;
  frame: (id: BayId) => { at: [number, number, number]; span: number } | null;
  place: (id: BayId, rocket: string, variant: string) => boolean;
} {
  const bays = SPECS.map((spec): Bay => {
    const made = build({ rocket: spec.rocket, variant: spec.variant }, { detail: "coarse" });
    const group = new Group();
    group.position.set(spec.at[0], spec.at[1], spec.at[2]);
    const slots = new Map<string, Group>();
    const places = new Map<string, [number, number, number]>();
    const boxes = new Map<string, { min: [number, number, number]; max: [number, number, number] }>();
    for (const place of made.placesOf("together")) places.set(place.slot, [...place.at]);
    let longest = 1;
    const ys: number[] = [];
    for (const part of made.parts) {
      const at = places.get(part.slot) ?? [0, 0, 0];
      const slot = new Group();
      slot.position.set(at[0], at[1], at[2]);
      addMesh(part.mesh, slot);
      group.add(slot);
      slots.set(part.slot, slot);
      boxes.set(part.slot, { min: [...part.bounds.min], max: [...part.bounds.max] });
      ys.push(at[1]);
      const span = Math.max(part.bounds.max[0] - part.bounds.min[0], part.bounds.max[1] - part.bounds.min[1], part.bounds.max[2] - part.bounds.min[2]);
      longest = Math.max(longest, span);
    }
    root.add(group);
    return {
      id: spec.id,
      variant: spec.variant,
      label: ROCKETS[spec.rocket]?.name ?? spec.variant,
      rest: spec.rest,
      steps: buildOf(spec.variant) ?? [],
      slots,
      places,
      boxes,
      swarm: new SwarmRig(group, (file) => new GLTFLoader().loadAsync(new URL(`assets/models/${file}`, document.baseURI).href).then((gltf) => gltf.scene), wake),
      scale: Math.min(16, Math.max(1, longest / 50)),
      length: [Math.min(...ys), Math.max(...ys)],
      group,
    };
  });

  const world = new Vector3();
  const roam = (point: readonly [number, number, number], age: number, index: number, reach: number): [number, number, number] => {
    if (reach === 0) return [point[0], point[1], point[2]];
    const lap = age * 0.9 + index * 0.7;
    return [point[0] + Math.cos(lap) * reach, point[1] + Math.sin(age * 1.4 + index) * reach * 0.35, point[2] + Math.sin(lap) * reach];
  };

  const paint = (active: BayId | null, at: number, reduced: boolean, age = 0): [number, number, number] | null => {
    let lead: [number, number, number] | null = null;
    for (const bay of bays) {
      const here = active === bay.id ? at : bay.rest;
      const frame = playFrame(bay.steps, here);
      for (const [slot, group] of bay.slots) {
        const step = bay.steps.find((one) => one.slot === slot);
        if (!step) {
          group.visible = here >= 0.999;
          continue;
        }
        const seated = grounded(step.slot, frame.done);
        group.visible = seated && (frame.done.includes(step.slot) || frame.going.includes(step.slot));
      }
      const shown = [...bay.places.entries()].filter(([slot]) => bay.slots.get(slot)?.visible);
      const dock: [number, number, number] = shown.length === 0 ? [40, 0, 0] : [Math.max(...shown.map(([, place]) => place[0])) + 40, shown.reduce((sum, [, place]) => sum + place[1], 0) / shown.length, 0];
      const count = swarmCount(bay.variant) ?? (bay.steps.length > 0 ? 6 : 0);
      const working = active === bay.id;
      const open = frame.going.filter((slot) => grounded(slot, frame.done));
      const jobs = working && open.length > 0 ? swarmJobs(bay.steps.filter((step) => !frame.going.includes(step.slot) || open.includes(step.slot)), count, here) : [];
      const span = Math.max(1, bay.length[1] - bay.length[0]);
      const reach = working && !reduced ? Math.max(36, span * 0.1) : 0;
      const midY = (bay.length[0] + bay.length[1]) / 2;
      let nearest = Number.POSITIVE_INFINITY;
      const poses: SwarmPose[] = carries(jobs, here, bay.steps, (slot) => bay.places.get(slot), dock, bay.length).map((pose, index) => {
        const box = bay.boxes.get(pose.slot);
        const where = roam(pose.where, age, index, reach);
        if (working) {
          const away = where[0] * where[0] + (where[1] - midY) * (where[1] - midY) + where[2] * where[2];
          if (away < nearest) {
            nearest = away;
            bay.group.updateWorldMatrix(true, false);
            world.set(where[0], where[1], where[2]).applyMatrix4(bay.group.matrixWorld);
            lead = [world.x, world.y, world.z];
          }
        }
        return {
          where,
          part: pose.part,
          weld: pose.duty === "work",
          duty: pose.duty,
          rank: pose.rank,
          skin: box
            ? { min: [pose.part[0] + box.min[0], pose.part[1] + box.min[1], pose.part[2] + box.min[2]], max: [pose.part[0] + box.max[0], pose.part[1] + box.max[1], pose.part[2] + box.max[2]] }
            : undefined,
        };
      });
      const berths = (jobs.length ? [] : berthRing(count, dock)).map((point, index) => roam(point, age, index, reach));
      if (working && lead === null) {
        bay.group.updateWorldMatrix(true, false);
        for (const where of berths) {
          const away = where[0] * where[0] + (where[1] - midY) * (where[1] - midY) + where[2] * where[2];
          if (away < nearest) {
            nearest = away;
            world.set(where[0], where[1], where[2]).applyMatrix4(bay.group.matrixWorld);
            lead = [world.x, world.y, world.z];
          }
        }
      }
      bay.swarm.show(poses, berths, dock, reduced || !working, bay.scale);
    }
    return lead;
  };

  return {
    paint,
    step: (id, age) => {
      bays.find((bay) => bay.id === id)?.swarm.step(age);
    },
    steps: (id) => bays.find((bay) => bay.id === id)?.steps ?? [],
    rest: (id) => bays.find((bay) => bay.id === id)?.rest ?? 0,
    variant: (id) => bays.find((bay) => bay.id === id)?.variant ?? "",
    name: (id) => bays.find((bay) => bay.id === id)?.label ?? "",
    frame: (id) => {
      const bay = bays.find((one) => one.id === id);
      if (!bay) return null;
      const mid = (bay.length[0] + bay.length[1]) / 2;
      const span = Math.max(80, bay.length[1] - bay.length[0]);
      return { at: [bay.group.position.x, bay.group.position.y + mid, bay.group.position.z], span };
    },
    place: (id: BayId, rocket: string, variant: string): boolean => {
      const bay = bays.find((one) => one.id === id);
      if (!bay) return false;
      let made: ReturnType<typeof build>;
      try {
        made = build({ rocket, variant }, { detail: "coarse" });
      } catch {
        return false;
      }
      if (made.parts.length === 0) return false;
      const known = buildOf(variant);
      const risen = [...made.parts].sort((a, b) => (made.placesOf("together").find((place) => place.slot === a.slot)?.at[1] ?? 0) - (made.placesOf("together").find((place) => place.slot === b.slot)?.at[1] ?? 0));
      const steps = known?.length ? known : risen.map((part, index) => ({ slot: part.slot, start: index * 2, days: 2 }));
      for (const slot of bay.slots.values()) {
        slot.traverse((node) => {
          if (!(node instanceof Mesh)) return;
          node.geometry.dispose();
          const material = node.material;
          if (Array.isArray(material)) for (const one of material) one.dispose();
          else material.dispose();
        });
        slot.removeFromParent();
      }
      bay.slots.clear();
      bay.places.clear();
      bay.boxes.clear();
      for (const place of made.placesOf("together")) bay.places.set(place.slot, [...place.at]);
      let longest = 1;
      const ys: number[] = [];
      for (const part of made.parts) {
        const at = bay.places.get(part.slot) ?? [0, 0, 0];
        const slot = new Group();
        slot.position.set(at[0], at[1], at[2]);
        addMesh(part.mesh, slot);
        bay.group.add(slot);
        bay.slots.set(part.slot, slot);
        bay.boxes.set(part.slot, { min: [...part.bounds.min], max: [...part.bounds.max] });
        ys.push(at[1]);
        const span = Math.max(part.bounds.max[0] - part.bounds.min[0], part.bounds.max[1] - part.bounds.min[1], part.bounds.max[2] - part.bounds.min[2]);
        longest = Math.max(longest, span);
      }
      bay.variant = variant;
      bay.label = ROCKETS[rocket]?.name ?? variant;
      bay.steps = steps;
      bay.rest = 0;
      bay.scale = Math.min(16, Math.max(1, longest / 50));
      bay.length = [Math.min(...ys), Math.max(...ys)];
      return true;
    },
  };
}
