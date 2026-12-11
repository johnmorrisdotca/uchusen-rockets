// The printable page of a kids' sheet: kazoku-ui's print sheet (header with the brand, the package, the title and a Name line; footer with credits, version, date and a QR code back to the demo) around the sheet's one SVG.
// The preview on the page and the print copy are this same element.
import { buildSheet, printCss, type Layout, type PageName } from "@johnmorrisdotca/kazoku-ui/print";
import { kidsTitle, SAY, type KidsKind, type KidsRocket, type Lang } from "../src/sheets/data.ts";
import { kidsOrientation, kidsRoom, kidsSvg } from "../src/sheets/svg.ts";

/** Where the sheets are on the web: the demo's page, and the QR code on each sheet leads to its own. */
const ADDRESS = "https://johnmorrisdotca.github.io/uchusen-rockets/kids.html";

export interface SheetChoice {
  kind: KidsKind;
  rocket: KidsRocket;
  page: PageName;
  language: Lang;
  version: string;
}

/** The layout of a sheet, for kazoku-ui's `printCss`: its paper, its turn, large type for children and the language. */
export const sheetLayout = (choice: Pick<SheetChoice, "kind" | "page" | "language">): Partial<Layout> => ({ page: choice.page, orientation: kidsOrientation(choice.kind), type: "kid", language: choice.language });

/** The room the page's body really has: the sheet is laid out out of sight for a moment, with the print rules, and measured, so the picture is drawn at the size it will print. */
function roomOf(sheet: HTMLElement, layout: Partial<Layout>, estimate: { widthMm: number; heightMm: number }): { widthMm: number; heightMm: number } {
  const style = document.createElement("style");
  style.textContent = printCss(layout);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden";
  host.append(sheet);
  document.head.append(style);
  document.body.append(host);
  const body = sheet.querySelector(".kazoku-body")?.getBoundingClientRect();
  host.remove();
  style.remove();
  if (body === undefined || body.height === 0) return estimate;
  const mm = 25.4 / 96;
  return { widthMm: Math.floor(body.width * mm * 10) / 10, heightMm: Math.floor(body.height * mm * 10) / 10 };
}

/** The sheet: one `.kazoku-sheet` with one page holding the sheet's SVG. */
export function sheetOf(choice: SheetChoice): HTMLElement {
  const layout = sheetLayout(choice);
  const words = SAY[choice.language];
  const holder = document.createElement("div");
  holder.style.cssText = "position:absolute;inset:0";
  const sheet = buildSheet({
    ...layout,
    brand: words.brand,
    packageName: words.pack,
    title: kidsTitle(choice.kind, choice.rocket, choice.language),
    credits: words.credits,
    version: choice.version,
    date: new Date(),
    address: choice.kind === "lineup" ? `${ADDRESS}?sheet=lineup` : `${ADDRESS}?sheet=${choice.kind}&rocket=${encodeURIComponent(choice.rocket)}`,
    pages: [holder],
  });
  holder.innerHTML = kidsSvg(choice.kind, choice.rocket, { ...roomOf(sheet, layout, kidsRoom(choice.page, kidsOrientation(choice.kind))), lang: choice.language });
  return sheet;
}
