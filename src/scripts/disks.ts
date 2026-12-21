// "Every app it knows is a disk": click a disk to read its label, open its shutter, flip its
// write-protect tab (Present mode), or drag it up into the notch to see the plan EnNunG made.
type Mode = "easy" | "balanced" | "deep" | "present";
type Decision = "run" | "ask" | "hold" | "block";
interface Step { tool: string; args: Record<string, unknown>; level: number }
interface Example { said: string; path: string; ms: number; decisions: Record<Mode, Decision>; steps: Step[] }
interface DiskData { id: string; name: string; examples: Example[] }

const MODES: Mode[] = ["easy", "balanced", "deep", "present"];
const LEVEL = ["Look", "Create", "Edit", "Outward", "Critical"];
const MODE_NAME: Record<Mode, string> = { easy: "Easy", balanced: "Balanced", deep: "Deep work", present: "Present" };
const DECISION: Record<Decision, string> = { run: "Runs on its own", ask: "Needs approval", hold: "Click or hold", block: "Blocked" };
const WORD: Record<Decision, string> = { run: "Acting", ask: "Waiting for you", hold: "Waiting for you", block: "Blocked" };
const SYM = [
  '<path d="M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8z"/><circle cx="8" cy="8" r="1.8"/>',
  '<path d="M8 3v10M3 8h10"/>',
  '<path d="M3 13l1-3.5 6.5-6.5 2.5 2.5L6.5 12z"/>',
  '<path d="M2 7.5L14 2.5 10 14 7.5 9z"/>',
  '<path d="M8 2.5L14 13H2zM8 6.5v3M8 11.5v.1"/>',
];
const lvIcon = (l: number) => `<svg style="color:var(--l${l})" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYM[l]}</svg>`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const args = (a: Record<string, unknown>) => Object.entries(a).map(([k, v]) => `${k} ${typeof v === "string" ? v : JSON.stringify(v)}`).join(" · ");
export const planned = (e: Pick<Example, "path" | "ms">) =>
  e.path === "fast" ? `planned in ${(e.ms / 1000).toFixed(1)} s on the fast path` : `planned in ${(e.ms / 1000).toFixed(1)} s by the local model`;

