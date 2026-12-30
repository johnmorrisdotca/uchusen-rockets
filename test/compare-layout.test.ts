import { describe, expect, it } from "vitest";
import { fitScale, layout, placeLabel } from "../demo/compare-layout.ts";

const rocket = { width: 10, depth: 12, height: 120, back: false };
const ship = { width: 180, depth: 42, height: 30, back: true };

describe("the comparison in metres", () => {
  it("centres either row on its own and handles Clear", () => {
    expect(layout([]).spots).toEqual([]);
    expect(layout([ship]).spots).toEqual([{ x: 0, z: 0 }]);
    const { spots } = layout([rocket, rocket]);
    expect(spots[0].x).toBeCloseTo(-spots[1].x);
    expect(spots[0].z).toBe(0);
  });

  it("keeps the order within both rows and leaves room for every footprint to spin", () => {
    const items = [rocket, ship, { ...rocket, width: 125, depth: 125, height: 330 }, ship];
    const { spots, height } = layout(items);
    expect(height).toBe(330);
    expect(spots[0].x).toBeLessThan(spots[2].x);
    expect(spots[1].x).toBeLessThan(spots[3].x);
    expect(spots[1].z).toBeLessThan(spots[0].z);
    const reach = items.map((item) => Math.hypot(item.width, item.depth) / 2);
    for (const [i, a] of spots.entries()) {
      for (let j = 0; j < i; j++) expect(Math.hypot(a.x - spots[j].x, a.z - spots[j].z)).toBeGreaterThan(reach[i] + reach[j]);
    }
  });

  it("fits the whole turn on a phone at one scale", () => {
    const items = [rocket, ship, rocket];
    const { spots, height, radius } = layout(items);
    const tilt = Math.PI / 10;
    const unit = fitScale(270, 180, radius, height, tilt);
    expect(unit).toBeGreaterThan(0);
    for (const [i, { x, z }] of spots.entries()) {
      const reach = Math.hypot(x, z) + Math.hypot(items[i].width, items[i].depth) / 2;
      expect(reach * unit).toBeLessThanOrEqual(135.001);
      expect((reach * Math.sin(tilt) + height / 2 * Math.cos(tilt)) * unit).toBeLessThanOrEqual(90.001);
    }
    expect(fitScale(270, 180, 1, 90, 0)).toBe(2);
  });

  it("staggered labels stay inside the frame and a smaller one can give way", () => {
    const used: Parameters<typeof placeLabel>[0] = [];
    const put = (x: number) => placeLabel(used, 300, 100, x, 65, 35, 80, 30);
    expect(put(10)).toMatchObject({ x: 0, y: 69 });
    expect(put(12)).toMatchObject({ x: 0, y: 1 });
    expect(put(16)).toMatchObject({ x: 0, y: 35 });
    expect(put(20)).toBeUndefined();
    expect(put(299)).toMatchObject({ x: 220 });
    expect(put(301)).toBeUndefined();
  });
});
