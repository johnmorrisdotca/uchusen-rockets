// The Vega-C. The whole and the fairing are ESA's, the motors are their maker's, and the first flight is the article's.
import { blank, type Figure, type Variant } from "./types.ts";

const E = "esa-vega-c" as const;
const A = "avio-vega-c" as const;
const W = "wikipedia-vega-c" as const;
const m = (value: number, source: Figure["source"], extra: Partial<Figure> = {}): Figure => ({ value, source, ...extra });
const said = (value: string, extra: Partial<Figure<string>> = {}): Figure<string> => ({ value, source: W, ...extra });

export const VEGA_C_SECOND_DIAMETER = m(2.3, A, { others: [{ value: 2.4, source: W, note: "The article\'s figure." }] });
export const VEGA_C_THIRD_DIAMETER = m(1.9, A);
export const VEGA_C_FOURTH_DIAMETER = m(2, A, { others: [{ value: 2.18, source: W, note: "The article\'s figure." }] });
export const VEGA_C_FAIRING_DIAMETER = m(3.3, E);

export const VEGA_C_VARIANTS: readonly Variant[] = [
  {
    id: "vega-c",
    rocket: "vega-c",
    name: "Vega-C",
    status: "flown",
    firstFlight: said("2022-07-13"),
    slots: ["first-stage", "adapter", "second-stage", "upper-interstage", "third-stage", "fourth-stage", "fairing"],
    note: "Three solid stages and the small liquid AVUM+ on top. The nozzles of the second and third stages are hidden in the rings below them, and most of the AVUM+ is inside the foot of the fairing. The motors' lengths and widths are sourced; the length of the two rings, how much of each stage shows, the fairing's outline, the engines' size and the paint are judged from ESA's drawing and a photograph of a model on show. No name, flag or mark is drawn.",
    facts: {
      height: m(34.8, "esa-vega-c-smile", { note: "ESA's drawing. Its page says nearly 35 m." }),
      diameter: m(3.4, A),
      parts: {
        "first-stage": m(13.5, A, { note: "The P120C motor.", others: [{ value: 13.38, source: W, note: "The article\'s figure." }] }),
        adapter: blank("No source read here gives it: 2.6 m is drawn, judged from ESA's drawing."),
        "second-stage": m(7.6, A, { note: "The Zefiro 40 motor.", others: [{ value: 8.07, source: W, note: "The article\'s figure." }] }),
        "upper-interstage": blank("No source read here gives it: 1.4 m is drawn, judged from ESA's drawing."),
        "third-stage": m(3.9, A, { note: "The Zefiro 9 motor.", others: [{ value: 4.12, source: W, note: "The article\'s figure." }] }),
        "fourth-stage": m(2.04, W, { note: "The AVUM+." }),
        fairing: blank("ESA says only that it is over 9 m tall: 9 m is drawn."),
      },
      engines: { "first-stage": said("1 P120C solid motor"), "second-stage": said("1 Zefiro 40 solid motor"), "third-stage": said("1 Zefiro 9 solid motor"), "fourth-stage": said("1 RD-843") },
      more: {},
    },
  },
];
