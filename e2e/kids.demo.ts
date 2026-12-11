// The sheets page in a real browser: pick a sheet, a rocket and the paper, see the sheet as it prints, press Print / save PDF. The language follows the page's, and the choices stay in the address. Chromium also prints sheets on every paper to a PDF (page.pdf),
// and the PDF is read for its paper size and its page count: one page each.
import { expect, type Page } from "@playwright/test";
import { test } from "./base.ts";

const URL = "/uchusen-rockets/kids.html";
const ROCKETS = 11;
const PAPERS = [["a4", 210, 297], ["letter", 215.9, 279.4], ["a3", 297, 420], ["tabloid", 279.4, 431.8]] as const;
const SHEETS = [["colouring", "electron:electron"], ["colouring", "space-shuttle:stack"], ["colouring", "starship:v3"], ["cutout", "electron:electron"], ["cutout", "space-shuttle:stack"], ["cutout", "starship:v3"], ["lineup", "saturn-v:saturn-v"]] as const;
const PT = 72 / 25.4;
const MM = 25.4 / 96;

const open = async (page: Page, query = "sheet=colouring&rocket=saturn-v:saturn-v&paper=a4"): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Reflect.set(window, "__printed", 0);
    window.print = () => Reflect.set(window, "__printed", (Reflect.get(window, "__printed") as number) + 1);
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(`${URL}?${query}`);
  await expect(page.locator("#paper-inner .kazoku-page")).toBeVisible();
  return errors;
};

/** The paper sizes and the number of pages in a PDF Chromium wrote, read from its page objects. */
const readPdf = (bytes: Buffer): { pages: number; boxes: [number, number][] } => {
  const text = bytes.toString("latin1");
  const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m): [number, number] => [Number(m[1]), Number(m[2])]);
  return { pages: (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length, boxes };
};
const near = (got: number, want: number): boolean => Math.abs(got - want) <= 1.5;

test("the page offers the three sheets, a button for each rocket and the papers, and the sheet shows its name, facts and QR code", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator("#kinds button")).toHaveText(["Colour it", "Cut it out", "To scale"]);
  await expect(page.locator("#rockets button")).toHaveCount(ROCKETS);
  await expect(page.locator("#papers button")).toHaveCount(4);
  const sheet = page.locator("#paper-inner .kazoku-sheet");
  await expect(sheet.locator(".kazoku-brand")).toHaveText("Space Program X");
  await expect(sheet.locator(".kazoku-package")).toHaveText("Uchusen Rockets");
  await expect(sheet.locator(".kazoku-title")).toHaveText("Saturn V");
  await expect(sheet.locator(".kazoku-namelabel")).toHaveText("Name:");
  await expect(sheet.locator(".kazoku-qr svg")).toBeVisible();
  await expect(sheet.locator(".kazoku-credits")).toContainText("public sources");
  await expect(sheet.locator(".kazoku-meta")).toContainText(/Version \d+\.\d+\.\d+ · Date \d{4}-\d\d-\d\d/);
  await expect(sheet.locator(".kazoku-address")).toContainText("kids.html?sheet=colouring&rocket=saturn-v%3Asaturn-v");
  await expect(sheet.locator("svg [data-fact]").first()).toContainText("110.64 m tall");
  await expect(sheet.locator("svg [data-fact]")).toHaveCount(3);
  await expect(page.locator("#info")).toHaveText("A4, wide: one page");
  await page.locator('#rockets button[data-rocket="starship:v3"]').click();
  await expect(sheet.locator(".kazoku-title")).toHaveText("Starship");
  await expect(sheet.locator("svg [data-fact]").first()).toContainText("124.4 m tall");
  await expect(page).toHaveURL(/rocket=starship/);
  await page.locator('#kinds button[data-kind="cutout"]').click();
  await expect(sheet.locator(".kazoku-title")).toHaveText("Cut-out: Starship");
  await expect(page.locator("#info")).toHaveText("A4, tall: one page");
  await expect(sheet.locator("svg [data-fold]")).toHaveCount(1);
  await expect(sheet.locator("svg [data-step]").first()).toContainText("Colour it");
  await page.locator('#kinds button[data-kind="lineup"]').click();
  await expect(sheet.locator(".kazoku-title")).toHaveText("Rockets to scale");
  await expect(page.locator("#rocket-row")).toBeHidden();
  await expect(sheet.locator("svg [data-badge]")).toHaveCount(8);
  await expect(sheet.locator("svg [data-item-name]")).toHaveCount(8);
  await page.locator('#papers button[data-paper="letter"]').click();
  await expect(page.locator("#info")).toHaveText("US Letter, tall: one page");
  await expect(page).toHaveURL(/sheet=lineup/);
  await expect(page).toHaveURL(/paper=letter/);
  expect(errors).toEqual([]);
});

