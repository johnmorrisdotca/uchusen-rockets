// A part of the page that does not arrive is asked for twice more; after that the page says so and offers another try. No reload is needed.
// The page holds this script itself, so it is there when the others are not. The build sends every later `import()` through it.
(() => {
  // biome-ignore lint/correctness/noUndeclaredVariables: the build writes the page's words here
  const words = WORDS_HERE;
  const got = new Map();
  const waiting = new Set();
  let bar = null;
  let asked = 0;
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));

  // A browser can keep the failure of a file that others are built on until that file is asked for by its own address.
  const shared = async (url) => {
    try {
      const site = new URL(".", document.baseURI).href;
      const all = await (await fetch(new URL("js/parts.json", site), { cache: "no-store" })).json();
      await Promise.allSettled((all[url.slice(site.length)] ?? []).map((part) => import(new URL(part, site).href)));
    } catch {
      // still out of reach: the next try asks again
    }
  };

  const press = () =>
    new Promise((done) => {
      waiting.add(done);
      if (bar) return;
      const [line, again] = words[document.documentElement.lang.startsWith("ja") ? "ja" : "en"];
      bar = document.createElement("div");
      bar.setAttribute("role", "alert");
      bar.dataset.testid = "load-failed";
      Object.assign(bar.style, { position: "fixed", zIndex: "1000", left: "0", right: "0", bottom: "0", display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "8px 16px", padding: "10px 16px", background: "Canvas", color: "CanvasText", borderTop: "1px solid GrayText" });
      const say = document.createElement("span");
      say.textContent = line;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = again;
      Object.assign(button.style, { font: "inherit", minHeight: "44px", padding: "0 20px", cursor: "pointer" });
      button.onclick = () => {
        bar.remove();
        bar = null;
        for (const go of waiting) go();
        waiting.clear();
      };
      bar.append(say, button);
      document.body.append(bar);
    });

  const bring = async (url) => {
    for (let tried = 0; ; tried++) {
      try {
        if (!tried) return await import(url);
        await shared(url);
        const fresh = new URL(url);
        fresh.searchParams.set("again", ++asked);
        return await import(fresh.href);
      } catch {
        if (tried < 2) await pause(tried ? 2000 : 600);
        else await press();
      }
    }
  };

  // one answer for each file, so that no file is run twice
  const get = (url) => {
    if (!got.has(url)) got.set(url, bring(url));
    return got.get(url);
  };
  globalThis.uchusenGet = (from, path) => get(new URL(path, from).href);

  // the page's own script: its tag reports a failure of the file or of any file it is built on
  addEventListener(
    "error",
    (event) => {
      if (event.target instanceof HTMLScriptElement && event.target.type === "module" && event.target.src) void get(event.target.src);
    },
    true,
  );
})();
