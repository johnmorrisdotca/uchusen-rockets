import { ROCKETS } from "../src/rockets.ts";
import { isListed } from "./listed.ts";

export const firstMix = ["starship:v3", "saturn-v:saturn-v", "falcon-heavy:falcon-heavy", "liberty", "tower", "person"];

export function comparisons(landmarks: readonly { id: string; height: number }[]) {
  const towers = [...landmarks].sort((a, b) => b.height - a.height).slice(0, 5).map(({ id }) => `landmark:${id}`);
  const fleet = Object.values(ROCKETS)
    .filter(({ id, maker }) => maker === "fleet" && isListed(id) && id !== "fleet-drone" && id !== "fleet-atc")
    .map(({ id, defaultVariant }) => `${id}:${defaultVariant}`);
  return [
    { id: "rockets", title: "comparePair", keys: ["starship:v3", "saturn-v:saturn-v"] },
    ...(towers.length ? [{ id: "towers", title: "compareTallest", keys: [...towers, "person"] }] : []),
    { id: "fleet", title: "compareShips", keys: fleet },
    { id: "landmarks", title: "compareLandmarks", keys: firstMix },
    { id: "person", title: "comparePerson", keys: ["person", "building", "jet", "starship:v3"] },
  ];
}
