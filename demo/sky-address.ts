import type { AddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { WeatherChoice } from "../src/replay/weather.ts";

export const choices = { sky: ["clear", "clouds"], time: ["day", "golden", "dusk", "night"] } as const;

export function readSky(address: Pick<AddressState, "get">): WeatherChoice {
  const time = choices.time.find((one) => one === address.get("time")) ?? "day";
  return { sky: address.get("sky") === "clouds" ? "clouds" : "clear", time };
}

export function skyAddress({ sky, time }: WeatherChoice) {
  return { sky: sky === "clear" ? null : sky, time: time === "day" ? null : time };
}
