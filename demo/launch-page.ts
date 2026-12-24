// The page of launching by hand: start, pause and start again, what the computer helps with, how fast the clock runs, the hints and the camera. The flying, the numbers and the score are the package's <uchusen-launch>; the choices are the family's buttons, and the address keeps them.
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { CAMERAS, SPEEDS } from "../src/launch/element.ts";
import { type LaunchState, setReplayAssets, type UchusenLaunch } from "../src/launch/index.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

type Page = Window & { uchusenLanguage?: { lang?: string } };
const tongue = (): "en" | "ja" => ((window as Page).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const word = (key: string, language = tongue()): string => WORDS[language][key] ?? key;
const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const launch = get<UchusenLaunch>("launch");
const CHOICES = { assist: ["both", "tilt", "power", "none"], speed: SPEEDS.map(String), slow: ["on", "off"], hints: ["on", "off"], camera: CAMERAS } as const;
type Choice = keyof typeof CHOICES;
const names = Object.keys(CHOICES) as Choice[];
const address = createAddressState({ defaults: { assist: "both", speed: "2", slow: "on", hints: "on", camera: "chase" } });
const go = get<HTMLButtonElement>("go");

function speak(): void {
  const language = tongue();
  launch.lang = language;
  for (const name of names) {
    const buttons = get<ChoiceButtonsElement>(name);
    buttons.lang = language;
    buttons.words = { group: word(`lh_${name}`) };
  }
  get("helps").textContent = word(`lhHelps_${launch.assist}`);
  go.textContent = word(launch.playing ? "ldPause" : "ldStart");
  get<HTMLAnchorElement>("guide").href = `docs/${language === "ja" ? "ja/" : ""}guides/launch-by-hand.html`;
}

for (const name of names) {
  const buttons = get<ChoiceButtonsElement>(name);
  const label = (value: string, language: "en" | "ja") => (name === "speed" ? `${value}×` : word(`lh_${name === "slow" || name === "hints" ? "switch" : name}_${value}`, language));
  buttons.options = CHOICES[name].map((value) => ({ value, label: label(value, "en"), labelJa: label(value, "ja") }));
  const asked = address.get(name);
  if (asked) launch.setAttribute(name, asked);
  buttons.value = String(launch[name]);
  buttons.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
    const { value, reason } = event.detail;
    if (reason !== "user") return;
    launch.setAttribute(name, value);
    address.setMany({ [name]: value });
    speak();
  }) as EventListener);
}

/** Brings all of the picture on the screen first, then flies. */
const fly = (start: () => void): void => {
  launch.scrollIntoView({ block: "nearest" });
  start();
};
go.addEventListener("click", () => (launch.playing ? launch.pause() : fly(() => launch.play())));
get("again").addEventListener("click", () => fly(() => launch.restart()));
launch.addEventListener("uchusen-launch", ((event: CustomEvent<LaunchState>) => {
  document.body.dataset.phase = event.detail.phase;
  speak();
}) as EventListener);
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
speak();
