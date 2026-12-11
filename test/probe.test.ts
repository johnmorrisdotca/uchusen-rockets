import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

type Fake = { calls: string[]; lost: number };

/** A page whose canvas answers `getContext` as a browser with the given renderer would. */
function pageWith(kinds: Record<string, string | null>): Fake {
  const fake: Fake = { calls: [], lost: 0 };
  const context = (renderer: string) => ({
    getExtension: (name: string) => (name === "WEBGL_debug_renderer_info" ? { UNMASKED_RENDERER_WEBGL: 1 } : name === "WEBGL_lose_context" ? { loseContext: () => fake.lost++ } : null),
    getParameter: () => renderer,
  });
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 300,
      height: 150,
      getContext: (type: string) => {
        fake.calls.push(type);
        const renderer = kinds[type];
        return renderer ? context(renderer) : null;
      },
    }),
  };
  return fake;
}

type Listeners = Map<string, Array<() => void>>;

/** A page whose WebGL can be off, then on, and that keeps the probe's retry listeners. */
function failingPage(): { listeners: Listeners; state: { visibilityState: string; webgl: boolean } } {
  const listeners: Listeners = new Map();
  const listen = (key: string, fn: () => void) => {
    const list = listeners.get(key) ?? [];
    list.push(fn);
    listeners.set(key, list);
  };
  const state = { visibilityState: "visible", webgl: false };
  const page = {
    get visibilityState() { return state.visibilityState; },
    createElement: () => ({
      width: 300,
      height: 150,
      addEventListener: (type: string, fn: () => void) => listen(type, fn),
      getContext: () => {
        if (!state.webgl) return null;
        return { getExtension: () => null, getParameter: () => "ANGLE (Apple, Apple M2, OpenGL 4.1)" };
      },
    }),
    addEventListener: (type: string, fn: () => void) => listen(`document:${type}`, fn),
  };
  (globalThis as { document?: unknown }).document = page;
  return { listeners, state };
}

const fire = (listeners: Listeners, key: string) => {
  for (const fn of listeners.get(key) ?? []) fn();
};

/** Each import sees the page it was given and has its own cached probe result. */
async function importProbe() {
  vi.resetModules();
  return import("../src/element/probe.ts");
}

describe("WebGL probe", () => {
  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as { document?: unknown }).document;
  });

  test("the WebGL probe makes one context for the whole page and lets it go at once", async () => {
    const fake = pageWith({ webgl2: "ANGLE (Apple, Apple M2, OpenGL 4.1)" });
    const { glProbe, probeCount } = await importProbe();
    assert.equal(probeCount(), 0);
    const first = glProbe();
    for (let i = 0; i < 20; i++) assert.equal(glProbe(), first);
    assert.deepEqual(first, { works: true, software: false });
    assert.equal(probeCount(), 1);
    assert.deepEqual(fake.calls, ["webgl2"]);
    assert.equal(fake.lost, 1);
  });

  test("a failed WebGL probe is asked again when the page is shown or a context is restored", async () => {
    const shown = failingPage();
    const shownProbe = await importProbe();
    assert.equal(shownProbe.glProbe().works, false);
    assert.equal(shownProbe.probeCount(), 1);
    assert.equal(shownProbe.glProbe().works, false);
    assert.equal(shownProbe.probeCount(), 1);
    shown.state.visibilityState = "hidden";
    fire(shown.listeners, "document:visibilitychange");
    assert.equal(shownProbe.probeCount(), 1);
    shown.state.webgl = true;
    fire(shown.listeners, "document:visibilitychange");
    assert.equal(shownProbe.probeCount(), 1);
    shown.state.visibilityState = "visible";
    fire(shown.listeners, "document:visibilitychange");
    assert.deepEqual(shownProbe.glProbe(), { works: true, software: false });
    assert.equal(shownProbe.probeCount(), 2);
    fire(shown.listeners, "document:visibilitychange");
    assert.equal(shownProbe.probeCount(), 2);

    const restored = failingPage();
    const restoredProbe = await importProbe();
    assert.equal(restoredProbe.glProbe().works, false);
    assert.equal(restoredProbe.probeCount(), 1);
    restored.state.webgl = true;
    fire(restored.listeners, "webglcontextrestored");
    assert.deepEqual(restoredProbe.glProbe(), { works: true, software: false });
    assert.equal(restoredProbe.probeCount(), 2);
  });

  test("a software renderer is named, a WebGL1-only browser works, and a context that throws or is null is a failure", async () => {
    const software = pageWith({ webgl2: "Google SwiftShader" });
    const soft = await importProbe();
    assert.deepEqual(soft.glProbe(), { works: true, software: true });
    assert.deepEqual(software.calls, ["webgl2"]);

    const one = pageWith({ webgl: "llvmpipe (LLVM 15.0.7, 256 bits)" });
    const webgl1 = await importProbe();
    assert.deepEqual(webgl1.glProbe(), { works: true, software: true });
    assert.deepEqual(one.calls, ["webgl2", "webgl"]);

    failingPage();
    const nothing = await importProbe();
    assert.deepEqual(nothing.glProbe(), { works: false, software: false });
    assert.equal(nothing.probeCount(), 1);

    (globalThis as { document?: unknown }).document = {
      createElement: () => ({
        width: 300,
        height: 150,
        addEventListener: () => undefined,
        getContext: () => {
          throw new Error("the browser refused a context");
        },
      }),
      addEventListener: () => undefined,
    };
    const thrown = await importProbe();
    assert.deepEqual(thrown.glProbe(), { works: false, software: false });
    assert.equal(thrown.probeCount(), 1);
  });

  test("a null context that was only a moment's is asked again once after a short wait, and a second failure is kept", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const page = failingPage();
    const probe = await importProbe();
    let told = 0;
    probe.afterProbeRetry(() => { told++; });
    assert.equal(probe.glProbe().works, false);
    assert.equal(probe.probeCount(), 1);
    assert.equal(probe.glProbe().works, false, "inside the wait the failure is reused");
    assert.equal(probe.probeCount(), 1);
    // the browser gives a context back after a moment: the elements are told, and the next look works
    page.state.webgl = true;
    vi.advanceTimersByTime(1000);
    assert.equal(told, 1, "the elements that fell back are told to look again");
    assert.deepEqual(probe.glProbe(), { works: true, software: false });
    assert.equal(probe.probeCount(), 2);

    // a failure that stays: asked again once, and then kept (no timer keeps asking)
    const stays = failingPage();
    const second = await importProbe();
    let toldTwice = 0;
    second.afterProbeRetry(() => { toldTwice++; });
    assert.equal(second.glProbe().works, false);
    vi.advanceTimersByTime(1000);
    assert.equal(toldTwice, 1);
    assert.equal(second.glProbe().works, false);
    assert.equal(second.probeCount(), 2);
    vi.advanceTimersByTime(10_000);
    assert.equal(toldTwice, 1, "the second failure is kept: nothing asks a third time");
    assert.equal(second.glProbe().works, false);
    assert.equal(second.probeCount(), 2);
    assert.ok(stays);
  });
});
