import { topSpeed, withFigures } from "../model/fleet/figures.ts";
import { LEAVES, PITCH } from "../model/fleet/ship-parasol/fins.ts";
import { CARDS, HINGE } from "../model/fleet/ship-parasol/insets.ts";
import { FIGURES } from "../model/fleet/ship-parasol/performance.ts";
import { type Module, PARASOL_MODULES, PARASOL_VARIANTS } from "../model/fleet/ship-parasol/variants.ts";
import { blank, type Inspector, type Variant } from "./types.ts";

export const PARASOL_NAME = "ISV Parasol (placeholder / 仮称), SPX-??? (placeholder / 仮登録番号)";
const FICTION = "A design of this package, with no source.";
const metres = (m: number) => blank<number>(FICTION, `${m} m, as designed`);
const common = {
  status: "fictional" as const,
  firstWord: "Planned first flight / 初飛行の予定",
  firstFlight: blank<string>(FICTION, "Planned / 計画中"),
  view: { tiltMax: 90 },
};
const forms: Record<string, [string, string]> = {
  parasol: ["", "A 900 m explorer built in space. The crew and instruments ride behind a dished dust shield. Three banks of radiators unfold around the lattice spine."],
  "parasol-cutaway": ["Crew cutaway / 乗員区画の断面", "The three drums open on one side to show the decks and service shaft."],
  "parasol-stowed": ["Fins folded / 放熱板を折りたたんだ状態", "The four leaves of each bank fold flat against one another along the spine."],
  "parasol-separated": ["Modules separated / 各モジュールを分離", "The shield, survey section, probes, crew drums, radiators, tanks, pods and drive stand clear of their mounts."],
};

function inspector(parts: Module[]): Inspector {
  const places = Object.fromEntries(parts.map(({ slot, at }) => [slot, at]));
  const folded = parts.some((part) => part.suffix === "-stowed");
  const inset = (slot: string, name: string, distance: number, details: [string, number, number, number][]): Inspector["insets"][number] => {
    const [x, y, z] = places[slot];
    const labels = details.map(([label, dx, dy, dz], i) => ({
      n: i + 1, name: label, slot, at: [x + dx, y + dy, z + dz] as const,
    }));
    return { id: slot, name, slots: [slot], target: labels[0].at, direction: [1, 0.6, 1], distance, parts: labels };
  };
  return {
    places,
    sections: parts.map(({ slot, name, job, at: [x, y, z], height }) => {
      const reach = slot.startsWith("parasol-fin-") && !folded ? LEAVES * PITCH / (2 * Math.hypot(x, z)) : 0;
      return {
        id: slot, name, job, slot, at: [x * (1 + reach), y + (slot === "parasol-shield" ? 50 : height / 2), z * (1 + reach)] as const,
        inside: slot === "parasol-crew",
      };
    }),
    spec: withFigures([
      { name: "Length", value: "900 m" },
      { name: "Dust shield", value: "164 m across / 直径164 m" },
      { name: "Crew", value: "48" },
      { name: "Main drive", value: "Magnetic nozzle / 磁気ノズル" },
      { name: "Peak speed", value: `${topSpeed(FIGURES).toFixed(3)} c` },
      { name: "Radiators", value: "3 banks of 4 leaves, 120° apart / 4枚ずつ3列、120°間隔" },
      { name: "Survey craft", value: "2 probes / 探査機2機" },
    ], FIGURES).map(({ name, value, note }) => [name, note ? `${value} (${note})` : value] as const),
    notes: {
      propulsion: ["One magnetic nozzle and four manoeuvring pods. A radiation shield separates the drive from the crew."],
      construction: ["Assembled in space from the drive forward. The shield goes on last."],
      history: ["A fictional explorer. The name and registry are placeholders."],
      equipment: ["The survey booms carry dishes, horns and phased arrays. Each probe has its own dish and thrusters."],
    },
    insets: [
      inset("parasol-shield", "Dust shield / 防塵シールド", 180, [
        ["Tile / タイル", 0, 44, 40], ["Backplate / 背面板", 0, 31, 54], ["Brace / 支柱", 0, 13, 51],
      ]),
      inset("parasol-fin-1", "Radiator joint / 放熱板の蝶番", 34, [
        ["Pin / 軸", 0.8, 1, 0], ["Feed / 供給管", folded ? 2 : 0, 6, folded ? 0.8 : 1.2],
        ["Latch / 留め金", folded ? 18.3 : 0, 13, folded ? 0.8 : 17.5],
      ]),
      inset("parasol-survey", "Survey boom / 観測アーム", 55, [
        ["Dish / パラボラアンテナ", 0, 21, 32], ["Horn / ホーンアンテナ", -3, 17, 32], ["Array / アレイアンテナ", 4, 17, 32],
      ]),
      inset("parasol-drive", "Drive / 主推進部", 85, [
        ["Coils / コイル", 0, 49, 12], ["Radiation shield / 放射線遮蔽板", 0, 74, 16], ["Nozzle / ノズル", 0, 1, 14],
      ]),
    ],
  };
}

function variant(id: string, parts: Module[]): Variant {
  const [form, note] = forms[id];
  return {
    ...common, id, rocket: "fleet-parasol", name: form ? `${PARASOL_NAME}, ${form}` : PARASOL_NAME, note,
    slots: parts.map(({ slot }) => slot),
    partIds: Object.fromEntries(parts.map((p) => [p.slot, `fleet-${p.slot}${p.suffix ?? ""}`])),
    inspector: inspector(parts),
    facts: {
      height: metres(900),
      diameter: id === "parasol-stowed" ? metres(164) : blank<number>(FICTION, "188 m across the circle through the radiator tips / 放熱板の先端を通る円の直径188 m"),
      parts: Object.fromEntries(parts.map(({ slot, height }) => [slot, metres(height)])),
      engines: { "parasol-drive": blank<string>(FICTION, "One magnetic nozzle / 磁気ノズル1基") },
      more: {},
    },
  };
}

export const PARASOL_SHIPS = Object.entries(PARASOL_VARIANTS).map(([id, parts]) => variant(id, parts));

const inset = (id: string, name: string, note: string, height: number, diameter: number, parts: Record<string, number>): Variant => ({
  ...common, id, name, note, rocket: "fleet-insets-parasol",
  slots: Object.keys(parts),
  partIds: Object.fromEntries(Object.keys(parts).map((slot) => [slot, `fleet-${slot}`])),
  facts: { height: metres(height), diameter: metres(diameter), parts: Object.fromEntries(Object.entries(parts).map(([slot, h]) => [slot, metres(h)])), engines: {}, more: {} },
});

export const PARASOL_INSETS = [
  inset(HINGE.id, HINGE.name, HINGE.note, 6, 4, Object.fromEntries(HINGE.parts.map((p) => [`${HINGE.id}-${p.n}`, p.size[1]]))),
  ...CARDS.map((card) => inset(card.id, card.name, card.name, card.height, card.diameter, { [card.id]: card.height })),
];

export const PARASOL_SLOT_NAMES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(PARASOL_MODULES.map((p) => [p.slot, p.name])),
  ...Object.fromEntries(HINGE.parts.map((p) => [`${HINGE.id}-${p.n}`, `${p.n}. ${p.name}`])),
  ...Object.fromEntries(CARDS.map((p) => [p.id, p.name])),
};
