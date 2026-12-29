export const byId = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`no #${id}`);
  return node as T;
};

export function tabs(id: string, choose: (name: string) => void) {
  const list = byId(id);
  const buttons = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  for (const tab of buttons) {
    const name = tab.dataset.testid?.split("-")[1] ?? "";
    const group = name === "thrusters" ? "lights" : name;
    const panel = document.querySelector<HTMLElement>(`#main-view [data-panel="${group}"]`) ?? byId(name);
    tab.id = "tab-" + name;
    panel.id ||= "group-" + name;
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => choose(name));
  }
  list.addEventListener("keydown", (event) => {
    const visible = buttons.filter((tab) => !tab.hidden);
    const at = visible.findIndex((tab) => tab === event.target);
    if (at < 0) return;
    const last = visible.length - 1;
    const targets: Record<string, number> = {
      ArrowLeft: at ? at - 1 : last,
      ArrowRight: at === last ? 0 : at + 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    visible[target].focus();
    visible[target].click();
  });
  return (selected: string) => {
    for (const tab of buttons) {
      const active = tab.id === "tab-" + selected;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute("aria-selected", String(active));
      tab.dataset.lit = String(active);
      const panel = byId(tab.getAttribute("aria-controls") ?? "");
      if (tab.id === "tab-thrusters" && !active) continue;
      panel.hidden = !active;
      if (active) panel.setAttribute("aria-labelledby", tab.id);
    }
  };
}

function offered(name: string): boolean {
  if (name === "motion" || name === "aboard" || name === "build") return !byId(name + "-field").hidden;
  if (name === "lights" || name === "docked" || name === "thrusters") {
    const field = byId(name + "-field");
    const shown = !field.hidden && [...field.children].some((node) => !node.hasAttribute("hidden"));
    return shown && (name !== "thrusters" || byId("lights-field").hidden);
  }
  return true;
}

export function rocketPanels(address: { get(key: string): string | null | undefined; set(key: string, value: string | null): void }) {
  const choose = (name: string) => {
    address.set("panel", name === "look" || name === "parts" ? null : name);
    show();
  };
  const main = tabs("panel-tabs", choose);
  const look = tabs("look-tabs", choose);
  const options = [...byId("look-tabs").querySelectorAll<HTMLButtonElement>("button")];

  function show() {
    const asked = address.get("panel") ?? "look";
    for (const tab of options) tab.hidden = !offered(tab.id.slice(4));
    const sub = options.find((tab) => !tab.hidden && tab.id === "tab-" + asked);
    const group = asked === "choose" || asked === "facts" ? asked : "look";
    if (group === "look" && !sub && asked !== "look") address.set("panel", null);
    main(group);
    look(sub?.id.slice(4) ?? "parts");
  }

  const changes = new MutationObserver(show);
  for (const id of ["lights-field", "thrusters-field", "docked-field"]) {
    changes.observe(byId(id), { attributes: true, attributeFilter: ["hidden"], childList: true });
  }
  return show;
}
