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
    t(() => {
      el.classList.remove("inserted");
      el.style.removeProperty("--dx"); el.style.removeProperty("--dy");
      select(null);
    }, 900);
  }

  // Click / Enter on a disk pulls it out; again puts it back.
  rig.querySelectorAll<HTMLElement>(".disk:not(.blank)").forEach((el) => {
    const id = el.dataset.id!;
    const hit = el.querySelector<HTMLElement>(".disk-hit")!;
    hit.addEventListener("click", () => {
      if (el.dataset.dragged) { delete el.dataset.dragged; return; }
      select(sel === el ? null : id);
    });

    // Drag any disk: it lifts out of the stack, follows the pointer 1:1, and loads if dropped on the notch.
    let px0 = 0, py0 = 0, down = false, moved = false, lastX = 0;
    let cx = 0, cy = 0; // layout centre of the disk (no transform), in viewport px
    const near = (x: number, y: number) => {
      const r = slot.getBoundingClientRect();
      return x > r.left - 120 && x < r.right + 120 && y < r.bottom + 90;
    };
    hit.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      down = true; moved = false;
      px0 = lastX = e.clientX; py0 = e.clientY;
      const st = el.offsetParent as HTMLElement;
      const sr = st.getBoundingClientRect();
      cx = sr.left + el.offsetLeft - st.scrollLeft + el.offsetWidth / 2;
      cy = sr.top + el.offsetTop + el.offsetHeight / 2;
      try { hit.setPointerCapture(e.pointerId); } catch { /* synthetic or lost pointer */ }
    });
    hit.addEventListener("pointermove", (e) => {
      if (down) {
        if (!moved && Math.hypot(e.clientX - px0, e.clientY - py0) < 6) return;
        if (!moved) {
          moved = true;
          el.dataset.dragged = "1";
          if (sel && sel !== el) select(null);
          el.classList.add("drag");
          rig!.classList.add("dragging");
          say('<span class="dim">Drop it in the notch</span>');
        }
        const vx = e.clientX - lastX; lastX = e.clientX;
        el.style.setProperty("--dx", `${e.clientX - cx}px`);
        el.style.setProperty("--dy", `${e.clientY - cy}px`);
        el.style.setProperty("--rz", `${Math.max(-12, Math.min(12, vx * 0.8))}deg`);
        const over = near(e.clientX, e.clientY);
        if (over !== rig!.classList.contains("over")) {
          rig!.classList.toggle("over", over);
          say(over ? `<span class="cur">Let go to load ${esc(byId.get(id)!.name)}</span>` : '<span class="dim">Drop it in the notch</span>');
        }
        return;
      }
      // Pulled out and not dragging: tilt toward the pointer.
      if (sel === el && !reduce) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 18}deg`);
        el.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 14}deg`);
      }
    });
    hit.addEventListener("pointerleave", () => {
      if (!down) { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); }
    });
    const end = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (!moved) return; // a click: handled by the click listener
      setTimeout(() => delete el.dataset.dragged, 0);
      rig!.classList.remove("dragging");
      el.style.removeProperty("--rz");
      if (near(e.clientX, e.clientY)) {
        el.classList.remove("drag");
        load(id);
      } else {
        el.classList.remove("drag");
        el.style.removeProperty("--dx"); el.style.removeProperty("--dy");
        rig!.classList.remove("over");
        say('<span class="dim">Drop a disk here</span>');
      }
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
