import { build } from "../src/build/index.ts";
import { loadFlightPath } from "../src/flightpath/catalogue.ts";
import { RAD } from "../src/flightpath/earth.ts";
import { craftAt } from "../src/flightpath/state.ts";
import { groundSpeed, type Launch, launchOf, leftNow, orbitOf } from "../src/launch/fly.ts";
import { adviceAt } from "../src/launch/judge.ts";
import { drawOrbit } from "../src/launch/orbit.ts";
import { LAUNCH_ROCKETS } from "../src/launch/rockets.ts";
import { adviceOf, clockText, kiloText, type Language, partText, pointText, say } from "../src/launch/words.ts";
import { dot, length } from "../src/physics/vector.ts";
import { everyFrame } from "./loop.ts";
import { act, canOpen, type Hand, height, moving, start, type Trip, tick } from "./return-flight.ts";
import { RETURN } from "./return-words.ts";
import { WORDS } from "./words.ts";

const get = <T extends HTMLElement = HTMLElement>(name: string): T => document.getElementById("rt-" + name) as T;
const tongue = (): Language => ((window as Window & { uchusenLanguage?: { lang?: string } }).uchusenLanguage?.lang === "ja" ? "ja" : "en");
function write(name: string, value: string): void {
  const node = get(name);
  if (node.textContent !== value) node.textContent = value;
}

function hint(launch: Launch, trip: Trip, lang: Language): string {
  const { phase, fly, wish } = trip;
  if (phase === "launch") return fly.n === 0 ? RETURN[lang].start : adviceOf(adviceAt(launch, fly, wish), lang);
  if (phase === "entry" && canOpen(trip)) return RETURN[lang].now;
  if (phase === "fell" || phase === "dry" || phase === "broke" || phase === "back" || phase === "heavy") return say(lang, `end-${phase}`);
  return RETURN[lang][phase];
}

function picture(launch: Launch) {
  const rocket = build({ rocket: "falcon-9", variant: "block-5-dragon-2" });
  const craft = get("craft");
  const sky = get("sky");
  const canvas = get<HTMLCanvasElement>("orbit");
  const c = canvas.getContext("2d")!;
  let last = "";
  return (trip: Trip, capsule: boolean): void => {
    const { fly, body, phase } = trip;
    const lit = !capsule && fly.power > 0;
    const view = capsule ? "capsule" : `${fly.stage}-${lit}`;
    if (last !== view) {
      const only = fly.stage === 2 ? ["second-stage", "trunk", "capsule"] : undefined;
      craft.innerHTML = rocket.svg({ look: "painted", view: "side", show: capsule ? "capsule" : "together", only: capsule ? undefined : only, engines: lit });
      last = view;
    }
    const open = phase === "chute" || phase === "landed";
    get("chute").hidden = !open;
    const high = height(trip);
    const climb = dot(body.velocity, body.position) / length(body.position);
    const direction = Math.acos(Math.max(-1, Math.min(1, climb / length(body.velocity)))) / RAD;
    const angle = capsule ? (open ? 0 : direction - 180 + trip.angle) : fly.tilt / RAD;
    craft.style.transform = `rotate(${angle}deg)`;
    sky.style.opacity = String(Math.max(0, 1 - high / 90_000));
    sky.style.transform = `translateY(${Math.min(12, Math.max(0, high / 250))}%)`;
    get("stage").dataset.phase = phase;
    canvas.hidden = phase === "entry" || open || phase === "fast" || phase === "hot" || phase === "early";
    if (canvas.hidden) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.save();
    if (trip.orbit) {
      c.translate(120, 120);
      c.rotate(-2 * Math.PI * trip.lap / trip.orbit.period);
      c.translate(-120, -120);
    }
    drawOrbit(c, 0, 0, canvas.width, { ...fly, ...body }, launch.rocket.orbit.least);
    c.restore();
  };
}

