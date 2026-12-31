import { KIT_STEP_DAYS } from "../assembly.ts";
import { buildSpan, type BuildStep } from "../buildSpan.ts";
import { PARASOL_VARIANTS } from "./variants.ts";

export function parasolBuild(variant: string): BuildStep[] | undefined {
  if (!Object.hasOwn(PARASOL_VARIANTS, variant)) return undefined;
  const parts = PARASOL_VARIANTS[variant as keyof typeof PARASOL_VARIANTS];
  const keel = ["drive", "spine", "crew", "survey", "shield"].map((id) => `parasol-${id}`);
  const fit = parts.filter(({ slot }) => !keel.includes(slot)).map(({ slot }) => ({
    slot, after: slot.startsWith("parasol-probe-") ? "parasol-survey" : "parasol-spine",
  }));
  return buildSpan(KIT_STEP_DAYS * keel.length, keel, fit, (slot) => slot, (slot) => parts.find((p) => p.slot === slot)?.name);
}
