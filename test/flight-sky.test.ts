import { applyParams } from "@johnmorrisdotca/kazoku-ui/address-state";
import { Color, DepthTexture, DirectionalLight, Group, PerspectiveCamera, Texture, type WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { choices, readSky, skyAddress } from "../demo/sky-address.ts";
import { WORDS } from "../demo/words.ts";
import { FlightSky } from "../src/replay/flight-sky.ts";
import { type FlightWeather, orbitalSky, skySettings } from "../src/replay/weather.ts";

describe("the sky on a flight or at the yard", () => {
  it("keeps each choice on a reload, leaving the defaults out of the address", () => {
    for (const sky of choices.sky) for (const time of choices.time) {
      const choice = { sky, time };
      const search = applyParams("?sky=clouds&time=night&speed=4", skyAddress(choice));
      const params = new URLSearchParams(search);
      expect(params.get("sky")).toBe(sky === "clear" ? null : sky);
      expect(params.get("time")).toBe(time === "day" ? null : time);
      expect(params.get("speed")).toBe("4");
      expect(readSky(params)).toEqual(choice);
    }
    expect(readSky(new URLSearchParams("sky=rain&time=noon"))).toEqual({ sky: "clear", time: "day" });
  });

  it("offers both rows in both languages", () => {
    const labels = (lang: "en" | "ja") => [
      WORDS[lang].sky, ...choices.sky.map((value) => WORDS[lang]["sky_" + value]),
      WORDS[lang].time, ...choices.time.map((value) => WORDS[lang]["time_" + value]),
    ];
    expect(labels("en")).toEqual(["Sky", "Clear", "Clouds", "Time of day", "Day", "Golden hour", "Dusk", "Night"]);
    expect(labels("ja")).toEqual(["空", "快晴", "雲あり", "時間帯", "昼", "ゴールデンアワー", "夕暮れ", "夜"]);
  });

  it("asks for a bank in metres and lights the lamps at night", () => {
    for (const time of choices.time) {
      expect(skySettings({ sky: "clouds", time })).toEqual({ weather: "low", time, lamps: time === "night", cloudBase: 420, cloudTop: 700 });
    }
    expect(skySettings({ sky: "clear", time: "night" })).toMatchObject({ weather: "clear", lamps: true });
  });

  it("blends the same way in both directions, easing at both ends", () => {
    expect([0, 2.2, 4.5, 24, 400].map(orbitalSky)).toEqual([0, 0, 1, 1, 1]);
    expect(orbitalSky(2.775)).toBeCloseTo(0.15625);
    expect(orbitalSky(3.35)).toBeCloseTo(0.5);
    expect(orbitalSky(3.925)).toBeCloseTo(0.84375);
  });

  it("changes the sky once, stops drift for reduced motion and draws air at the eye's height", () => {
    const renderer = {
      getPixelRatio: () => 1, setRenderTarget: vi.fn(), clear: vi.fn(), render: vi.fn(), autoClear: false,
      getClearAlpha: () => 1, setClearAlpha: vi.fn(),
    } as unknown as WebGLRenderer;
    const heights: number[] = [];
    const sky = {
      dome: new Group(), sun: new DirectionalLight(), environment: new Texture(),
      set: vi.fn(), aim: vi.fn(), drift: vi.fn(), dispose: vi.fn(),
      air: vi.fn((_renderer: WebGLRenderer, eye: PerspectiveCamera, depth: Texture) => {
        heights.push(eye.position.y);
        expect(depth).toBeInstanceOf(DepthTexture);
      }),
    };
    const create = vi.fn<FlightWeather["createSky"]>(() => sky);
    const weather = new FlightSky(renderer, create, { sky: "clear", time: "day" });
    expect(weather.groundFade(1.2)).toBe(0);
    expect(create).toHaveBeenCalledWith(renderer, skySettings({ sky: "clear", time: "day" }));
    weather.drift(0.05, false);
    weather.set({ sky: "clouds", time: "dusk" });
    expect([0.3, 0.7, 0.8, 1.2, 2.2, 3.35, 4.5, 6, 24].map((km) => weather.groundFade(km))).toEqual([0, 0, 0.5, 1, 1, 0.5, 0, 0, 0]);
    weather.set({ sky: "clouds", time: "dusk" });
    expect(sky.set).toHaveBeenCalledTimes(1);
    expect(sky.set).toHaveBeenCalledWith(skySettings({ sky: "clouds", time: "dusk" }));
    weather.drift(0.05, true);
    weather.drift(0.05, false);
    expect(sky.drift).toHaveBeenCalledTimes(1);
    const camera = new PerspectiveCamera();
    camera.position.y = 12;
    for (const height of [300, 470, 750, 470, 300]) {
      weather.begin(640, 360);
      weather.finish(camera, height);
    }
    expect(heights).toEqual([300, 470, 750, 470, 300]);
    expect(camera.position.y).toBe(12);
    const fire = { x: 0, y: 200, z: 0, w: 3000, color: new Color() };
    weather.set({ sky: "clouds", time: "night" });
    weather.begin(200, 120, false);
    weather.finish(camera, 250, false, fire);
    expect(renderer.setClearAlpha).toHaveBeenCalledWith(0);
    expect(renderer.setClearAlpha).toHaveBeenLastCalledWith(1);
    weather.begin(200, 120, false);
    weather.finish(camera, 600, false, { ...fire, y: 550 });
    expect(renderer.setClearAlpha).toHaveBeenCalledTimes(2);
    expect(sky.air).toHaveBeenCalledTimes(7);
    for (const kind of choices.sky) {
      weather.set({ sky: kind, time: "night" });
      heights.length = 0;
      for (const height of [2200, 3350, 4500, 8000, 4500, 3350, 2200]) {
        weather.begin(640, 360);
        weather.finish(camera, height);
      }
      expect(heights).toEqual([2200, 3350, 3350, 2200]);
    }
    expect(renderer.setClearAlpha).toHaveBeenCalledTimes(10);
    weather.dispose();
    expect(sky.dispose).toHaveBeenCalledTimes(1);
  });
});
