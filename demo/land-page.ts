// The page of the hand landing: start, pause and start again, and what the computer helps with. The flying, the numbers and the score are the package's <uchusen-land>; the choice is the family's buttons, and the address keeps it.
import "@johnmorrisdotca/kazoku-ui/choice-buttons/define";
import { createAddressState } from "@johnmorrisdotca/kazoku-ui/address-state";
import type { ChoiceButtonsElement } from "@johnmorrisdotca/kazoku-ui/choice-buttons/element";
import { type LandState, setReplayAssets, type UchusenLand } from "../src/land/index.ts";
import { WORDS } from "./words.ts";

setReplayAssets(new URL("assets/", document.baseURI).href);

const chosen = (): "en" | "ja" => ((window as unknown as { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en");
const word = (key: string, language = chosen()): string => WORDS[language][key] ?? key;
const land = document.getElementById("land") as UchusenLand;
const assist = document.getElementById("assist") as ChoiceButtonsElement;
const [go, again, helps] = ["go", "again", "helps"].map((id) => document.getElementById(id)!) as [HTMLElement, HTMLElement, HTMLElement];
const guide = document.getElementById("guide") as HTMLAnchorElement;
const address = createAddressState({ defaults: { assist: "both" } });

function speak(): void {
  const language = chosen();
  land.lang = assist.lang = language;
  assist.words = { group: word("ld_assist") };
  helps.textContent = word(`ldHelps_${land.assist}`);
  guide.href = `docs/${language === "ja" ? "ja/" : ""}guides/land-by-hand.html`;
  go.textContent = word(land.playing ? "ldPause" : "ldStart");
}

assist.options = ["both", "upright", "power", "none"].map((value) => ({ value, label: word(`ldAssist_${value}`, "en"), labelJa: word(`ldAssist_${value}`, "ja") }));
if (address.get("assist")) land.setAttribute("assist", address.get("assist")!);
assist.value = land.assist;
assist.addEventListener("kazoku-choicechange", ((event: CustomEvent<{ value: string; reason: string }>) => {
  if (event.detail.reason !== "user") return;
  land.setAttribute("assist", event.detail.value);
  address.setMany({ assist: event.detail.value });
  speak();
}) as EventListener);
/** All of the picture on the screen: on a phone held sideways the head of the page is above it. */
const show = (): void => land.scrollIntoView({ block: "nearest" });
go.addEventListener("click", () => {
  if (land.playing) land.pause();
  else {
    show();
    land.play();
  }
});
again.addEventListener("click", () => {
  show();
  land.restart();
});
land.addEventListener("uchusen-land", ((event: CustomEvent<LandState>) => {
  document.body.dataset.phase = event.detail.phase;
  speak();
}) as EventListener);
speak();
document.addEventListener("kazoku-languagechange", () => queueMicrotask(speak));
