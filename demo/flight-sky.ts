import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { chooseSky } from "../src/replay/open.ts";
import type { WeatherChoice } from "../src/replay/weather.ts";
import { choices, readSky, skyAddress } from "./sky-address.ts";
import { WORDS } from "./words.ts";

function skyRows(after: HTMLElement, update: (choice: WeatherChoice) => void) {
  const address = createAddressState();
  let choice = readSky(address);
  address.setMany(skyAddress(choice));
  const rows = (["sky", "time"] as const).map((name) => {
    const row = document.createElement("kazoku-choice-buttons") as ChoiceButtonsElement;
    row.id = row.dataset.testid = name;
    row.options = choices[name].map((value) => ({ value, label: WORDS.en[`${name}_${value}`], labelJa: WORDS.ja[`${name}_${value}`] }));
    row.value = choice[name];
    row.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
      if (event.detail.reason !== "user") return;
      choice = readSky({ get: (key) => key === name ? event.detail.value : address.get(key) });
      address.setMany(skyAddress(choice));
      update(choice);
    }) as EventListener);
    return row;
  });
  const line = document.createElement("div");
  line.className = "sky-line";
  line.append(...rows);
  after.after(line);
  const speak = () => {
    const lang = (window as Window & { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en";
    for (const row of rows) {
      row.lang = lang;
      row.words = { group: WORDS[lang][row.id] };
    }
  };
  document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
  speak();
  update(choice);
  return rows;
}

const loadSky = async () => (await import("@johnmorrisdotca/tatemono-towers/three")).createSky;

export function flightSky(flight: HTMLElement, after: HTMLElement) {
  return skyRows(after, (choice) => chooseSky(flight, choice, loadSky));
}
