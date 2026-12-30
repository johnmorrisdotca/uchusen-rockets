// The floating Full screen button: the page's own part takes the whole window, and the browser's full screen where there is one. Escape or the button goes back.
const root = document.documentElement;
const button = document.querySelector<HTMLButtonElement>("#full-switch");
const compared = document.querySelectorAll<HTMLElement>("main > .cw, main > .cmp");
const only = document.querySelector<HTMLElement>("#main-view, main > section");
const lineupPage = document.querySelector<HTMLElement>("#compare-page");
// the front page has two: its rocket's stage and its Compare tab, one of them on screen at a time
const parts = compared.length ? [...compared] : only ? [only, ...(lineupPage ? [lineupPage] : [])] : [];
const desk = matchMedia("(min-width: 901px)");

/** A craft's picture takes the shape of the space it has. */
const shaped = new WeakSet<HTMLElement>();
const shape = new ResizeObserver(() => {
  for (const craft of document.querySelectorAll<HTMLElement>(".full-part .view-space > uchusen-rocket")) {
    const space = craft.parentElement;
    if (root.hasAttribute("data-full") && space?.clientHeight) {
      shaped.add(craft);
      craft.style.setProperty("--uchusen-aspect", `${space.clientWidth} / ${space.clientHeight}`);
    } else if (shaped.delete(craft)) craft.style.removeProperty("--uchusen-aspect");
  }
});

function show(full: boolean): void {
  root.toggleAttribute("data-full", full);
  button?.setAttribute("aria-pressed", String(full));
  dispatchEvent(new Event("resize"));
}

async function open(): Promise<void> {
  show(true);
  try { await root.requestFullscreen(); } catch { /* the layout fills the window without it */ }
}

async function close(): Promise<void> {
  show(false);
  if (document.fullscreenElement) await document.exitFullscreen();
}

if (button && parts.length) {
  for (const part of parts) {
    part.classList.add("full-part");
    for (const space of part.querySelectorAll(".view-space")) shape.observe(space);
  }
  button.addEventListener("click", () => root.hasAttribute("data-full") ? close() : open());
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) show(false); });
  addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.defaultPrevented && root.hasAttribute("data-full")) void close(); });
  desk.addEventListener("change", () => { if (!desk.matches) void close(); });
}
