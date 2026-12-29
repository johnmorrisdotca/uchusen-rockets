import { expect } from "@playwright/test";
import { ROCKETS } from "../src/rockets.ts";
import { test } from "./base.ts";
import { expectFlatCount } from "./still.ts";

test.use({ reducedMotion: "no-preference" });

for (const rocket of ["fleet-ship-03", "fleet-kaminari"]) {
  for (const { id: variant, slots } of ROCKETS[rocket].variants) {
    const show = slots.find((slot) => slot === "chute" || slot === "kit");
    if (!show) continue;
    const stowed = variant === "miyamoto-umbrella" || variant === "miyamoto-wing" || variant === "fleet-kaminari-ring";
    const fan = variant.endsWith("-fan");

    test(`${variant} in the ${show} view`, async ({ page, browserName }, info) => {
      test.skip(browserName !== "chromium", "The desk and phone pictures use the same renderer");
      const query = new URLSearchParams({ rocket, variant, show, look: "painted", view: fan ? "side" : "three-quarter", spin: "still", motion: "off", lights: "off", "sun-track": "off" });
      await page.goto(`/uchusen-rockets/?${query}`);
      const hero = page.getByTestId("hero");
      const canvas = hero.locator("canvas");
      await expect(hero).toHaveAttribute("data-state", "3d", { timeout: 90_000 });
      await expect(hero).toHaveAttribute("data-variant", variant);
      await expect(hero).toHaveAttribute("data-show", show);
      await expect(canvas).toHaveAttribute("data-moving", "false", { timeout: 90_000 });
      await expect(canvas).toHaveCSS("opacity", "1");

      if (stowed) {
        expect(await canvas.getAttribute("data-array-angle")).toBeNull();
      } else {
        await expect(canvas).toHaveAttribute("data-array-angle", "0.00,0.00");
        await hero.evaluate((node) => {
          node.setAttribute("sun", "1,1,1");
          node.setAttribute("sun-track", "on");
        });
        await expect(canvas).toHaveAttribute("data-array-angle", fan ? "-45.00,35.26" : "45.00,35.26", { timeout: 60_000 });
      }
      // The first joint can reach its target while the petals are still turning.
      await expectFlatCount(page, async () => Number(await canvas.getAttribute("data-frames")));
      const name = `${variant}-${info.project.name}.png`;
      await hero.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/${name}` : info.outputPath(name) });
    });
  }
}
