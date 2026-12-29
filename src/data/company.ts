import type { CrewSpace } from "../model/fleet/company.ts";
import { ROOMS, type RoomKind } from "../model/fleet/detail.ts";

const ja: Record<RoomKind, string> = {
  bridge: "艦橋", cabin: "船室", quarters: "住民の居室", mess: "食堂・調理室", medical: "医務室", quarantine: "隔離室",
  engineering: "原子炉・推進制御室", workshop: "工作室", lifesupport: "生命維持装置室", stores: "倉庫",
  gym: "運動室", recreation: "娯楽室", garden: "水耕栽培室", lounge: "展望ラウンジ", school: "教室", plaza: "広場",
  airlock: "エアロック", suit: "宇宙服室", shelter: "放射線避難室",
};

export function roomName(kind: RoomKind, name = ROOMS[kind].name): string {
  return `${name} / ${ja[kind]}`;
}

export function position(at: CrewSpace["at"]): string {
  return `(${at.map((n) => Number(n.toFixed(2))).join(", ")}) m`;
}

export function companyRows(spaces: readonly CrewSpace[]): [string, string][] {
  return spaces.map((s) => [roomName(s.kind, s.name), `${s.deck} · ${position(s.at)} · ${s.serves} crew / 乗組員${s.serves}人`]);
}
