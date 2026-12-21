// "You decide what runs on its own": the mode control, the level scale and the approval panel.
type Mode = "easy" | "balanced" | "deep" | "present";
type Outcome = "run" | "ask" | "hold" | "block";
interface Cmd { id: string; level: number; terminal: boolean }

const MODES: Mode[] = ["easy", "balanced", "deep", "present"];
const AUTO: Record<Mode, number> = { easy: 2, balanced: 1, deep: 0, present: 0 };
const WORD: Record<Outcome, string> = { run: "Runs", ask: "Asks", hold: "Click or hold", block: "Blocked" };
const LINE: Record<Mode, string> = {
  easy: "Easy: looks, creates and edits run on their own. Sends and deletes ask.",
  balanced: "Balanced: looks and new things run on their own. Edits and up ask.",
  deep: "Deep work: only looks run on their own. Everything else asks.",
  present: "Present: only looks run. Everything else is blocked, not asked.",
};

/** Mirrors decide() in the app: level 0 always runs; Present blocks the rest; 4 needs a click. */
export function decide(level: number, mode: Mode, terminal = false): Outcome {
  if (level === 0) return "run";
  if (mode === "present") return "block";
  if (level >= 4) return "hold";
  if (terminal || level >= 3) return "ask";
  return level <= AUTO[mode] ? "run" : "ask";
}

export function initSafety(): void {
  const root = document.querySelector<HTMLElement>("[data-safety]");
  if (!root) return;
  const cmds: Cmd[] = JSON.parse(root.querySelector("[data-safety-cmds]")?.textContent ?? "[]");
  const seg = root.querySelector<HTMLElement>("[data-seg]")!;
  const panel = root.querySelector<HTMLElement>("[data-panel]")!;
  const modeline = root.querySelector<HTMLElement>("[data-modeline]")!;
  let mode: Mode = "balanced";
  let cmd: Cmd = cmds[0];

  function render(): void {
    const k = MODES.indexOf(mode);
    seg.style.setProperty("--k", String(k));
    seg.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => {
      const on = b.dataset.mode === mode;
      b.setAttribute("aria-checked", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    root!.querySelectorAll<HTMLElement>(".cell").forEach((c) => {
      const l = Number(c.dataset.l);
      const o = decide(l, mode);
      c.dataset.s = o;
      c.querySelector("[data-state]")!.textContent = WORD[o];
      c.classList.toggle("hit", l === cmd.level);
    });
    modeline.textContent = LINE[mode];
    root!.querySelectorAll<HTMLElement>("[data-cmd]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.cmd === cmd.id)));

    const o = decide(cmd.level, mode, cmd.terminal);
    const view = o === "run" ? `run-${cmd.id}` : o === "block" ? "blocked" : `ask-${cmd.id}`;
    let shown: HTMLElement | null = null;
    panel.querySelectorAll<HTMLElement>("[data-view]").forEach((v) => {
      v.hidden = v.dataset.view !== view;
      if (!v.hidden) shown = v;
    });
    panel.classList.toggle("small", o === "run" || o === "block");
    if (shown) panel.style.setProperty("--h", `${(shown as HTMLElement).scrollHeight}px`);
  }

  function setMode(m: Mode, broadcast: boolean): void {
    if (!MODES.includes(m) || m === mode) return;
    mode = m;
    render();
    if (broadcast) document.dispatchEvent(new CustomEvent("ennung:mode", { detail: m, bubbles: false }));
  }

  seg.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => {
    b.addEventListener("click", () => setMode(b.dataset.mode as Mode, true));
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const m = MODES[(MODES.indexOf(mode) + d + 4) % 4];
      setMode(m, true);
      seg.querySelector<HTMLElement>(`[data-mode="${m}"]`)?.focus();
    });
  });
  root.querySelectorAll<HTMLElement>("[data-cmd]").forEach((b) =>
    b.addEventListener("click", () => { cmd = cmds.find((c) => c.id === b.dataset.cmd) ?? cmd; render(); }));
  document.addEventListener("ennung:mode", (e) => setMode((e as CustomEvent<string>).detail as Mode, false));

  // The hold ring fills while the approve button is held (demo only: nothing runs).
  root.querySelectorAll<HTMLElement>("[data-hold]").forEach((b) => {
    const on = () => b.classList.add("holding");
    const off = () => b.classList.remove("holding");
    b.addEventListener("pointerdown", on);
    ["pointerup", "pointerleave", "pointercancel"].forEach((t) => b.addEventListener(t, off));
  });

  const q = new URLSearchParams(location.search);
  if (q.has("mode") || q.has("cmd")) root.classList.add("frozen");
  const qm = q.get("mode") as Mode | null;
  if (qm && MODES.includes(qm)) mode = qm;
  const qc = q.get("cmd");
  if (qc) cmd = cmds.find((c) => c.id === qc) ?? cmd;
  render();
  addEventListener("resize", render);
}
