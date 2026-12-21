// "It lives in the notch": state buttons morph the capsule, Approve and Cancel in the waiting
// panel work, and the menu-bar glyph opens the app's real menu (mode choice is shared with Safety).
type Mode = "easy" | "balanced" | "deep" | "present";
const MODES: Mode[] = ["easy", "balanced", "deep", "present"];
const MODE_NAME: Record<Mode, string> = { easy: "Easy", balanced: "Balanced", deep: "Deep work", present: "Present" };
/** What the menu-bar glyph shows while the capsule is in each state. */
const BAR: Record<string, string> = {
  rest: "idle", listening: "listening", heard: "listening", understanding: "working",
  waiting: "waiting", acting: "working", done: "idle", blocked: "blocked",
};

export function initElements(): void {
  const root = document.querySelector<HTMLElement>("[data-elements]");
  if (!root) return;
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const cap = root.querySelector<HTMLElement>("[data-cap]")!;
  const word = root.querySelector<HTMLElement>("[data-word]")!;
  const caption = root.querySelector<HTMLElement>("p[data-caption]")!;
  const radios = [...root.querySelectorAll<HTMLButtonElement>("[role=radio][data-state]")];
  const views = new Map([...root.querySelectorAll<HTMLElement>("[data-v]")].map((v) => [v.dataset.v!, v]));
  const saidWords = [...root.querySelectorAll<HTMLElement>("[data-said] > span")];
  const CUR = Math.max(0, saidWords.length - 2);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const q = new URLSearchParams(location.search);
  let state = "listening";
  let timers: number[] = [];
  let quit = false;

  // ---- Capsule ----
  function fit(): void {
    stage.style.setProperty("--maxw", `${Math.max(280, stage.clientWidth - 24)}px`);
    const v = views.get(state);
    if (v) cap.style.setProperty("--h", `${v.offsetHeight}px`);
  }

  function heardUpTo(k: number): void {
    saidWords.forEach((s, i) => { s.className = i < k ? "h" : i === k ? "now" : "up"; });
  }

  function setState(s: string, animate: boolean): void {
    const r = radios.find((b) => b.dataset.state === s);
    if (!r) return;
    state = s;
    timers.forEach(clearTimeout);
    timers = [];
    radios.forEach((b) => {
      const on = b === r;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    views.forEach((v, id) => v.classList.toggle("on", id === s));
    cap.dataset.state = s;
    cap.style.setProperty("--w", `${r.dataset.w}px`);
    fit();
    word.textContent = r.dataset.word ?? "";
    caption.textContent = r.dataset.says ?? "";
    const live = animate && !reduce;
    for (const el of [word, caption]) {
      el.classList.remove("swap");
      if (live) { void el.offsetWidth; el.classList.add("swap"); }
    }
    root!.classList.remove("live");
    if (live) { void root!.offsetWidth; root!.classList.add("live"); }
    // Listening: the words arrive one by one, in answer to the click.
    if (s === "listening" && live) {
      heardUpTo(0);
      for (let k = 1; k <= CUR; k++) timers.push(window.setTimeout(() => heardUpTo(k), k * 230));
    } else heardUpTo(CUR);
    // Acting runs on to Done by itself, like the app.
    if (s === "acting" && animate) timers.push(window.setTimeout(() => setState("done", true), reduce ? 400 : 1500));
    syncBar();
  }

  radios.forEach((b, i) => {
    b.addEventListener("click", () => setState(b.dataset.state!, true));
    b.addEventListener("keydown", (e) => {
      const n = radios.length;
      const j = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n
        : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      setState(radios[j].dataset.state!, true);
      radios[j].focus();
    });
  });

  // The approval panel answers: Approve runs the step, Cancel folds back to rest.
  root.querySelector("[data-approve]")?.addEventListener("click", () => setState("acting", true));
  root.querySelector("[data-cancel]")?.addEventListener("click", () => setState("rest", true));
  stage.addEventListener("keydown", (e) => {
    if (state !== "waiting") return;
    if (e.key === "Enter" && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); setState("acting", true); }
    if (e.key === "Escape") { e.preventDefault(); setState("rest", true); }
  });

  // ---- Menu-bar glyph and the app's menu ----
  const desk = root.querySelector<HTMLElement>("[data-desk]")!;
  const mb = root.querySelector<HTMLButtonElement>("[data-mbglyph]")!;
  const menu = root.querySelector<HTMLElement>("[data-menu]")!;
  const head = menu.querySelector<HTMLElement>("[data-menuhead]")!;
  const items = () => [...menu.querySelectorAll<HTMLButtonElement>("button.mi")];

  function syncBar(): void { mb.dataset.s = quit ? "off" : BAR[state] ?? "idle"; }

  function place(): void {
    const d = desk.getBoundingClientRect();
    const g = mb.getBoundingClientRect();
    const w = menu.offsetWidth || 270;
    menu.style.setProperty("--mx", `${Math.max(8, Math.min(g.left - d.left, d.width - w - 8))}px`);
  }
  function openMenu(focus: boolean): void {
    if (quit) { quit = false; syncBar(); }
    menu.hidden = false;
    mb.setAttribute("aria-expanded", "true");
    place();
    if (focus) (menu.querySelector<HTMLButtonElement>('[data-mode][aria-checked="true"]') ?? items()[0]).focus();
  }
  function closeMenu(refocus: boolean): void {
    menu.hidden = true;
    mb.setAttribute("aria-expanded", "false");
    if (refocus) mb.focus();
  }

  mb.addEventListener("click", (e) => (menu.hidden ? openMenu(e.detail === 0) : closeMenu(false)));
  mb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && menu.hidden) { e.preventDefault(); openMenu(true); }
  });
  menu.querySelectorAll<HTMLButtonElement>("[data-toggle]").forEach((b) =>
    b.addEventListener("click", () => b.setAttribute("aria-checked", String(b.getAttribute("aria-checked") !== "true"))));
  menu.querySelectorAll<HTMLButtonElement>("[data-close]").forEach((b) => b.addEventListener("click", () => closeMenu(true)));
  menu.querySelector("[data-quit]")?.addEventListener("click", () => { quit = true; syncBar(); closeMenu(true); });
  menu.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    const m = b.dataset.mode as Mode;
    showMode(m);
    document.dispatchEvent(new CustomEvent("ennung:mode", { detail: m }));
    closeMenu(true);
  }));

  menu.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const list = items();
      const i = list.indexOf(document.activeElement as HTMLButtonElement);
      list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
    } else if (e.key === "Escape") { e.preventDefault(); closeMenu(true); }
    else if (e.key === "Tab") closeMenu(false);
  });
  document.addEventListener("pointerdown", (e) => {
    const t = e.target as Node;
    if (!menu.hidden && !menu.contains(t) && !mb.contains(t)) closeMenu(false);
  });

  function showMode(m: Mode): void {
    if (!MODES.includes(m)) return;
    menu.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === m)));
    head.textContent = `EnNunG 0.1.0 — ${MODE_NAME[m]}`;
  }
  document.addEventListener("ennung:mode", (e) => showMode((e as CustomEvent<string>).detail as Mode));

  // ---- Frozen states for screenshots: ?state=waiting  ?menu=1 ----
  if (q.has("state") || q.has("menu")) root.classList.add("frozen");
  setState(q.get("state") ?? "listening", false);
  if (q.get("menu")) openMenu(false);
  addEventListener("resize", () => { fit(); if (!menu.hidden) place(); });
}
