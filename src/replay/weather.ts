import type { createSky, SkyChoice, Time } from "@johnmorrisdotca/tatemono-towers/three";
import { ease } from "./place.ts";

export type WeatherChoice = { sky: "clear" | "clouds"; time: Time };

export const cloudBase = 420;
export const cloudTop = 700;

export const orbitalSky = (eyeKm: number): number => ease(2.2, 4.5, eyeKm);

export function skySettings({ sky, time }: WeatherChoice): SkyChoice {
  return { weather: sky === "clouds" ? "low" : "clear", time, lamps: time === "night", cloudBase, cloudTop };
}

export interface FlightWeather {
  choice: WeatherChoice;
  createSky: typeof createSky;
  changed: Set<() => void>;
}
