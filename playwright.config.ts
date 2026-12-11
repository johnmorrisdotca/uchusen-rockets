// The demo's own tests: a real browser, real taps. `pnpm test:demo` builds the site and runs them.
// The server is scripts/dev.ts on port 8276, at the site's real address /uchusen-rockets/: this package's block of ports is 8275 to 8299, and tests use 8276.
import { defineConfig, devices } from "@playwright/test";
import { SOFTWARE_GL_ARGS } from "@johnmorrisdotca/kazoku-ui/testing";

const port = Number(process.env.TEST_PORT ?? 8276);
if (!Number.isInteger(port) || port < 8275 || port > 8299) {
  throw new Error("TEST_PORT must be a port from 8275 to 8299.");
}
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
// Every WebGL page is drawn in software (SwiftShader), never on the machine's graphics card: a test run once panicked a Mac's graphics driver.
const gl = { launchOptions: { args: [...SOFTWARE_GL_ARGS] } };
// WebKit has no software switch, and every page here can draw WebGL, so off CI it runs nothing; CI (a hosted runner, no graphics card) plays them.
const webkitPages = process.env.CI ? undefined : /.*/;

// CI splits the suite so no one job runs past about half an hour: DEMO_SET=freeze is the graphics-memory file alone (it takes half the time of everything else together), DEMO_SET=rest is every other file. Left out, every file runs.
const set = process.env.DEMO_SET;
const testMatch = set === "freeze" ? /[\\/]freeze\.demo\.ts$/ : set === "rest" ? /^(?!.*[\\/]freeze\.demo\.ts$).*\.demo\.(ts|mjs)$/ : "*.demo.{ts,mjs}";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "@johnmorrisdotca/kazoku-ui/testing/global-setup",
  testMatch,
  fullyParallel: true,
  forbidOnly: true,
  // A hosted runner has two cores and draws 3D in software: one test at a time, with room for it.
  workers: 1,
  timeout: process.env.CI ? 240_000 : 120_000,
  // A hosted runner draws in software at about half a Mac's speed, and one that is slow is twice as slow again: a check that waits for the address, the 3D view or a rebuilt picture was cut off at the default 5 s there, and passed when run again.
  expect: { timeout: process.env.CI ? 30_000 : 5_000 },
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}`, headless: true, reducedMotion: "reduce", locale: "en-US" },
  webServer: { command: "node scripts/dev.ts", env: { PORT: String(port) }, url: `http://127.0.0.1:${port}/uchusen-rockets/`, reuseExistingServer: false },
  projects: [
    { name: "chromium-desk", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, ...gl } },
    { name: "chromium-phone", use: { ...devices["Desktop Chrome"], ...phone, ...gl } },
    // WebKit on a desktop viewport with touch: `isMobile` is Chromium's to honour.
    { name: "webkit-phone", use: { ...devices["Desktop Safari"], viewport: phone.viewport, hasTouch: true }, testIgnore: webkitPages },
    // WebKit has no software switch. A desk viewport, the same 1280 by 900 as chromium-desk, with no touch.
    { name: "webkit-desk", use: { ...devices["Desktop Safari"], viewport: { width: 1280, height: 900 } }, testIgnore: webkitPages },
  ],
});
