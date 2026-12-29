import { expect } from "@playwright/test";
import { test } from "./base.ts";

for (const width of [1600, 1280, 1024, 768, 390]) {
  test(`the rocket page fits at ${width} px`, async ({ page }, info) => {
    test.skip(info.project.name !== "chromium-desk", "Once per width");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/uchusen-rockets/?picker=off&wide=off&spin=still");
    await expect(page.getByTestId("panel-choose")).toHaveAttribute("aria-controls", "group-choose");
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const header = box("main > header");
      const site = box(".fam-site");
      const tabs = box(".fam-tabs");
      const rockets = box("#rockets");
      const stage = box("#main-view .stage-box");
      const panel = box("#main-view .panel");
      return {
        main: box("main").width,
        column: site.width,
        viewport: document.documentElement.clientWidth,
        left: site.left,
        right: site.right,
        headerLeft: header.left,
        headerRight: header.right,
        sloganLeft: box("header .slogan").left,
        tabsLeft: tabs.left,
        tabsRight: tabs.right,
        pageLeft: rockets.left,
        pageRight: rockets.right,
        gap: stage.top - tabs.bottom,
        stageWidth: stage.width,
        stageBottom: stage.bottom,
        panelWidth: panel.width,
        panelTop: panel.top,
        panelBottom: panel.bottom,
      };
    });
    if (width === 1600) {
      expect(layout.main).toBe(1132);
      expect(layout.column).toBe(1100);
    }
    expect(layout.left).toBeCloseTo(layout.viewport - layout.right, 0);
    expect(layout.headerLeft).toBe(layout.left);
    expect(layout.headerRight).toBe(layout.right);
    expect(layout.sloganLeft).toBe(layout.left);
    // Both rows sit inside the same one-pixel border.
    expect(layout.tabsLeft).toBe(layout.left + 1);
    expect(layout.tabsRight).toBe(layout.right - 1);
    expect(layout.pageLeft).toBe(layout.tabsLeft);
    expect(layout.pageRight).toBe(layout.tabsRight);
    if (width === 1280) {
      expect(layout.gap).toBe(28);
      expect(layout.stageWidth).toBe(618);
      expect(layout.panelWidth).toBe(400);
      expect(layout.stageBottom).toBeLessThanOrEqual(900);
      expect(layout.panelBottom).toBeLessThanOrEqual(900);
    }
    if (width <= 768) expect(layout.panelTop).toBeGreaterThanOrEqual(layout.stageBottom);

    for (const name of ["look", "choose", "facts"]) {
      const tab = page.getByTestId("panel-" + name);
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      const reading = await page.evaluate(() => {
        const root = document.documentElement;
        const controls = [...document.querySelectorAll("#main-view .panel :is(button, select, input, a)")];
        const visible = controls.filter((control) => control.getClientRects().length);
        return {
          overflow: root.scrollWidth - root.clientWidth,
          shortest: Math.min(...visible.map((control) => control.getBoundingClientRect().height)),
        };
      });
      expect(reading.overflow, name).toBeLessThanOrEqual(0);
      if (width === 390) expect(reading.shortest, name).toBeGreaterThanOrEqual(44);
    }
  });
}
