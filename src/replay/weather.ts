import type { createSky, SkyChoice, Time } from "@johnmorrisdotca/tatemono-towers/three";

export type WeatherChoice = { sky: "clear" | "clouds"; time: Time };

export const cloudBase = 420;
export const cloudTop = 700;
// The low cloud march in tatemono-towers stops at 24,000 metres.
export const airReachKm = 24;

export function skySettings({ sky, time }: WeatherChoice): SkyChoice {
  return { weather: sky === "clouds" ? "low" : "clear", time, lamps: time === "night", cloudBase, cloudTop };
}

export interface FlightWeather {
  choice: WeatherChoice;
  createSky: typeof createSky;
  changed: Set<() => void>;
}
