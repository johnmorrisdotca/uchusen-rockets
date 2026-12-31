// What the pages of a flight by hand share: start, pause and start again, the rows of choices, and the words that follow them. The flying, the numbers and the score are the package's own element; the choices are the family's buttons, and the address keeps them.
import { flightSky } from "./flight-sky.ts";
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { WORDS } from "./words.ts";

type Page = Window & { uchusenLanguage?: { lang?: string } };
const tongue = (): "en" | "ja" => ((window as Page).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
type Flight = HTMLElement & { readonly playing: boolean; play(): void; pause(): void; restart(): void };

export interface FlightPage {
  /** The element's id, which is also the name of its event without `uchusen-`. */
  id: string;
  /** Before the names of the page's own words. A word that it has not is the launch's. */
  words: string;
  guide: string;
  /** Every choice, by the name of its attribute, with the values that it may have. */
  choices: Readonly<Record<string, readonly string[]>>;
  /** What each choice is until the reader chooses. */
  defaults: Readonly<Record<string, string>>;
  /** Paragraphs whose words follow a choice: the paragraph's id, and that choice. */
  follow: Readonly<Record<string, string>>;
  /** Choices that are there only while another one has a value: the choice, and that other one with its value. */
  only?: Readonly<Record<string, readonly [name: string, value: string]>>;
  /** What else the page says, after each change. */
  also?(language: "en" | "ja"): void;
}

export function flightPage({ id, words, guide, choices, defaults, follow, only = {}, also }: FlightPage): void {
  const flight = get<Flight>(id);
  const names = Object.keys(choices);
  const address = createAddressState({ defaults: { ...defaults } });
  const [go, again] = ["go", "again"].map((name) => {
    const button = document.createElement("button");
    [button.type, button.className, button.id] = ["button", "chip fam-chip", name];
    button.dataset.testid = name;
    return button;
  }) as [HTMLButtonElement, HTMLButtonElement];
  get("hands").append(go, again);
  const word = (key: string, language = tongue()): string => WORDS[language][words + key] ?? WORDS[language][`lh${key}`] ?? WORDS[language][key] ?? key;
  const now = (name: string): string => String((flight as unknown as Record<string, unknown>)[name]);
  const label = (name: string, value: string, language: "en" | "ja"): string => (name === "speed" ? `${value}×` : word(`_${name === "slow" || name === "hints" ? "switch" : name}_${value}`, language));

  const speak = (): void => {
    const language = tongue();
    flight.lang = language;
    for (const name of names) {
      const buttons = get<ChoiceButtonsElement>(name);
      buttons.lang = language;
      buttons.words = { group: word(`_${name}`) };
      // the flight can change a choice too
      buttons.value = now(name);
      const [other, value] = only[name] ?? [];
      buttons.hidden = other !== undefined && now(other) !== value;
    }
    for (const [node, name] of Object.entries(follow)) get(node).textContent = word(`${node[0]!.toUpperCase()}${node.slice(1)}_${now(name)}`);
    go.textContent = word(flight.playing ? "ldPause" : "ldStart");
    again.textContent = word("ldAgain");
    get<HTMLAnchorElement>("guide").href = `docs/${language === "ja" ? "ja/" : ""}guides/${guide}.html`;
    also?.(language);
  };

  for (const name of names) {
    const buttons = document.createElement("kazoku-choice-buttons") as ChoiceButtonsElement;
    buttons.id = buttons.dataset.testid = name;
    get("choices").append(buttons);
    buttons.options = choices[name]!.map((value) => ({ value, label: label(name, value, "en"), labelJa: label(name, value, "ja") }));
    const asked = address.get(name);
    if (asked) flight.setAttribute(name, asked);
    buttons.value = now(name);
    buttons.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
      const { value, reason } = event.detail;
      if (reason !== "user") return;
      flight.setAttribute(name, value);
      address.setMany({ [name]: value });
      speak();
    }) as EventListener);
  }

  flightSky(flight, get(id === "launch" ? "goal" : "helps"));

  /** Brings all of the picture on the screen first, then flies. */
  const fly = (start: () => void): void => {
    flight.scrollIntoView({ block: "nearest" });
    start();
    if (flight.playing) return;
    // it does not fly unseen, and learns only with the next picture that it has come back on the screen
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      // its own watch may be told after this one
      requestAnimationFrame(() => flight.playing || start());
    });
    seen.observe(flight);
  };
  go.addEventListener("click", () => (flight.playing ? flight.pause() : fly(() => flight.play())));
  again.addEventListener("click", () => fly(() => flight.restart()));
  flight.addEventListener(`uchusen-${id}`, ((event: CustomEvent<{ phase: string }>) => {
    document.body.dataset.phase = event.detail.phase;
    speak();
  }) as EventListener);
  document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
  speak();
}
