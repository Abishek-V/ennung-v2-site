// "Meet the capsule": state buttons morph the capsule; the menu-bar glyph opens the real menu.
type Mode = "easy" | "balanced" | "deep" | "present";
const MODES: Mode[] = ["easy", "balanced", "deep", "present"];
const MODE_NAME: Record<Mode, string> = { easy: "Easy", balanced: "Balanced", deep: "Deep work", present: "Present" };
/** What the menu-bar glyph shows while the capsule is in each state. */
const BAR: Record<string, string> = {
  rest: "idle", listening: "listening", heard: "listening", understanding: "working",
  waiting: "waiting", acting: "working", done: "idle", blocked: "blocked",
};
const CUR = 9; // index of the word being heard in the listening example

export function initElements(): void {
  const root = document.querySelector<HTMLElement>("[data-elements]");
  if (!root) return;
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const cap = root.querySelector<HTMLElement>("[data-cap]")!;
  const word = root.querySelector<HTMLElement>("[data-word]")!;
  const radios = [...root.querySelectorAll<HTMLButtonElement>("[role=radio][data-state]")];
  const views = new Map([...root.querySelectorAll<HTMLElement>("[data-v]")].map((v) => [v.dataset.v!, v]));
  const saidWords = [...root.querySelectorAll<HTMLElement>("[data-said] > span")];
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
    word.classList.remove("swap");
    if (animate && !reduce) { void word.offsetWidth; word.classList.add("swap"); }
    root!.classList.toggle("live", animate && !reduce);
    // Listening: the words arrive one by one, in answer to the click.
    if (s === "listening" && animate && !reduce) {
      heardUpTo(0);
      for (let k = 1; k <= CUR; k++) timers.push(window.setTimeout(() => heardUpTo(k), k * 230));
    } else heardUpTo(CUR);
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

  // ---- Menu-bar glyph and its menu ----
  const desk = root.querySelector<HTMLElement>("[data-desk]")!;
  const mb = root.querySelector<HTMLButtonElement>("[data-mbglyph]")!;
  const menu = root.querySelector<HTMLElement>("[data-menu]")!;
  const sub = root.querySelector<HTMLElement>("[data-sub]")!;
  const modeItem = menu.querySelector<HTMLButtonElement>("[data-modeitem]")!;
  const wake = menu.querySelector<HTMLButtonElement>("[data-wake]")!;
  const items = (m: HTMLElement) => [...m.querySelectorAll<HTMLButtonElement>("button.mi")];

  function syncBar(): void { mb.dataset.s = quit ? "off" : BAR[state] ?? "idle"; }

  function place(): void {
    const d = desk.getBoundingClientRect();
    const g = mb.getBoundingClientRect();
    const x = Math.max(8, Math.min(g.left - d.left, d.width - 250 - 8));
    menu.style.setProperty("--mx", `${x}px`);
    const right = x + 250 + 140 + 4 <= d.width - 4;
    sub.style.setProperty("--mx", `${right ? x + 250 - 4 : x - 140 + 4}px`);
    sub.style.setProperty("--sy", `${32 + modeItem.offsetTop - 5}px`);
  }
  function openSub(focus: boolean): void {
    sub.hidden = false;
    modeItem.setAttribute("aria-expanded", "true");
    place();
    if (focus) (sub.querySelector<HTMLButtonElement>('[aria-checked="true"]') ?? items(sub)[0]).focus();
  }
  function closeSub(): void {
    sub.hidden = true;
    modeItem.setAttribute("aria-expanded", "false");
  }
  function openMenu(focus: boolean): void {
    if (quit) { quit = false; syncBar(); }
    menu.hidden = false;
    mb.setAttribute("aria-expanded", "true");
    place();
    if (focus) modeItem.focus();
  }
  function closeMenu(refocus: boolean): void {
    closeSub();
    menu.hidden = true;
    mb.setAttribute("aria-expanded", "false");
    if (refocus) mb.focus();
  }

  mb.addEventListener("click", () => (menu.hidden ? openMenu(true) : closeMenu(false)));
  mb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && menu.hidden) { e.preventDefault(); openMenu(true); }
  });
  modeItem.addEventListener("click", () => (sub.hidden ? openSub(true) : closeSub()));
  modeItem.addEventListener("pointerenter", () => openSub(false));
  items(menu).filter((b) => b !== modeItem).forEach((b) => b.addEventListener("pointerenter", closeSub));
  wake.addEventListener("click", () => wake.setAttribute("aria-checked", String(wake.getAttribute("aria-checked") !== "true")));
  menu.querySelectorAll<HTMLButtonElement>("[data-close]").forEach((b) => b.addEventListener("click", () => closeMenu(true)));
  menu.querySelector("[data-quit]")?.addEventListener("click", () => { quit = true; syncBar(); closeMenu(true); });
  sub.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    showMode(b.dataset.mode as Mode);
    document.dispatchEvent(new CustomEvent("ennung:mode", { detail: b.dataset.mode }));
    closeMenu(true);
  }));

  function moveIn(m: HTMLElement, d: number): void {
    const list = items(m);
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + d + list.length) % list.length]?.focus();
  }
  menu.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); moveIn(menu, e.key === "ArrowDown" ? 1 : -1); }
    else if (e.key === "ArrowRight" && document.activeElement === modeItem) { e.preventDefault(); openSub(true); }
    else if (e.key === "Escape") { e.preventDefault(); closeMenu(true); }
    else if (e.key === "Tab") closeMenu(false);
  });
  sub.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); moveIn(sub, e.key === "ArrowDown" ? 1 : -1); }
    else if (e.key === "ArrowLeft" || e.key === "Escape") { e.preventDefault(); closeSub(); modeItem.focus(); }
    else if (e.key === "Tab") closeMenu(false);
  });
  document.addEventListener("pointerdown", (e) => {
    const t = e.target as Node;
    if (!menu.hidden && !menu.contains(t) && !sub.contains(t) && !mb.contains(t)) closeMenu(false);
  });

  function showMode(m: Mode): void {
    if (!MODES.includes(m)) return;
    sub.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === m)));
    menu.querySelector("[data-modename]")!.textContent = MODE_NAME[m];
  }
  document.addEventListener("ennung:mode", (e) => showMode((e as CustomEvent<string>).detail as Mode));

  // ---- Frozen states for screenshots: ?state=waiting  ?menu=1 ----
  if (q.has("state") || q.has("menu")) root.classList.add("frozen");
  setState(q.get("state") ?? "listening", false);
  if (q.get("menu")) { openMenu(false); openSub(false); }
  addEventListener("resize", () => { fit(); if (!menu.hidden) place(); });
}
