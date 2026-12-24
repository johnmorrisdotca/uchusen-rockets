// Makes the detailed models that this package draws itself, for the painted look, into models/. Run by hand, never by the build; the results are committed.
//
//   node scripts/make-detail.ts [the start of a file's name]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Part } from "./detail/kit.ts";
import type { Detail } from "./detail/paint.ts";
import { ARIANE } from "./detail/ariane.ts";
import { CAPSULES } from "./detail/capsules.ts";
import { CARGO } from "./detail/cargo.ts";
import { DELTA } from "./detail/delta.ts";
import { EARLY } from "./detail/early.ts";
import { ELECTRON } from "./detail/electron.ts";
import { H3 } from "./detail/h3.ts";
import { LONG_MARCH } from "./detail/longmarch.ts";
import { N1 } from "./detail/n1.ts";
import { NEW_GLENN } from "./detail/newglenn.ts";
import { SATURN } from "./detail/saturn.ts";
import { SATELLITES } from "./detail/satellites.ts";
import { SLS } from "./detail/sls.ts";
import { SOYUZ } from "./detail/soyuz.ts";
import { SHENZHOU } from "./detail/shenzhou.ts";
import { X_37B } from "./detail/x37b.ts";
import { BURAN } from "./detail/buran.ts";
import { SURVEYOR } from "./detail/surveyor.ts";
import { LUNA_9 } from "./detail/luna9.ts";
import { LUNOKHOD } from "./detail/lunokhod.ts";
import { CHANGE_5 } from "./detail/change5.ts";
import { VIKRAM } from "./detail/vikram.ts";
import { SLIM } from "./detail/slim.ts";
import { BLUE_MOON } from "./detail/bluemoon.ts";
import { STARSHIP_HLS } from "./detail/starshiphls.ts";
import { SPACEPLANES } from "./detail/spaceplanes.ts";
import { ATLAS, VULCAN } from "./detail/ula.ts";
import { VOSTOK } from "./detail/vostok.ts";
import { PROTON } from "./detail/proton.ts";
import { VEGA_C } from "./detail/vegac.ts";
import { ANTARES } from "./detail/antares.ts";
import { FIREFLY_ALPHA } from "./detail/fireflyalpha.ts";
import { PEGASUS } from "./detail/pegasus.ts";
import { NEUTRON } from "./detail/neutron.ts";
import { LONG_MARCH_3B } from "./detail/longmarch3b.ts";
import { DELTA_II } from "./detail/deltaii.ts";
import { H2 } from "./detail/h2.ts";
import { LONG_MARCH_2F } from "./detail/longmarch2f.ts";
import { LVM3 } from "./detail/lvm3.ts";
import { PSLV } from "./detail/pslv.ts";
import { ENERGIA } from "./detail/energia.ts";
import { NEW_SHEPARD } from "./detail/newshepard.ts";

const DETAILS: readonly Detail[] = [...SATURN, ...SLS, ...SOYUZ, ...N1, ...NEW_GLENN, ...DELTA, ...ARIANE, ...H3, ...ATLAS, ...VULCAN, ...ELECTRON, ...LONG_MARCH, ...SATELLITES, ...EARLY, ...VOSTOK, ...NEW_SHEPARD, ...PROTON, ...LONG_MARCH_2F, ...H2, ...DELTA_II, ...LVM3, ...PSLV, ...ENERGIA, ...VEGA_C, ...ANTARES, ...FIREFLY_ALPHA, ...PEGASUS, ...NEUTRON, ...LONG_MARCH_3B, ...CAPSULES, ...CARGO, ...SPACEPLANES, ...SHENZHOU, ...X_37B, ...BURAN, ...SURVEYOR, ...LUNA_9, ...LUNOKHOD, ...CHANGE_5, ...VIKRAM, ...SLIM, ...BLUE_MOON, ...STARSHIP_HLS];
const only = process.argv[2] ?? "";
let [triangles, bytes] = [0, 0];
for (const detail of DETAILS) {
  if (!detail.file.startsWith(only)) continue;
  const part = new Part();
  detail.make(part);
  const glb = await part.glb(detail.title, detail.changes);
  writeFileSync(join("models", `${detail.file}.glb`), glb);
  triangles += part.triangles;
  bytes += glb.byteLength;
  const { from, to, reach } = part.size;
  console.log(`${detail.file.padEnd(40)} ${String(part.triangles).padStart(7)} triangles ${String(Math.round(glb.byteLength / 1024)).padStart(5)} KB   ${from.toFixed(2)} to ${to.toFixed(2)} m, reaches ${reach.toFixed(2)} m`);
}
console.log(`${triangles} triangles, ${Math.round(bytes / 1024)} KB`);