export async function showReturn(): Promise<void> {
  const go = get<HTMLButtonElement>("go");
  const again = get<HTMLButtonElement>("again");
  const action = get<HTMLButtonElement>("act");
  const power = get<HTMLInputElement>("power");
  const tilt = get<HTMLInputElement>("tilt");
  const guide = get<HTMLInputElement>("guide");
  const hand = (): Hand => ({ power: power.valueAsNumber / 100, tilt: tilt.valueAsNumber / 90, guide: guide.checked });
  const rocket = LAUNCH_ROCKETS[0];
  const path = await loadFlightPath(rocket.flight).catch(() => null);
  if (!path) {
    write("hint", RETURN[tongue()].error);
    write("back", WORDS[tongue()].msTitle!);
    return;
  }
  const launch = launchOf(rocket, craftAt(path, "stack", 0), path.shipOnStack);
  const draw = picture(launch);
  let trip = start(launch);
  let playing = false;
  let last = 0;
  let steps = 0;

  function paint(): void {
    const lang = tongue();
    const words = RETURN[lang];
    const { phase, fly, body } = trip;
    const capsule = trip.orbit !== null;
    const up = phase === "launch";
    const braking = phase === "brake";
    const entry = phase === "entry";
    const low = orbitOf(body).low;
    const ready = braking && low >= -40_000 && low <= 20_000;
    write("title", WORDS[lang].rtTitle!);
    write("back", WORDS[lang].msTitle!);
    write("note", words.note);
    write("help-text", words.guide);
    write("go", WORDS[lang][playing ? "ldPause" : "ldStart"]!);
    write("again", WORDS[lang].ldAgain!);
    write("hint", hint(launch, trip, lang));
    go.disabled = !moving(phase);
    const actions = { drop: say(lang, "drop"), orbit: words.release, ready: words.begin, brake: words.stop, entry: words.open };
    const label = phase in actions ? actions[phase as keyof typeof actions] : "";
    action.hidden = !label;
    action.disabled = moving(phase) && !playing;
    write("act", label);
    get("help").hidden = !up;
    get("throttle").hidden = !up && !braking;
    get("steer").hidden = !up && !entry;
    write("power-text", `${say(lang, "power")} ${power.value}%`);
    write("tilt-text", entry ? `${words.shield} ${tilt.value}°` : say(lang, "tilt"));
    write("clock", clockText(body.t));
    const h = Math.max(0, height(trip));
    // Rounded up, so that "3 km" never still means a little above the height where the parachutes may open.
    write("height", `${say(lang, "height")} ${h >= 1_000 && h < 10_000 ? `${(Math.ceil(h / 100) / 10).toLocaleString(lang)} km` : pointText(h, lang)}`);
    write("speed", `${say(lang, "speed")} ${Math.round(groundSpeed(body))} m/s`);
    write("low", `${say(lang, "low")} ${fly.held ? "—" : pointText(low, lang)}`);
    get("low").classList.toggle("rt-good", ready);
    write("fuel", capsule ? `${words.fuel} ${Math.round(trip.fuel)} m/s` : `${say(lang, "left")} ${kiloText(leftNow(fly), lang)}`);
    const angle = capsule ? `${words.shield} ${Math.round(trip.angle)}°` : `${say(lang, "power")} ${partText(fly.power)} · ${Math.round(fly.tilt / RAD)}°`;
    write("angle", phase === "lap" ? `${words.left} ${clockText(trip.lap)}` : angle);
    draw(trip, capsule);
  }

  const wake = everyFrame(get("stage"), (ms) => {
    if (!playing) return false;
    steps += Math.min(100, last ? ms - last : 33) * 0.03;
    last = ms;
    while (steps >= 1 && playing) {
      steps--;
      const wasBraking = trip.phase === "brake";
      const count = trip.phase === "launch" ? 8 : 1;
      for (let i = 0; i < count && moving(trip.phase); i++) trip = tick(launch, trip, hand());
      if (wasBraking && trip.phase === "entry") tilt.value = String(trip.angle);
      playing = moving(trip.phase);
    }
    paint();
    return playing;
  }, () => playing);

  function run(on: boolean): void {
    playing = on;
    steps = 0;
    last = 0;
    paint();
    if (playing) wake?.();
  }
  go.onclick = () => run(!playing);
  again.disabled = false;
  again.onclick = () => {
    trip = start(launch);
    power.value = "100";
    tilt.value = "0";
    run(false);
  };
  action.onclick = () => {
    trip = act(launch, trip, hand());
    if (trip.phase === "brake") power.value = "100";
    tilt.value = String(trip.angle);
    run(moving(trip.phase));
  };
  power.oninput = paint;
  tilt.oninput = paint;
  tilt.onchange = () => {
    if (trip.phase === "launch") tilt.value = "0";
    paint();
  };
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLAnchorElement) return;
    const key = event.key.toLowerCase();
    if (key === "p" && !event.repeat) go.click();
    else if (key === " " && !event.repeat && !(event.target instanceof HTMLButtonElement)) action.click();
    else if ((key === "w" || key === "s") && !get("throttle").hidden) power.valueAsNumber += key === "w" ? 5 : -5;
    else if ((key === "arrowleft" || key === "arrowright") && !get("steer").hidden) tilt.valueAsNumber += (key === "arrowleft" ? -1 : 1) * (trip.phase === "entry" ? 5 : 90);
    else return;
    event.preventDefault();
    paint();
  });
  document.addEventListener("keyup", (event) => {
    if (trip.phase === "launch" && !(event.target instanceof HTMLInputElement) && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      tilt.value = "0";
      paint();
    }
  });
  document.addEventListener("kazoku-languagechange", () => queueMicrotask(paint));
  paint();
}
