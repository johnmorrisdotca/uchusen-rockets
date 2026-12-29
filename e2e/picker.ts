import { expect, type Page } from "@playwright/test";

/** Fold the floating picker before using the stage beneath it, as a reader does. */
export async function foldPicker(page: Page): Promise<void> {
  const picker = page.getByTestId("ship-picker-window");
  if (await picker.count() === 0) return;
  if (await picker.getAttribute("open") !== null) await picker.locator('button[data-act="fold"]').click();
  await expect(picker).not.toHaveAttribute("open", "");
}

export async function openPanel(page: Page, name: "choose" | "look" | "facts" | "flight") {
  const tab = page.getByTestId("panel-" + name);
  if (name === "flight") await openPanel(page, "look");
  const selected = name === "look" ? page.getByTestId("panel-parts") : tab;
  if (!(await tab.isVisible()) || (await selected.getAttribute("aria-selected")) !== "true") await tab.click();
}

export async function selectMaker(page: Page, maker: string) {
  await openPanel(page, "choose");
  const select = page.getByTestId("makers");
  if (await select.inputValue() !== maker) await select.selectOption(maker);
}

export async function openControl(page: Page, id: string) {
  if (id.startsWith("variant-")) await openPanel(page, "choose");
  if (/^(look|show|form|view|engines|beside|panel)-/.test(id) && !["panel-choose", "panel-facts", "panel-look"].includes(id)) {
    if (!(await page.getByTestId("panel-look").evaluate((tab) => tab.getAttribute("aria-selected") === "true"))) await openPanel(page, "look");
    if (!id.startsWith("panel-")) await openPanel(page, "look");
  }
}
