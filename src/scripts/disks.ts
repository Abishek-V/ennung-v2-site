// "Load an app": pick a disk, open its shutter, drop it in the notch slot.
interface DiskData { id: string; name: string; try: string; done: string; lv: number; ask: boolean }

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

export function initDisks(): void {
  const rig = document.querySelector<HTMLElement>("[data-disks]");
  if (!rig) return;
  const data: DiskData[] = JSON.parse(document.querySelector("[data-disk-data]")?.textContent ?? "[]");
  const byId = new Map(data.map((d) => [d.id, d]));
  const slot = rig.querySelector<HTMLElement>("[data-cap]")!;
  const words = rig.querySelector<HTMLElement>("[data-words]")!;
  const led = rig.querySelector<HTMLElement>("[data-led]")!;
  const hint = rig.querySelector<HTMLElement>("[data-hint]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sel: HTMLElement | null = null;
  let timers: number[] = [];

  const disk = (id: string) => rig.querySelector<HTMLElement>(`.disk[data-id="${id}"]`);
  const detail = (id: string) => rig.querySelector<HTMLElement>(`[data-detail="${id}"]`);

  function select(id: string | null): void {
    rig!.querySelectorAll<HTMLElement>(".disk").forEach((d) => {
      const on = d.dataset.id === id;
      d.classList.toggle("sel", on);
      if (!on) d.classList.remove("open");
      d.querySelector(".disk-hit")?.setAttribute("aria-expanded", String(on));
    });
    rig!.querySelectorAll<HTMLElement>("[data-detail]").forEach((p) => {
      p.hidden = p.dataset.detail !== id;
      if (p.hidden) setOpen(p.dataset.detail!, false);
    });
    hint.hidden = !!id;
    rig!.classList.toggle("has-sel", !!id);
    sel = id ? disk(id) : null;
  }

  function setOpen(id: string, open: boolean): void {
    disk(id)?.classList.toggle("open", open);
    const p = detail(id);
    if (!p) return;
    p.querySelector<HTMLElement>("[data-tools]")!.hidden = !open;
    const b = p.querySelector<HTMLElement>("[data-open]")!;
    b.textContent = open ? "Close shutter" : "Open shutter";
  }

  function say(html: string): void { words.innerHTML = html; }

  function load(id: string): void {
    const d = byId.get(id);
    const el = disk(id);
    if (!d || !el) return;
    timers.forEach(clearTimeout);
    timers = [];
    el.style.removeProperty("--dx");
    el.style.removeProperty("--dy");
    el.classList.add("inserted");
    rig!.classList.remove("over");
    rig!.classList.add("loaded");
    led.classList.remove("on");
    void led.offsetWidth;
    led.classList.add("on");
    const present = rig!.classList.contains("present");
    const ws = d.try.split(" ");
    const head = `${esc(d.name)} loaded · `;
    const step = (i: number) => say(head + ws.map((w, j) =>
      j < i ? esc(w) : j === i ? `<span class="cur">${esc(w)}</span>` : `<span class="todo">${esc(w)}</span>`).join(" "));
    const t = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, reduce ? 0 : ms));
    step(0);
    ws.forEach((_, i) => t(() => step(i), 500 + i * 260));
    t(() => say(present && d.lv > 0
      ? `<span class="dim">✕ Blocked in Present mode · looks only</span>`
      : d.ask ? `<span class="ask"><b>▶</b> ${esc(d.done.replace(/^▶\s*/, ""))}</span>`
      : `<span class="ok">${esc(d.done)}</span>`), 700 + ws.length * 260);
    t(() => { el.classList.remove("inserted"); select(null); }, 900);
  }

  // Click / Enter on a disk pulls it out; again puts it back.
  rig.querySelectorAll<HTMLElement>(".disk:not(.blank)").forEach((el) => {
    const id = el.dataset.id!;
    const hit = el.querySelector<HTMLElement>(".disk-hit")!;
    hit.addEventListener("click", () => {
      if (el.dataset.dragged) { delete el.dataset.dragged; return; }
      select(sel === el ? null : id);
    });

    // Drag a pulled disk up into the slot.
    let sx = 0, sy = 0, dragging = false;
    hit.addEventListener("pointerdown", (e) => {
      if (sel !== el) return;
      sx = e.clientX; sy = e.clientY; dragging = true;
      hit.setPointerCapture(e.pointerId);
      el.classList.add("drag");
    });
    hit.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = Math.min(40, e.clientY - sy);
      if (Math.abs(dx) + Math.abs(dy) > 6) el.dataset.dragged = "1";
      el.style.setProperty("--dx", `${dx * 0.5}px`);
      el.style.setProperty("--dy", `${dy}px`);
      const r = slot.getBoundingClientRect();
      rig!.classList.toggle("over", e.clientY < r.bottom + 60);
    });
    const end = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("drag");
      const r = slot.getBoundingClientRect();
      if (el.dataset.dragged && e.clientY < r.bottom + 60) load(id);
      else { el.style.removeProperty("--dx"); el.style.removeProperty("--dy"); rig!.classList.remove("over"); }
    };
    hit.addEventListener("pointerup", end);
    hit.addEventListener("pointercancel", end);

    // Shutter: drag sideways to open.
    const sh = el.querySelector<HTMLElement>("[data-shutter]");
    let shx = 0;
    sh?.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (sel !== el) select(id);
      shx = e.clientX;
      sh.setPointerCapture(e.pointerId);
    });
    sh?.addEventListener("pointerup", (e) => {
      const dx = e.clientX - shx;
      setOpen(id, Math.abs(dx) > 12 ? dx < 0 : !el.classList.contains("open"));
    });

    el.querySelector<HTMLElement>("[data-wp]")?.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      togglePresent();
    });
  });

  rig.querySelectorAll<HTMLElement>("[data-detail]").forEach((p) => {
    const id = p.dataset.detail!;
    p.querySelector("[data-open]")?.addEventListener("click", () => setOpen(id, !disk(id)?.classList.contains("open")));
    p.querySelector("[data-load]")?.addEventListener("click", () => load(id));
    p.querySelector("[data-present]")?.addEventListener("click", togglePresent);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sel) select(null);
  });

  function setPresent(on: boolean): void {
    rig!.classList.toggle("present", on);
    rig!.querySelectorAll("[data-present]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
  }
  function togglePresent(): void {
    const on = !rig!.classList.contains("present");
    setPresent(on);
    document.dispatchEvent(new CustomEvent("ennung:mode", { detail: on ? "present" : "balanced" }));
  }
  document.addEventListener("ennung:mode", (e) => setPresent((e as CustomEvent<string>).detail === "present"));

  // Frozen states for screenshots: ?disk=notes&shutter=1&load=1&mode=present
  const q = new URLSearchParams(location.search);
  if (q.has("disk") || q.has("mode")) rig.classList.add("frozen");
  if (q.get("mode") === "present") setPresent(true);
  const qd = q.get("disk");
  if (qd && byId.has(qd)) {
    if (q.get("load")) { reduceLoad(qd); } else {
      select(qd);
      if (q.get("shutter")) setOpen(qd, true);
    }
  }
  function reduceLoad(id: string): void {
    const d = byId.get(id)!;
    rig!.classList.add("loaded");
    led.classList.add("on");
    const ws = d.try.split(" ");
    const k = Math.min(2, ws.length - 1);
    say(`${esc(d.name)} loaded · ` + ws.map((w, j) => j < k ? esc(w) : j === k ? `<span class="cur">${esc(w)}</span>` : `<span class="todo">${esc(w)}</span>`).join(" "));
  }
}
