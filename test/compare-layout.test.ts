import { OrthographicCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { covers, fitScale, hull, layout, placeLabels, type Point } from "../demo/compare-layout.ts";

const rocket = { width: 10, depth: 12, height: 120, back: false };
const ship = { width: 180, depth: 42, height: 30, back: true, space: true };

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

  it("keeps the camera low over a ground, and looks down on ships", () => {
    const bridge = { width: 2200, depth: 90, height: 227, back: true };
    expect(layout([rocket, bridge]).elevation).toBeLessThan(layout([rocket, ship]).elevation / 2);
    expect(layout([bridge]).elevation).toBeLessThan(layout([ship]).elevation / 2);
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

  const block = (x: number, top: number, wide: number, tall: number) => hull([[x, top], [x + wide, top], [x + wide, top + tall], [x, top + tall]]);
  const rectOf = (box: { x: number; y: number; width: number; height: number }) => block(box.x, box.y, box.width, box.height);
  // seven ships as they lie on a desk: long, slanting, the longest at the back
  const fleet = [[60, 40, 560, 34], [50, 110, 540, 40], [70, 175, 500, 26], [200, 250, 190, 14], [220, 295, 170, 24], [240, 335, 130, 24], [235, 375, 130, 30]]
    .map(([x, y, long, thick]): Point[] => hull([[x, y], [x + long, y + long * 0.12], [x + long, y + long * 0.12 + thick], [x, y + thick]]));
  const sizes = fleet.map(() => ({ w: 130, h: 36 }));
  // the middle of a slanting outline's length, from between its two left corners to between its two right ones
  const middle = (outline: readonly Point[]): [Point, Point] => {
    const sorted = outline.toSorted(([a], [b]) => a - b);
    const mean = ([ax, ay]: Point, [bx, by]: Point): Point => [(ax + bx) / 2, (ay + by) / 2];
    return [mean(sorted[0], sorted[1]), mean(sorted[2], sorted[3])];
  };
  const place = (models: Point[][], boxes: { w: number; h: number }[], held: (Point | undefined)[], width: number, height: number) => placeLabels(models, models.map(middle), boxes, held, width, height, 0);

  it("holds a moved name for two seconds even when its line crosses a model", () => {
    const held: Point = [0, -80];
    const at = (now: number, other: Point[]) => {
      const models = [block(270, 150, 60, 20), other];
      return placeLabels(models, models.map(middle), [{ w: 60, h: 20 }, { w: 40, h: 20 }], [held], 600, 320, 0, true, now, [1000])[0]!;
    };
    const across = block(285, 115, 30, 10);
    expect(at(2999, across).held).toEqual(held);
    expect(at(3000, across).held).not.toEqual(held);
    expect(at(1001, block(290, 75, 20, 10)).held).not.toEqual(held);
  });

  it("gives a recently moved name first claim when two names meet", () => {
    const models = [block(100, 100, 40, 20), block(220, 100, 40, 20)];
    const held: Point[] = [[60, 0], [-60, 0]];
    const names = placeLabels(models, models.map(middle), [{ w: 50, h: 20 }, { w: 50, h: 20 }], held, 600, 320, 0, true, 2000, [0, 1500]);
    expect(names[1]!.held).toEqual(held[1]);
    expect(names[0]!.held).not.toEqual(held[0]);
  });

  it("gives all seven ships a name of their own, clear of every ship, name and line", () => {
    const names = place(fleet, sizes, [], 714, 500);
    for (const [i, name] of names.entries()) {
      expect(name).toBeDefined();
      for (const outline of fleet) expect(covers(name!, outline)).toBe(false);
      for (const other of names.slice(0, i)) expect(covers(name!, rectOf(other!))).toBe(false);
      if (!name!.lead) {
        expect(covers(name!, fleet[i], 20)).toBe(true);
        continue;
      }
      const [x1, y1, x2, y2] = name!.lead;
      expect(covers({ x: x2, y: y2, width: 0, height: 0 }, fleet[i], 0.5)).toBe(true);
      const points = Array.from({ length: 19 }, (_, step) => ({ x: x1 + (x2 - x1) * (step + 1) / 20, y: y1 + (y2 - y1) * (step + 1) / 20, width: 0, height: 0 }));
      for (const [j, outline] of fleet.entries()) if (j !== i) expect(points.some((point) => covers(point, outline, -0.5))).toBe(false);
      for (const [j, other] of names.entries()) if (j !== i) expect(points.some((point) => covers(point, rectOf(other!)))).toBe(false);
    }
  });

  it("keeps a name where it was from a model that moves", () => {
    const first = place(fleet, sizes, [], 714, 500);
    const moved = fleet.map((outline) => outline.map(([x, y]): Point => [x + 3, y + 2]));
    const next = place(moved, sizes, first.map((name) => name!.held), 714, 500);
    for (const [i, name] of next.entries()) expect(Math.hypot(name!.x - first[i]!.x - 3, name!.y - first[i]!.y - 2)).toBeLessThan(10);
    const under = place([block(100, 80, 100, 20)], [{ w: 60, h: 20 }], [], 320, 200)[0]!;
    const held = place([block(100, 80, 100, 20)], [{ w: 60, h: 20 }], [[0, -25]], 320, 200)[0]!;
    expect(under.y).toBeGreaterThan(100);
    expect(held.y).toBeLessThan(80);
  });

  it("draws a line back from a name that had to move away, and gives none where there is no room", () => {
    const own = block(100, 40, 10, 60);
    const beside = [block(30, 0, 66, 100), block(114, 0, 66, 100), block(96, 0, 18, 36), block(0, 100, 220, 30)];
    const far = place([own, ...beside], [{ w: 60, h: 20 }, ...beside.map(() => ({ w: 999, h: 20 }))], [], 220, 640)[0]!;
    const [, , x, y] = far.lead!;
    expect(covers({ x, y, width: 0, height: 0 }, own, 0.5)).toBe(true);
    expect(covers(far, beside[3])).toBe(false);
    expect(place([block(0, 0, 220, 220)], [{ w: 60, h: 20 }], [], 220, 220)).toEqual([undefined]);
  });

  it("outlines a slanting box tightly", () => {
    const slant = hull([[0, 0], [100, 50], [100, 60], [0, 10], [50, 30]]);
    expect(slant).toHaveLength(4);
    expect(covers({ x: 60, y: 0, width: 30, height: 20 }, slant)).toBe(false);
    expect(covers({ x: 40, y: 20, width: 20, height: 10 }, slant)).toBe(true);
  });
});
