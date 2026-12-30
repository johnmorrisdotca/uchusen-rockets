import { cub, place, rod } from "../detail.ts";
import type { Inset } from "../insets.ts";
import { mnThruster } from "../ship-01/drive.ts";
import { pod } from "./spine.ts";

export const HINGE: Inset = {
  id: "parasol-hinge",
  name: "Radiator hinge / 放熱板の蝶番",
  note: "A joint between two leaves. The pin stands off the faces so the leaves can fold flat.",
  parts: [
    { n: 1, name: "Pin", does: "Carries the turning leaf.", size: [0.64, 6, 0.64], at: [0, 0, 0], pieces: () => [rod("hull-grey", [0, 0, 0], [0, 6, 0], 0.32, 16)] },
    { n: 2, name: "Bearing", does: "Turns on the pin.", size: [1.06, 2.4, 1.06], at: [0, 0, 0], pieces: () => [rod("hull-orange", [0, 0, 0], [0, 2.4, 0], 0.53, 16)] },
    { n: 3, name: "Keeper", does: "Retains the bearing.", size: [0.86, 0.7, 0.86], at: [0, 2.4, 0], pieces: () => [rod("hull-grey-dark", [0, 0, 0], [0, 0.7, 0], 0.43, 16)] },
    { n: 4, name: "Leaf frame", does: "Carries the coolant tubes.", size: [1, 6, 4], at: [-0.8, 0, 2], pieces: () => [cub("hull-grey", [-0.25, 0.25], [0, 6], [-2, 2]), rod("copper", [0, 0, -0.8], [0, 6, -0.8], 0.42)] },
    { n: 5, name: "Latch", does: "Locks the leaves for flight.", size: [1, 2, 1], at: [-0.8, 3, 0], pieces: () => [cub("hull-yellow", [-0.52, 0.52], [0, 2], [-0.5, 0.5])] },
  ],
};

export const CARDS = [
  { id: "parasol-main", name: "Main thruster / 主推進器", height: 49, diameter: 30, pieces: () => place(mnThruster(4), { at: [0, 18.68, 0] }) },
  { id: "parasol-trim", name: "Manoeuvring pod / 姿勢制御ポッド", height: 18, diameter: 18, pieces: () => pod(1) },
];