test("the choices are kept in the address and opened again from it", async ({ page }) => {
  await open(page, "sheet=cutout&rocket=falcon-9:block-5&paper=letter");
  await expect(page.locator("#paper-inner .kazoku-title")).toHaveText("Cut-out: Falcon 9");
  await expect(page.locator('#kinds button[aria-pressed="true"]')).toHaveText("Cut it out");
  await expect(page.locator('#rockets button[aria-pressed="true"]')).toHaveText("Falcon 9");
  await expect(page.locator('#papers button[aria-pressed="true"]')).toHaveText("US Letter");
  await page.goto(`${URL}?sheet=nonsense&rocket=%22%3E%3Cscript%3E&paper=x`);
  await expect(page.locator("#paper-inner .kazoku-title")).toHaveText("Saturn V");
  await expect(page.locator('#kinds button[aria-pressed="true"]')).toHaveText("Colour it");
  await expect(page.locator('#papers button[aria-pressed="true"]')).toHaveText("A4");
});

test("the sheet's picture is drawn at the size it prints: one millimetre of the picture is one millimetre of the page, and every line of text is inside it", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page);
  // a wider font than the sheet's rounded ones, as a server's fallback is: the picture was drawn with room to spare
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = '.kazoku-sheet { font-family: Verdana, "DejaVu Sans", sans-serif !important; }';
    document.documentElement.append(style);
  });
  for (const [paper] of PAPERS)
    for (const [kind, rocket] of [SHEETS[1]!, SHEETS[4]!, SHEETS[6]!]) {
      await page.goto(`${URL}?sheet=${kind}&rocket=${rocket}&paper=${paper}`);
      await expect(page.locator("#paper-inner .kazoku-page")).toBeVisible();
      const got = await page.locator("#paper-inner .kazoku-body").evaluate((body, mm) => {
        const svg = body.querySelector("svg")!;
        const box = svg.viewBox.baseVal;
        const scaled = new DOMMatrix(getComputedStyle(document.querySelector("#paper-inner")!).transform).a;
        const area = body.getBoundingClientRect();
        const frame = svg.getBoundingClientRect();
        const slack = 0.5 / mm;
        const inside = [...svg.querySelectorAll("text")].every((text) => {
          const b = text.getBoundingClientRect();
          return b.left >= frame.left - slack && b.top >= frame.top - slack && b.right <= frame.right + slack && b.bottom <= frame.bottom + slack;
        });
        return { scale: Math.min((area.width * mm) / scaled / box.width, (area.height * mm) / scaled / box.height), inside };
      }, MM);
      expect(got.scale, `${kind} ${paper}: the picture's scale`).toBeGreaterThan(0.99);
      expect(got.scale, `${kind} ${paper}`).toBeLessThan(1.01);
      expect(got.inside, `${kind} ${paper}: the text is inside the picture`).toBe(true);
    }
});

test("Print / save PDF opens a print-only copy, calls window.print, and removes the copy afterwards", async ({ page }) => {
  await open(page);
  await page.locator("#print").click();
  expect(await page.evaluate(() => Reflect.get(window, "__printed"))).toBe(1);
  await expect(page.locator("body > .kazoku-print-root .kazoku-sheet")).toHaveCount(1);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".kazoku-print-root")).toHaveCount(0);
});

