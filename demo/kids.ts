// The sheets page: pick a sheet, a rocket and the paper, see the sheet as it will print, press Print / save PDF. The sheet is the same DOM that is printed (kazoku-ui's print part).
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import { printCss, printSheet, wordsFor } from "@johnmorrisdotca/kazoku-ui/print";
import type { PageName } from "@johnmorrisdotca/kazoku-ui/print";
import { cleanKidsKind, KIDS_KINDS, KIDS_ROCKETS, kidsRocketName, type KidsKind, type KidsRocket } from "../src/sheets/data.ts";
import { kidsOrientation } from "../src/sheets/svg.ts";
import { sheetLayout, sheetOf } from "./kids-sheet.ts";
import { WORDS } from "./words.ts";

type Chooser = { lang: "en" | "ja"; word(key: string): string | undefined };
const chooser = (): Chooser | undefined => (window as unknown as { uchusenLanguage?: Chooser }).uchusenLanguage;
const say = (key: string, values: Record<string, string | number> = {}): string => (chooser()?.word(key) ?? WORDS.en[key] ?? key).replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
const lang = (): "en" | "ja" => (chooser()?.lang === "ja" ? "ja" : "en");
const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`no ${selector}`);
  return node;
};

const PAPERS: readonly PageName[] = ["a4", "letter", "a3", "tabloid"];
const address = createAddressState({ defaults: { sheet: "colouring", rocket: "saturn-v:saturn-v", paper: "a4" } });
const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);
const state = { kind: cleanKidsKind(address.get("sheet")), rocket: pick<KidsRocket>(address.get("rocket"), KIDS_ROCKETS, "saturn-v:saturn-v"), paper: pick<PageName>(address.get("paper"), PAPERS, "a4") };

for (const kind of KIDS_KINDS) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["kind"] = kind;
  $("#kinds").append(button);
}
for (const rocket of KIDS_ROCKETS) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset["rocket"] = rocket;
  $("#rockets").append(button);
}

let sheet: HTMLElement | undefined;

function fit(): void {
  const inner = $("#paper-inner");
  inner.style.transform = "none";
  inner.style.width = "";
  inner.style.marginLeft = "0";
  const first = inner.querySelector<HTMLElement>(".kazoku-page");
  if (first === null) return;
  const natural = first.getBoundingClientRect().width;
  const scale = Math.min(1, $("#paper").clientWidth / natural);
  inner.style.width = `${natural}px`;
  inner.style.transform = `scale(${scale})`;
  inner.style.marginLeft = `${Math.max(0, ($("#paper").clientWidth - natural * scale) / 2)}px`;
  $("#paper").style.height = `${inner.scrollHeight * scale}px`;
}

function render(): void {
  const language = lang();
  for (const button of document.querySelectorAll<HTMLButtonElement>("#kinds button")) {
    const kind = button.dataset["kind"] as KidsKind;
    button.textContent = say(`kd_k_${kind}`);
    button.setAttribute("aria-pressed", String(kind === state.kind));
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>("#rockets button")) {
    const rocket = button.dataset["rocket"] as KidsRocket;
    button.textContent = kidsRocketName(rocket, language);
    button.setAttribute("aria-pressed", String(rocket === state.rocket));
  }
  $("#rocket-row").hidden = state.kind === "lineup";
  for (const button of document.querySelectorAll<HTMLButtonElement>("#papers button")) button.setAttribute("aria-pressed", String(button.dataset["paper"] === state.paper));
  $("#print").textContent = wordsFor(language).button;
  const choice = { kind: state.kind, rocket: state.rocket, page: state.paper, language, version: $("#paper").dataset["version"] ?? "" };
  let style = document.getElementById("kids-style");
  if (style === null) {
    style = document.createElement("style");
    style.id = "kids-style";
    document.head.append(style);
  }
  style.textContent = printCss(sheetLayout(choice));
  sheet = sheetOf(choice);
  $("#paper-inner").replaceChildren(sheet);
  $("#info").textContent = say("kd_info", { paper: say(`kd_${state.paper}`), turn: say(kidsOrientation(state.kind) === "landscape" ? "kd_wide" : "kd_tall"), pages: say("kd_one") });
  fit();
}

function choose(change: Partial<typeof state>): void {
  Object.assign(state, change);
  address.set("sheet", state.kind);
  address.set("rocket", state.rocket);
  address.set("paper", state.paper);
  render();
}

for (const button of document.querySelectorAll<HTMLButtonElement>("#kinds button")) button.addEventListener("click", () => choose({ kind: button.dataset["kind"] as KidsKind }));
for (const button of document.querySelectorAll<HTMLButtonElement>("#rockets button")) button.addEventListener("click", () => choose({ rocket: button.dataset["rocket"] as KidsRocket }));
for (const button of document.querySelectorAll<HTMLButtonElement>("#papers button")) button.addEventListener("click", () => choose({ paper: button.dataset["paper"] as PageName }));
$("#print").addEventListener("click", () => {
  if (sheet !== undefined) printSheet(sheet);
});
document.addEventListener("kazoku-languagechange", () => queueMicrotask(render));
window.addEventListener("resize", fit);
render();
