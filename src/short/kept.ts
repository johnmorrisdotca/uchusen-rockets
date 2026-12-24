// The best level of each short mission with each kind of help, kept beside the best scores of the landings in the reader's own browser.
import { bestOf, keepBest } from "../land/best.ts";
import type { Level } from "./levels.ts";

export const ASSISTS = ["both", "lean", "power", "none"] as const;

/** The best level so far, or 0. Without a kind of help it is the best with any. */
export const bestLevel = (mission: string, assist?: string): Level => Math.min(3, Math.max(...(assist ? [assist] : ASSISTS).map((one) => bestOf(`short-${mission}`, one) ?? 0))) as Level;

/** Keeps a level if it is the best. Returns whether it is. */
export const keepLevel = (mission: string, assist: string, level: Level): boolean => level > 0 && keepBest(`short-${mission}`, assist, level);