test("the sheet speaks Japanese when the address asks, and follows the page's language when it changes", async ({ page }) => {
  await open(page, "sheet=colouring&rocket=long-march-5:cz-5&paper=letter&lang=ja");
  const sheet = page.locator("#paper-inner .kazoku-sheet");
  await expect(sheet.locator(".kazoku-title")).toHaveText("ちょうせい5ごう（長征5号）");
  await expect(sheet.locator(".kazoku-namelabel")).toHaveText("なまえ：");
  await expect(sheet.locator("svg [data-fact]").first()).toContainText("たかさは 56.97m");
  await expect(page.locator("#print")).toHaveText("いんさつ / PDFで ほぞん");
  await expect(page.locator("#kinds button").first()).toHaveText("ぬりえ");
  await expect(page.locator("#info")).toHaveText("US レター、よこむき、1ページ");
  await page.evaluate(() => (window as unknown as { uchusenLanguage: { set(lang: string): void } }).uchusenLanguage.set("en"));
  await expect(sheet.locator(".kazoku-title")).toHaveText("Long March 5");
  await expect(page.locator("#kinds button").first()).toHaveText("Colour it");
  await page.locator('#kinds button[data-kind="lineup"]').click();
  await page.evaluate(() => (window as unknown as { uchusenLanguage: { set(lang: string): void } }).uchusenLanguage.set("ja"));
  await expect(sheet.locator(".kazoku-title")).toHaveText("おなじ ものさしで ならべた ロケット");
  await expect(sheet.locator("svg [data-item-name]").first()).toContainText("ひと 1.8m");
});

test("the buttons are a finger wide and the page fits the screen", async ({ page }) => {
  await open(page);
  const small = await page.locator(".kids-picks button").evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().height < 47.5 || el.getBoundingClientRect().width < 47.5).length);
  expect(small).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const area = await page.locator("#paper").boundingBox();
  const first = await page.locator(".kazoku-page").first().boundingBox();
  expect(first!.width).toBeLessThanOrEqual(area!.width + 1);
});

test("no sheet shows a maker's name or a mark", async ({ page }) => {
  await open(page);
  for (const [kind, rocket] of SHEETS) {
    await page.goto(`${URL}?sheet=${kind}&rocket=${rocket}`);
    await expect(page.locator("#paper-inner .kazoku-page")).toBeVisible();
    const words = await page.locator("#paper-inner .kazoku-sheet").evaluate((node) => `${node.textContent ?? ""} ${node.querySelector("svg")?.innerHTML ?? ""}`);
    expect(words, `${kind} ${rocket}`).not.toMatch(/spacex|nasa\b|logo|wordmark|tesla|musk/i);
    await expect(page.locator("#paper-inner svg image")).toHaveCount(0);
  }
});

for (const [paper, wide, tall] of PAPERS) {
  for (const language of ["en", "ja"]) {
    test(`${paper}, ${language}: every kind of sheet prints to one page of the paper's size`, async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "page.pdf is Chromium's");
      test.skip(language === "ja" && (paper === "a3" || paper === "tabloid"), "Japanese is checked on A4 and Letter");
      test.setTimeout(240_000);
      await open(page, `sheet=colouring&rocket=electron:electron&paper=${paper}&lang=${language}`);
      for (const [kind, rocket] of SHEETS) {
        await page.locator(`#kinds button[data-kind="${kind}"]`).click();
        if (kind !== "lineup") await page.locator(`#rockets button[data-rocket="${rocket}"]`).click();
        await expect(page.locator("#paper-inner .kazoku-title")).not.toBeEmpty();
        await page.locator("#print").click();
        await page.emulateMedia({ media: "print", colorScheme: "light" });
        const pdf = readPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
        expect(pdf.pages, `${kind} ${rocket} ${paper} ${language}: pages`).toBe(1);
        const [w, h] = kind === "colouring" ? [tall, wide] : [wide, tall];
        expect(near(pdf.boxes[0]![0], w * PT) && near(pdf.boxes[0]![1], h * PT), `${kind} ${paper}: the page is ${pdf.boxes[0]} points`).toBe(true);
        await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
        await page.emulateMedia({ media: "screen", colorScheme: "light" });
      }
    });
  }
}
