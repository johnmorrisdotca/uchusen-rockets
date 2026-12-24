// What stands on the picture when a flight is over: the score of both stages, or of the landing alone, and for each one that was lost why, and so what to try.
import { reasonOf } from "../entry/judge.ts";
import { endText, reasonText } from "../entry/words.ts";
import { MEASURES, scoreOf } from "../land/judge.ts";
import type { Landing } from "../land/landings.ts";
import { type Language, measureText, say } from "../land/words.ts";
import type { Launch } from "../launch/fly.ts";
import { reasonOf as whyLost } from "../launch/judge.ts";
import { say as launchWords, reasonText as whyText } from "../launch/words.ts";
import type { Flight } from "./flight.ts";
import type { Help } from "./home.ts";
import { HALF, resultOf } from "./judge.ts";
import { WORDS } from "./words.ts";

export const put = (into: Node, tag: string, className = "", text = ""): HTMLElement => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return into.appendChild(node);
};

const NAMES = { both: "both", upright: "lean", power: "helped", none: "none" } as const;

export interface Over {
  language: Language;
  assist: keyof typeof NAMES;
  help: Help;
  flight: Flight;
  launch: Launch | null;
  landing: Landing;
  total: number;
  /** The best score, or null where this one is the best so far. */
  best: number | null;
}

export function fillScore(box: HTMLElement, { language, assist, help, flight: { way, up, home }, launch, landing, total, best }: Over): void {
  const words = WORDS[language];
  box.replaceChildren();
  const helped = say(language, "assist", { name: launchWords(language, NAMES[assist]) });
  const early = home?.end && !home.land ? (home.end as "hot" | "broke" | "bent") : null;
  const landed = early ? endText(early, language) : home?.end ? say(language, home.end as "landed") : null;
  const rose = up?.end ? launchWords(language, `end-${up.end}`) : null;
  const both = home?.end === "landed" && up?.end === "orbit";
  const title = !up ? landed! : !home ? rose! : words[both ? "both" : home.end === "landed" || up.end === "orbit" ? "one" : "neither"];
  put(box, "h2", "", title);
  box.setAttribute("aria-label", title);
  if (total || home?.land) {
    put(box, "p", "total", say(language, "of", { n: total }));
    put(box, "p", "how", [helped, best === null ? say(language, "first") : say(language, "best", { n: best })].join(language === "ja" ? "　" : ". "));
  }
  const rows: (readonly string[])[] = [];
  if (up && home) {
    const { first, second } = resultOf(launch!, landing, up, home);
    rows.push([words.first, landed!, `${first!.points} / ${HALF}`], [words.second, rose!, `${second.points} / ${HALF}`]);
  } else if (home?.land) {
    const { points } = scoreOf(home.land.touch!, landing);
    rows.push(...MEASURES.map((key) => [say(language, `row-${key}`), measureText(key, home.land!.touch![key], language), `${points[key]} / ${landing.points[key].most}`]));
  }
  const body = rows.length ? put(put(box, "table"), "tbody") : box;
  for (const [name, ...texts] of rows) {
    const row = put(body, "tr");
    put(row, "th", "", name).setAttribute("scope", "row");
    for (const text of texts) put(row, "td", "", text);
  }
  const why = early && reasonOf(way, home!.fall);
  if (why) put(box, "p", "why", reasonText(why, language));
  if (up && up.end !== "orbit") put(box, "p", "why", whyText(whyLost(launch!, up, { tilt: help.upright, power: help.power }), language));
  if (!total && !home?.land) put(box, "p", "note", helped);
  box.hidden = false;
}
