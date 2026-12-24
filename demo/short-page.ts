// The page of the short missions: twelve cards, the chosen one's goal, levels and real story beside its flight, and the reader's result.
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { SOURCES } from "../src/data/sources.ts";
import { SPEEDS } from "../src/launch/element.ts";
import { setReplayAssets, type ShortState, type UchusenShort } from "../src/short/index.ts";
import { ASSISTS, bestLevel } from "../src/short/kept.ts";
import type { Level } from "../src/short/levels.ts";
import { MISSIONS, missionOf } from "../src/short/missions.ts";
import { barsText, lengthText, levelText, MISSION_WORDS, measureText, measuresOf, say } from "../src/short/words.ts";
import { flightPage } from "./by-hand.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const short = get<UchusenShort>("short");
const address = createAddressState({ defaults: { mission: MISSIONS[0].id as string } });
let state: ShortState | null = null;

const make = (tag: string, className: string, text = ""): HTMLElement => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
};

const cards = MISSIONS.map(({ id }) => {
  const card = make("button", "chip sm-card") as HTMLButtonElement;
  card.type = "button";
  card.dataset.mission = id;
  card.addEventListener("click", () => {
    address.setMany({ mission: id });
    short.setAttribute("mission", id);
  });
  get("cards").append(card);
  return card;
});

/** The reader's own result: the level, what was measured, and the best so far. */
function resultOf(language: "en" | "ja", level: Level | null): (Node | string)[] {
  const word = WORDS[language];
  if (!state || (level === null && state.phase !== "next")) return [];
  const { measures, best, retried } = state;
  const mission = missionOf(state.mission);
  const measured = measuresOf(mission).flatMap((key) => {
    const values = measures.flatMap((one) => one?.[key] ?? []);
    return values.length ? [measureText(key, values, mission, language)] : [];
  });
  if (retried) measured.push(word.smRetried!);
  else if (best && level !== null) measured.push(`${word.smBest}${levelText(best, language)}`);
  return [make("b", "", level === null ? word.smNextUp : levelText(level, language)), " ", measured.join(language === "ja" ? "　" : " · ")];
}

/** Everything about the chosen mission, in the page's language. */
function tell(language: "en" | "ja"): void {
  const word = WORDS[language];
  const mission = missionOf(short.mission);
  const { name, goal, real, start } = MISSION_WORDS[language][mission.id];
  for (const [i, card] of cards.entries()) {
    const { id, seconds } = MISSIONS[i]!;
    const title = MISSION_WORDS[language][id].name;
    const best = bestLevel(id);
    card.setAttribute("aria-pressed", String(id === mission.id));
    card.setAttribute("aria-label", `${i + 1}. ${title}. ${lengthText({ seconds }, language)}. ${best ? `${word.smBest}${levelText(best, language)}` : word.smNotYet}`);
    card.title = title;
    card.replaceChildren(make("span", "sm-number", String(i + 1)), make("span", "sm-name", title), make("span", "sm-time", lengthText({ seconds }, language)), make("span", "sm-dots", "●".repeat(best) + "○".repeat(3 - best)));
  }
  const date = new Date(`${mission.date}T00:00:00Z`).toLocaleDateString(language, { timeZone: "UTC", dateStyle: "long" });
  get("name").replaceChildren(name, " ", make("small", "", `${date}${language === "ja" ? "・所要時間 " : " · takes "}${lengthText(mission, language)}`));
  get("goal").textContent = goal;
  const level = state?.mission === mission.id ? state.level : null;
  get("levels").replaceChildren(...([1, 2, 3] as const).map((one) => {
    const row = make("li", level !== null && level >= one ? "met" : "");
    row.append(make("b", "", levelText(one, language)), make("span", "", barsText(mission, one, language)));
    return row;
  }));
  get("result").classList.toggle("met", Boolean(level));
  get("result").replaceChildren(...resultOf(language, level));
  const links = mission.sources.flatMap((source, i) => {
    const link = make("a", "", SOURCES[source].publisher) as HTMLAnchorElement;
    link.href = SOURCES[source].url;
    return i ? [say(language, "and"), link] : [link];
  });
  get("real").replaceChildren(real, ` ${word.smSource}`, ...links);
  get("start").textContent = start;
  const launches = Boolean(mission.flights[0]!.launch);
  // a landing always flies at the pace of the real one
  get("speed").hidden = !launches;
  get<ChoiceButtonsElement>("speed").value = String(short.speed);
  const { assist } = short;
  get("helps").textContent = word[launches ? `lhHelps_${assist === "lean" ? "tilt" : assist}` : `ldHelps_${assist === "lean" ? "upright" : assist}`]!;
  if (state?.phase === "next") get("go").textContent = word.smNext!;
  const watch = get<HTMLAnchorElement>("watch");
  watch.hidden = !mission.path;
  watch.href = `replay.html?flight=${mission.path}`;
}

short.setAttribute("mission", missionOf(address.get("mission")).id);
short.addEventListener("uchusen-short", ((event: CustomEvent<ShortState>) => {
  state = event.detail;
}) as EventListener);
flightPage({
  id: "short",
  words: "sm",
  guide: "short-missions",
  choices: { assist: ASSISTS, speed: SPEEDS.map(String) },
  // the speed has none: until the reader chooses, it is the mission's own
  defaults: { assist: "both", speed: "" },
  follow: {},
  also: tell,
});
