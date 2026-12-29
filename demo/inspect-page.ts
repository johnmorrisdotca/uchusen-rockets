// A finished ship stays still. Drones fly around it. The ship list is the same catalogue as the other pages.
import "@johnmorrisdotca/kazoku-ui/view-controls/define";
import { ROCKETS } from "../src/index.ts";
import { defineUchusenRocket, setAssetBase, type UchusenRocket } from "../src/element.ts";
import { isListed } from "./listed.ts";
import { mountShipPicker } from "./pickerView.ts";
import { bindStage } from "./viewBinder.ts";
import { WORDS } from "./words.ts";

setAssetBase(new URL("assets/", document.baseURI).href);
defineUchusenRocket();

const say = (key: string): string =>
  (window as unknown as { uchusenLanguage?: { word(key: string): string | undefined } }).uchusenLanguage?.word(key) ?? WORDS.en[key] ?? key;

const hero = document.querySelector<UchusenRocket>("#hero");
const stage = document.querySelector<HTMLElement>(".view-space");
const ship = document.querySelector<HTMLElement>("#inspect-ship");
const countInput = document.querySelector<HTMLInputElement>("#inspect-count");
const rangeInput = document.querySelector<HTMLInputElement>("#inspect-range");
const play = document.querySelector<HTMLButtonElement>("#inspect-play");
const speedInput = document.querySelector<HTMLInputElement>("#inspect-speed");
const rate = document.querySelector<HTMLOutputElement>("#inspect-rate");
if (!hero || !stage || !ship || !rate || !countInput || !rangeInput || !play || !speedInput) throw new Error("inspect page is missing a control");
bindStage(hero, (detail) => hero.drive(detail));

const motion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
const query = new URLSearchParams(location.search);
let playing = query.get("play") !== "0" && !motion?.matches;

const rocket = query.get("ship") ?? "starship";
const variant = query.get("variant") ?? "v3";
const entry = Object.hasOwn(ROCKETS, rocket) ? ROCKETS[rocket] : undefined;
let choice = entry && isListed(rocket) && entry.variants.some((one) => one.id === variant)
  ? { rocket, variant }
  : { rocket: "starship", variant: "v3" };

const clamp = (value: number): number => Math.max(1, Math.min(100, Math.round(value) || 1));
let count = clamp(Number(query.get("drones") ?? "10"));
countInput.value = String(count);
rangeInput.value = String(count);
speedInput.value = String(Math.max(0.5, Math.min(3, Number(query.get("speed") ?? "1") || 1)));
let speed = speedInput.valueAsNumber;

const paintPlay = (): void => {
  const key = playing ? "inspectPause" : "inspectPlay";
  play.dataset.say = key;
  play.textContent = say(key);
  play.setAttribute("aria-pressed", playing ? "true" : "false");
};

const remember = (): void => {
  const { rocket, variant } = choice;
  const url = new URL(location.href);
  url.searchParams.set("ship", rocket);
  url.searchParams.set("variant", variant);
  url.searchParams.set("drones", String(count));
  url.searchParams.set("play", playing ? "1" : "0");
  url.searchParams.set("speed", String(speed));
  history.replaceState(null, "", url);
};

const apply = (): void => {
  const { rocket, variant } = choice;
  const craft = ROCKETS[rocket];
  const model = craft.variants.find((one) => one.id === variant);
  ship.textContent = model && variant !== craft.defaultVariant ? `${craft.name}, ${model.name}` : craft.name;
  rate.value = `${speed}×`;
  if (hero.getAttribute("rocket") !== rocket) hero.setAttribute("rocket", rocket);
  if (hero.getAttribute("variant") !== variant) hero.setAttribute("variant", variant);
  hero.setInspect(count, playing, speed);
  paintPlay();
  remember();
};

mountShipPicker(stage, choice, (next) => {
  choice = next;
  apply();
});
countInput.addEventListener("input", () => {
  if (countInput.value === "") return;
  count = clamp(Number(countInput.value));
  rangeInput.value = String(count);
  apply();
});
countInput.addEventListener("change", () => {
  countInput.value = String(count);
});
rangeInput.addEventListener("input", () => {
  count = clamp(Number(rangeInput.value));
  countInput.value = String(count);
  apply();
});
speedInput.addEventListener("input", () => {
  speed = speedInput.valueAsNumber;
  apply();
});
play.addEventListener("click", () => {
  playing = !playing;
  apply();
});
motion?.addEventListener("change", () => {
  playing = false;
  apply();
});

apply();