export function initDisks(): void {
  const rig = document.querySelector<HTMLElement>("[data-disks]");
  if (!rig) return;
  const data: DiskData[] = JSON.parse(document.querySelector("[data-disk-data]")?.textContent ?? "[]");
  const byId = new Map(data.map((d) => [d.id, d]));
  const cap = rig.querySelector<HTMLElement>("[data-cap]")!;
  const capWord = rig.querySelector<HTMLElement>("[data-capword]")!;
  const words = rig.querySelector<HTMLElement>("[data-words]")!;
  const hint = rig.querySelector<HTMLElement>("[data-hint]")!;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const REST = capWord.textContent ?? "";
  let sel: string | null = null;
  let mode: Mode = "balanced";
  let before: Mode = "balanced"; // the mode to go back to when the tab is flipped off
  let timers: number[] = [];

  const disk = (id: string) => rig.querySelector<HTMLElement>(`.disk[data-id="${id}"]`);
  const detail = (id: string) => rig.querySelector<HTMLElement>(`[data-detail="${id}"]`);
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, reduce ? 0 : ms));

  // ---- Reading a label ----
  function select(id: string | null): void {
    sel = id;
    rig!.querySelectorAll<HTMLElement>(".disk[data-id]").forEach((d) => {
      const on = d.dataset.id === id;
      d.classList.toggle("sel", on);
      d.querySelector(".disk-hit")?.setAttribute("aria-expanded", String(on));
    });
    rig!.querySelectorAll<HTMLElement>("[data-detail]").forEach((p) => { p.hidden = p.dataset.detail !== id; });
    hint.hidden = !!id;
    rig!.classList.toggle("has-sel", !!id);
  }

  function setOpen(id: string, open: boolean): void {
    disk(id)?.classList.toggle("open", open);
    disk(id)?.querySelector("[data-shutter]")?.setAttribute("aria-pressed", String(open));
    const p = detail(id);
    if (!p) return;
    p.classList.toggle("open", open);
    const b = p.querySelector<HTMLElement>("[data-open]")!;
    b.textContent = open ? "Close shutter" : "Open shutter";
    b.setAttribute("aria-pressed", String(open));
  }
  const isOpen = (id: string) => !!disk(id)?.classList.contains("open");

  // ---- Loading a disk: the capsule hears the sentence, then shows the plan it really made ----
  function load(id: string, instant = false): void {
    const d = byId.get(id);
    if (!d) return;
    clear();
    const ex = d.examples[0];
    const ws = ex.said.split(" ");
    cap.dataset.s = "loaded";
    cap.dataset.disk = id;
    capWord.textContent = `${d.name} · Listening`;
    const said = (k: number) => `<p class="said">${ws.map((w, j) =>
      j < k ? esc(w) : j === k ? `<span class="now">${esc(w)}</span>` : `<span class="up">${esc(w)}</span>`).join(" ")}</p>`;
    const plan = () => {
      const dec = ex.decisions[mode];
      capWord.textContent = `${d.name} · ${WORD[dec]}`;
      words.innerHTML = said(ws.length) +
        `<ul class="steps">${ex.steps.map((s) =>
          `<li class="st">${lvIcon(s.level)}<code>${esc(s.tool)}</code><span class="args">${esc(args(s.args))}</span><span class="lvn" style="color:var(--l${s.level})">${LEVEL[s.level]} · ${s.level}</span></li>`).join("")}</ul>` +
        `<p class="foot"><span>${planned(ex)}</span><span class="dec ${dec}">${MODE_NAME[mode]} · ${DECISION[dec]}</span></p>`;
    };
    if (instant || reduce) { plan(); return; }
    words.innerHTML = said(0);
    ws.forEach((_, k) => later(() => { words.innerHTML = said(k); }, 120 + k * 170));
    later(() => { capWord.textContent = `${d.name} · Understanding`; }, 160 + ws.length * 170);
    later(plan, 520 + ws.length * 170);
  }
  function refreshLoaded(): void {
    const id = cap.dataset.disk;
    if (id && cap.dataset.s === "loaded") load(id, true);
  }

  // ---- Mode: the write-protect tab is Present mode; the rest of the page shares the mode ----
  function showMode(m: Mode): void {
    if (!MODES.includes(m)) return;
    if (m !== "present") before = m;
    mode = m;
    const on = m === "present";
    rig!.classList.toggle("present", on);
    rig!.querySelectorAll("[data-present],[data-wp]").forEach((b) => b.setAttribute("aria-pressed", String(on)));
    refreshLoaded();
  }
  function togglePresent(): void {
    const m: Mode = mode === "present" ? before : "present";
    showMode(m);
    document.dispatchEvent(new CustomEvent("ennung:mode", { detail: m }));
  }
  document.addEventListener("ennung:mode", (e) => {
    const m = (e as CustomEvent<string>).detail as Mode;
    if (m !== mode) showMode(m);
  });

  // ---- Disks: click to read, drag into the notch to load ----
  rig.querySelectorAll<HTMLElement>(".disk:not(.blank)").forEach((el) => {
    const id = el.dataset.id!;
    let down = false, moved = false, x0 = 0, y0 = 0, lastX = 0, pid = -1;

    // The drop zone: anywhere over the capsule or just around it.
    const near = (x: number, y: number) => {
      const r = cap.getBoundingClientRect();
      return x > r.left - 50 && x < r.right + 50 && y < r.bottom + 40;
    };

    el.addEventListener("click", (e) => {
      if (el.dataset.dragged) { delete el.dataset.dragged; e.preventDefault(); return; }
      select(sel === id ? null : id);
    });

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.pointerType === "touch") return;
      down = true; moved = false; pid = e.pointerId;
      x0 = lastX = e.clientX; y0 = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    });
    el.addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== pid) return;
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
      if (!moved) {
        moved = true;
        el.dataset.dragged = "1";
        el.classList.remove("back");
        el.classList.add("drag");
        rig!.classList.add("dragging");
        capWord.textContent = "Drop it here";
      }
      el.style.setProperty("--dx", `${e.clientX - x0}px`);
      el.style.setProperty("--dy", `${e.clientY - y0}px`);
      el.style.setProperty("--rz", `${Math.max(-10, Math.min(10, (e.clientX - lastX) * 0.7))}deg`);
      lastX = e.clientX;
      const over = near(e.clientX, e.clientY);
      if (over !== rig!.classList.contains("over")) {
        rig!.classList.toggle("over", over);
        capWord.textContent = over ? `Let go to load ${byId.get(id)!.name}` : "Drop it here";
      }
    });
    const end = (e: PointerEvent) => {
      if (!down || e.pointerId !== pid) return;
      down = false;
      if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid);
      if (!moved) return; // a plain click: the click listener reads the label
      rig!.classList.remove("dragging");
      const hit = e.type === "pointerup" && near(e.clientX, e.clientY);
      rig!.classList.remove("over");
      el.classList.remove("drag");
      if (hit) {
        el.classList.add("inserted");
        select(id);
        load(id);
        window.setTimeout(() => { el.classList.remove("inserted"); el.style.removeProperty("--dx"); el.style.removeProperty("--dy"); }, reduce ? 0 : 450);
      } else {
        el.classList.add("back");
        el.style.removeProperty("--dx"); el.style.removeProperty("--dy");
        if (cap.dataset.s !== "loaded") capWord.textContent = REST;
        else refreshLoaded();
      }
      window.setTimeout(() => delete el.dataset.dragged, 0);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);

    // The shutter and the write-protect tab are their own small controls on the disk.
    const shutter = el.querySelector<HTMLElement>("[data-shutter]")!;
    const wp = el.querySelector<HTMLElement>("[data-wp]")!;
    [shutter, wp].forEach((b) => b.addEventListener("pointerdown", (e) => e.stopPropagation()));
    shutter.addEventListener("click", (e) => {
      e.stopPropagation();
      if (sel !== id) select(id);
      setOpen(id, !isOpen(id));
    });
    wp.addEventListener("click", (e) => { e.stopPropagation(); togglePresent(); });
  });

  rig.querySelectorAll<HTMLElement>("[data-detail]").forEach((p) => {
    const id = p.dataset.detail!;
    p.querySelector("[data-open]")?.addEventListener("click", () => setOpen(id, !isOpen(id)));
    p.querySelector("[data-load]")?.addEventListener("click", () => load(id));
    p.querySelector("[data-present]")?.addEventListener("click", togglePresent);
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && sel) select(null); });

  // Frozen states for screenshots: ?disk=notes&shutter=1&load=1&mode=present
  const q = new URLSearchParams(location.search);
  if (q.has("disk")) rig.classList.add("frozen");
  const qm = q.get("mode") as Mode | null;
  if (qm && MODES.includes(qm)) showMode(qm);
  const qd = q.get("disk");
  if (qd && byId.has(qd)) {
    select(qd);
    if (q.get("shutter")) setOpen(qd, true);
    if (q.get("load")) load(qd, true);
  }
}
