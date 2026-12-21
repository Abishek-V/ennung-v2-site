// "You set how careful it is": the mode control, the 0–4 scale and the approval panel. The panel
// shows the decision captured for each plan in each mode (plans.json), and its buttons answer.
type Mode = "easy" | "balanced" | "deep" | "present";
type Outcome = "run" | "ask" | "hold" | "block";
interface Step { tool: string; args: Record<string, unknown>; level: number }
interface Cmd { id: string; said: string; q: string; done: string; path: string; ms: number; decisions: Record<Mode, Outcome>; steps: Step[] }

const MODES: Mode[] = ["easy", "balanced", "deep", "present"];
const MODE_NAME: Record<Mode, string> = { easy: "Easy", balanced: "Balanced", deep: "Deep work", present: "Present" };
const AUTO: Record<Mode, number> = { easy: 2, balanced: 1, deep: 0, present: 0 };
const CELL: Record<Outcome, string> = { run: "Goes ahead", ask: "Waits", hold: "Click or hold", block: "Blocked" };
const LEVEL = ["Look", "Create", "Edit", "Outward", "Critical"];
const ASKS_BEFORE: Record<number, string> = { 1: "creating things", 2: "edits", 3: "anything outward", 4: "critical actions" };
const SYM = [
  '<path d="M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8z"/><circle cx="8" cy="8" r="1.8"/>',
  '<path d="M8 3v10M3 8h10"/>',
  '<path d="M3 13l1-3.5 6.5-6.5 2.5 2.5L6.5 12z"/>',
  '<path d="M2 7.5L14 2.5 10 14 7.5 9z"/>',
  '<path d="M8 2.5L14 13H2zM8 6.5v3M8 11.5v.1"/>',
];
const lvIcon = (l: number) => `<svg style="color:var(--l${l})" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYM[l]}</svg>`;
const GLYPH = '<svg viewBox="0 0 20 12" width="20" height="12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x=".7" y=".7" width="18.6" height="10.6" rx="5.3"/><path d="M7.4 8.4V3.6l5.2 4.8V3.6"/></svg>';
const ICON = (d: string, c: string) => `<svg style="color:${c}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CHECK = ICON('<path d="M5 12.5l4.5 4.5L19 7"/>', "var(--l1)");
const CROSS = ICON('<path d="M6 6l12 12M18 6L6 18"/>', "var(--text-2)");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
const args = (a: Record<string, unknown>) => Object.entries(a).map(([k, v]) => `${k} ${typeof v === "string" ? v : JSON.stringify(v)}`).join(" · ");
const planned = (c: Cmd) => `planned in ${(c.ms / 1000).toFixed(1)} s ${c.path === "fast" ? "on the fast path" : "by the local model"}`;

/** Mirrors decide() in the app: level 0 always runs; Present blocks the rest; 4 needs a click. */
export function decide(level: number, mode: Mode): Outcome {
  if (level === 0) return "run";
  if (mode === "present") return "block";
  if (level >= 4) return "hold";
  if (level >= 3) return "ask";
  return level <= AUTO[mode] ? "run" : "ask";
}

export function initSafety(): void {
  const root = document.querySelector<HTMLElement>("[data-safety]");
  if (!root) return;
  const cmds: Cmd[] = JSON.parse(root.querySelector("[data-safety-cmds]")?.textContent ?? "[]");
  const notes: Record<Mode, string> = JSON.parse(root.querySelector("[data-safety-notes]")?.textContent ?? "{}");
  const seg = root.querySelector<HTMLElement>("[data-seg]")!;
  const panel = root.querySelector<HTMLElement>("[data-panel]")!;
  const modeline = root.querySelector<HTMLElement>("[data-modeline]")!;
  const cmdButtons = [...root.querySelectorAll<HTMLButtonElement>("[data-cmd]")];
  let mode: Mode = "balanced";
  let cmd: Cmd = cmds[0];
  let holdTimer = 0;

  const level = (c: Cmd) => Math.max(...c.steps.map((s) => s.level));
  const wings = (word: string) => `<div class="wings"><span class="gl">${GLYPH}</span><span class="wd">${word}</span></div>`;
  const stepRows = (c: Cmd) => c.steps.map((s) =>
    `<div class="step">${lvIcon(s.level)}<code>${esc(s.tool)}</code><span class="a">${esc(args(s.args))}</span><span class="l" style="color:var(--l${s.level})">${LEVEL[s.level]} · ${s.level}</span></div>`).join("");

  function show(view: string): void {
    clearTimeout(holdTimer);
    const c = cmd, l = level(c), s = c.steps[0];
    panel.dataset.view = view;
    panel.dataset.cmd = c.id;
    let html = "";
    if (view === "run" || view === "done") {
      html = wings("Done") + `<div class="body"><p class="res">${CHECK}<span>${esc(c.done)}</span></p>` +
        `<p class="meta">${esc(s.tool)} · ${LEVEL[l]} · ${l} · ${view === "run" ? `goes ahead on its own in ${MODE_NAME[mode]}` : "approved by you"}</p></div>`;
    } else if (view === "block") {
      html = wings("Blocked") + `<div class="body"><p class="res">${CROSS}<span>Blocked in Present mode. Nothing ran.</span></p>` +
        `<p class="meta">${esc(s.tool)} · ${LEVEL[l]} · ${l} · Present only looks</p></div>`;
    } else if (view === "cancelled") {
      html = wings("Cancelled") + `<div class="body"><p class="res">${CROSS}<span>Cancelled</span></p><p class="meta">${esc(s.tool)} didn't run</p></div>`;
    } else {
      const hold = view === "hold";
      const why = hold ? "This can't be undone by EnNunG." : `Waits because ${MODE_NAME[mode]} asks before ${ASKS_BEFORE[l] ?? "this"}.`;
      html = wings("Waiting for you") + `<div class="body"><p class="q">${esc(c.q)}</p>${stepRows(c)}<p class="why">${why}</p>` +
        `<p class="meta">${planned(c)}</p><div class="btns">` +
        `<button type="button" class="b-cancel" data-act="cancel">Cancel <kbd>esc</kbd></button>` +
        (hold
          ? `<button type="button" class="b-approve" data-act="hold"><svg class="ring" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8"/><circle class="fill" cx="10" cy="10" r="8" pathLength="1"/></svg>Approve · hold <kbd>⏎</kbd></button>`
          : `<button type="button" class="b-approve" data-act="approve">Approve <kbd>⏎</kbd></button>`) +
        `</div>${hold ? `<p class="never">Voice can't approve this one.</p>` : ""}</div>`;
    }
    panel.innerHTML = html;
    wire();
  }

  // Approve, Cancel, and the one-second hold for level 4 (mouse or the Return key).
  function wire(): void {
    panel.querySelector("[data-act=cancel]")?.addEventListener("click", () => show("cancelled"));
    panel.querySelector("[data-act=approve]")?.addEventListener("click", () => show("done"));
    const h = panel.querySelector<HTMLElement>("[data-act=hold]");
    if (!h) return;
    const start = () => {
      if (h.classList.contains("holding")) return;
      h.classList.add("holding");
      holdTimer = window.setTimeout(() => show("done"), 1000);
    };
    const stop = () => { h.classList.remove("holding"); clearTimeout(holdTimer); };
    h.addEventListener("pointerdown", (e) => { if (e.button === 0) start(); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((t) => h.addEventListener(t, stop));
    h.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(); } });
    h.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") stop(); });
  }

  function render(): void {
    seg.style.setProperty("--k", String(MODES.indexOf(mode)));
    seg.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => {
      const on = b.dataset.mode === mode;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    root!.querySelectorAll<HTMLElement>(".cell").forEach((c) => {
      const l = Number(c.dataset.l);
      const o = decide(l, mode);
      c.dataset.s = o;
      c.querySelector("[data-state]")!.textContent = CELL[o];
      c.classList.toggle("hit", l === level(cmd));
    });
    modeline.textContent = notes[mode] ?? "";
    cmdButtons.forEach((b) => {
      const on = b.dataset.cmd === cmd.id;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    show(cmd.decisions[mode]); // the captured decision, not a re-derived one
  }

  function setMode(m: Mode, broadcast: boolean): void {
    if (!MODES.includes(m) || m === mode) return;
    mode = m;
    render();
    if (broadcast) document.dispatchEvent(new CustomEvent("ennung:mode", { detail: m }));
  }

  const arrows = (e: KeyboardEvent) => e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  seg.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => {
    b.addEventListener("click", () => setMode(b.dataset.mode as Mode, true));
    b.addEventListener("keydown", (e) => {
      const d = arrows(e);
      if (!d) return;
      e.preventDefault();
      const m = MODES[(MODES.indexOf(mode) + d + 4) % 4];
      setMode(m, true);
      seg.querySelector<HTMLElement>(`[data-mode="${m}"]`)?.focus();
    });
  });
  cmdButtons.forEach((b, i) => {
    b.addEventListener("click", () => { cmd = cmds.find((c) => c.id === b.dataset.cmd) ?? cmd; render(); });
    b.addEventListener("keydown", (e) => {
      const d = arrows(e);
      if (!d) return;
      e.preventDefault();
      const nb = cmdButtons[(i + d + cmdButtons.length) % cmdButtons.length];
      nb.click();
      nb.focus();
    });
  });
  document.addEventListener("ennung:mode", (e) => setMode((e as CustomEvent<string>).detail as Mode, false));

  const q = new URLSearchParams(location.search);
  if (q.has("cmd")) root.classList.add("frozen");
  const qm = q.get("mode") as Mode | null;
  if (qm && MODES.includes(qm)) mode = qm;
  const qc = q.get("cmd");
  if (qc) cmd = cmds.find((c) => c.id === qc) ?? cmd;
  render();
}
