// Flight paths: where each real flight's stack, booster and ship were at any second from liftoff to the end, how they were turned, and what each point rests on. Pure: no DOM, no three.js, no dependency. A flight's data is loaded on its own, when it is asked for.
export { FLIGHT_PATHS, loadFlightPath } from "./catalogue.ts";
export type { FlightPathEntry, FlightPathId } from "./catalogue.ts";
export { craftAt, emptyState } from "./state.ts";
export type { Basis, CraftState, Ending, FlightCraft, FlightEvent, FlightPath, Track, Tumble, Vehicle } from "./types.ts";
