import { OrthographicCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { covers, fitScale, hull, layout, placeLabel } from "../demo/compare-layout.ts";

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

  it("berths lying craft longest first in depth, with standing items in front", () => {
    const long = { ...ship, width: 1850, depth: 220 };
    const items = [rocket, ship, rocket, long, { ...ship, width: 400 }];
    const { spots, yaw, elevation } = layout(items);
    expect(spots[0].x).toBeLessThan(spots[2].x);
    expect(spots[0].z).toBe(spots[2].z);
    expect(spots[1].x).toBe(spots[3].x);
    expect(spots[3].z).toBeLessThan(spots[4].z);
    expect(spots[4].z).toBeLessThan(spots[1].z);
    expect(spots[1].z).toBeLessThan(spots[0].z);
    expect(yaw).toBeGreaterThan(0);
    expect(elevation).toBeGreaterThan(layout([rocket]).elevation);
    const fleet = layout(Array.from({ length: 7 }, () => long));
    const fit = fitScale(662, 378, fleet, fleet.yaw, fleet.elevation, 0);
    expect(long.width * Math.cos(fleet.yaw) * fit.unit).toBeGreaterThan(330);
  });

  it("leaves room for every footprint to spin on its spot", () => {
    const items = [rocket, ship, { ...rocket, width: 125, depth: 125, height: 330 }, ship];
    const { spots, height } = layout(items, true);
    expect(height).toBe(330);
    const reach = items.map((item) => Math.hypot(item.width, item.depth) / 2);
    for (const [i, a] of spots.entries()) {
      for (let j = 0; j < i; j++) expect(Math.hypot(a.x - spots[j].x, a.z - spots[j].z)).toBeGreaterThan(reach[i] + reach[j]);
    }
  });

  it("centres the eight corners of each box together at the largest common scale", () => {
    const bridge = { width: 2700, depth: 35, height: 227, back: true };
    const axis = new Vector3(0, 1, 0);
    const camera = new OrthographicCamera();
    for (const items of [[rocket, bridge, rocket], [ship, ship, rocket], [rocket, rocket]]) {
      for (const spin of [0, 0.71]) {
        const frame = layout(items, spin !== 0);
        for (const [width, height, head] of [[328, 316, 54], [718, 436, 0]]) {
          const w = width - 56;
          const h = height - head - 58;
          for (let turn = 0; turn <= 24; turn++) {
            const yaw = turn * Math.PI / 12;
            const tilt = frame.elevation;
            const fit = fitScale(w, h, frame, yaw, tilt, spin);
            camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
            camera.lookAt(0, 0, 0);
            camera.updateMatrixWorld();
            const xs: number[] = [];
            const ys: number[] = [];
            for (const [i, item] of items.entries()) {
              const { x, z } = frame.spots[i];
              for (const side of [-0.5, 0.5]) for (const end of [-0.5, 0.5]) for (const y of [0, item.height]) {
                const point = new Vector3(side * item.width, y, end * item.depth).applyAxisAngle(axis, spin);
                point.add(new Vector3(x, 0, z)).applyMatrix4(camera.matrixWorldInverse);
                xs.push((point.x - fit.x) * fit.unit);
                ys.push((point.y - fit.y) * fit.unit);
              }
            }
            expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs), 6);
            expect(Math.min(...ys)).toBeCloseTo(-Math.max(...ys), 6);
            expect(Math.max(Math.max(...xs) * 2 / w, Math.max(...ys) * 2 / h)).toBeCloseTo(1, 6);
          }
        }
      }
    }
  });

  it("keeps every name off every model and off the other names", () => {
    const box = (x: number, top: number, wide: number) => hull([[x, top], [x + wide, top], [x + wide, 160], [x, 160]]);
    const models = [box(20, 20, 40), box(70, 40, 40), box(120, 60, 100)];
    const used: Parameters<typeof placeLabel>[0] = [];
    const placed = models.map((own) => placeLabel(used, models, own, 340, 260, 0, 90, 28)!);
    for (const [i, rect] of placed.entries()) {
      expect(rect).toBeDefined();
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(340);
      for (const outline of models) expect(covers(rect, outline)).toBe(false);
      for (const other of placed.slice(0, i)) expect(covers(rect, hull([[other.x, other.y], [other.x + other.width, other.y], [other.x, other.y + other.height], [other.x + other.width, other.y + other.height]]))).toBe(false);
    }
    expect(placed[0].lead).toBeUndefined();
  });

  it("draws a line back from a name that had to move away, and gives none where there is no room", () => {
    const own = hull([[100, 40], [110, 40], [110, 100], [100, 100]]);
    const wall = hull([[0, 100], [220, 100], [220, 130], [0, 130]]);
    const beside = [hull([[40, 0], [96, 0], [96, 100], [40, 100]]), hull([[114, 0], [170, 0], [170, 100], [114, 100]]), hull([[96, 0], [114, 0], [114, 36], [96, 36]])];
    const far = placeLabel([], [own, wall, ...beside], own, 220, 220, 0, 60, 20)!;
    const [, , x, y] = far.lead!;
    expect(covers({ x, y, width: 0, height: 0 }, own, 0.5)).toBe(true);
    expect(covers(far, wall)).toBe(false);
    expect(placeLabel([], [hull([[0, 0], [220, 0], [220, 220], [0, 220]])], own, 220, 220, 0, 60, 20)).toBeUndefined();
  });

  it("outlines a slanting box tightly", () => {
    const slant = hull([[0, 0], [100, 50], [100, 60], [0, 10], [50, 30]]);
    expect(slant).toHaveLength(4);
    expect(covers({ x: 60, y: 0, width: 30, height: 20 }, slant)).toBe(false);
    expect(covers({ x: 40, y: 20, width: 20, height: 10 }, slant)).toBe(true);
  });
});
