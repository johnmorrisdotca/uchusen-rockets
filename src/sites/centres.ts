import { CENTRE_DATA } from "./centres-data.ts";
import type { Centre } from "./types.ts";

/**
 * The space agency centres and tracking stations in the package.
 *
 * @returns The shared, frozen records in the order of the source list.
 * @example
 * ```ts
 * import { centres } from "@johnmorrisdotca/uchusen-rockets/sites";
 *
 * const stations = centres().filter((place) => place.kind === "station");
 * console.log(stations.length); // 29
 * ```
 */
export function centres(): readonly Centre[] {
  if (Object.isFrozen(CENTRE_DATA)) return CENTRE_DATA;

  for (const place of CENTRE_DATA) {
    Object.freeze(place.name);
    Object.freeze(place.operator);
    Object.freeze(place.position);
    Object.freeze(place);
  }
  return Object.freeze(CENTRE_DATA);
}

/**
 * Look up an agency centre or tracking station by its id.
 *
 * @param id The lowercase id, such as "goldstone".
 * @returns The shared record, or undefined if the id is unknown.
 * @example
 * ```ts
 * import { centreById } from "@johnmorrisdotca/uchusen-rockets/sites";
 *
 * console.log(centreById("goldstone")?.network); // DSN
 * ```
 */
export function centreById(id: string): Centre | undefined {
  return centres().find((place) => place.id === id);
}
