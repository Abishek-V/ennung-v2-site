/**
 * Hero: the notch capsule you can talk to. Hold Right Option (or press and hold the capsule) and
 * the words reveal one by one with the highlight moving word to word; release and it plans,
 * checks the level and runs or asks. Each press cycles through the real commands in COPY.md.
 * `?state=listening|heard|waiting|result|critical` freezes one state for screenshots.
 */

import plans from "../data/plans.json";

type Level = 0 | 1 | 2 | 3 | 4;
type Decision = "runs" | "asks" | "hold";
interface Step { tool: string; level: Level; decision: Decision }
interface Command {
  said: string;
  miss?: { start: number; len: number; to: string };
  steps: Step[];
  kind: "runs" | "asks" | "critical";
  question?: string;
  preview?: string[];
  done: string;
  planned: string;
}
type State =
  | "rest" | "listening" | "heard" | "understanding" | "waiting" | "critical"
  | "acting" | "done" | "cancelled";

const LEVELS = ["Look", "Create", "Edit", "Outward", "Critical"] as const;
const WORD_MS = 270;

interface Plan {
  said: string;
  path: string;
  plan_ms: number;
  flag?: string | null;
  steps: { tool: string; level: number; args: Record<string, unknown> }[];
  decisions: Record<string, string>;
}

/** The words, the fix and the receipt come from COPY.md; steps, levels and timing from plans.json. */
const SPEC: Omit<Command, "steps" | "kind" | "planned">[] = [
  { said: "remind me to call amma at six", done: "Reminder set: Call Amma, today at 6:00 PM" },
  {
    said: "open the nodes called grocery list",
    miss: { start: 2, len: 1, to: "Notes" },
    done: "Opened “Grocery list” in Notes",
  },
  { said: "play some ilaiyaraaja, a little quieter", done: "Playing Ilaiyaraaja, volume down a step" },
  {
    said: "tidy my desktop by file type",
    question: "Tidy the Desktop by file type?",
    preview: ["folder  ~/Desktop", "files sorted into folders by type, with an undo file"],
    done: "Tidied the Desktop. Undo is in the menu.",
  },
  {
    said: "delete node_modules in the sandbox with rm -rf",
    question: "Voice can't approve this. Hold ⏎ for a second.",
    done: "Ran in the sandbox. node_modules is gone.",
  },
];

const DECISION: Record<string, Decision> = { run: "runs", ask: "asks", hold: "hold" };

function fromPlan(spec: (typeof SPEC)[number]): Command {
  const plan = (plans as Plan[]).find((p) => p.said === spec.said && !p.flag);
  if (!plan) throw new Error(`No correct captured plan for: ${spec.said}`);
  const decision = DECISION[plan.decisions.balanced] ?? "asks";
  const steps = plan.steps.map((s) => ({ tool: s.tool, level: s.level as Level, decision }));
  const kind = decision === "runs" ? "runs" : decision === "asks" ? "asks" : "critical";
  const secs = (plan.plan_ms / 1000).toFixed(1);
  const planned = `planned in ${secs} s ${plan.path === "fast" ? "on the fast path" : "by the local model"}`;
  let preview = spec.preview;
  const cmd = plan.steps[0].args.command;
  if (typeof cmd === "string") preview = [cmd, `in ${String(plan.steps[0].args.folder ?? "")}`];
  return { ...spec, steps, kind, planned, preview };
}

const COMMANDS: Command[] = SPEC.map(fromPlan);

const WING: Record<State, string> = {
  rest: "Hold ⌥ to talk",
  listening: "Listening",
  heard: "Heard",
  understanding: "Understanding",
  waiting: "Waiting for you",
  critical: "Waiting for you",
  acting: "Acting",
  done: "Done",
  cancelled: "Cancelled",
};

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function initHero(): void {
  const found = document.querySelector<HTMLElement>("[data-hero]");
  if (!found) return;
  const hero: HTMLElement = found;
  const hcap = hero.querySelector<HTMLElement>("[data-cap]")!;
  const word = hero.querySelector<HTMLElement>("[data-word]")!;
  const said = hero.querySelector<HTMLElement>("[data-said]")!;
  const plan = hero.querySelector<HTMLElement>("[data-plan]")!;
  const preview = hero.querySelector<HTMLElement>("[data-preview]")!;
  const line = hero.querySelector<HTMLElement>("[data-line]")!;
  const hint = hero.querySelector<HTMLElement>("[data-hint]")!;
  const ms = hero.querySelector<HTMLElement>("[data-ms]")!;
  const live = hero.querySelector<HTMLElement>("[data-live]")!;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let state: State = "rest";
  let cmd: Command = COMMANDS[0];
  let next = 0;
  let heard = 0; // words fully heard
  let holding = false; // talk key or pointer held
  let ringHeld = false;
  let timers: number[] = [];

  const after = (ms: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  function announce(text: string) {
    live.textContent = text;
  }

  function setState(s: State) {
    state = s;
    hcap.dataset.state = s;
    hero.dataset.liveState = s;
    word.textContent = WING[s];
    hcap.setAttribute(
      "aria-label",
      s === "rest" ? "Hold to talk. Or hold the Right Option key." : `EnNunG: ${WING[s]}`,
    );
  }

  /* Words */
  function renderWords() {
    const words = cmd.said.split(" ");
    const parts: string[] = [];
    words.forEach((w, i) => {
      if (cmd.miss && i === cmd.miss.start) parts.push('<span class="miss">');
      parts.push(`<span class="w" data-i="${i}">${esc(w)}</span>`);
      if (cmd.miss && i === cmd.miss.start + cmd.miss.len - 1) parts.push("</span>");
      parts.push(" ");
    });
    said.innerHTML = parts.join("");
  }

  function paintWords(n: number, current: boolean) {
    said.querySelectorAll<HTMLElement>(".w").forEach((el, i) => {
      el.classList.toggle("h", i < n);
      el.classList.toggle("now", current && i === n);
    });
  }

  function strikeMiss() {
    const miss = said.querySelector<HTMLElement>(".miss");
    if (!miss || !cmd.miss) return;
    miss.classList.add("struck");
    const fix = document.createElement("span");
    fix.className = "fix";
    fix.textContent = cmd.miss.to;
    miss.after(" ", fix);
  }

  /* Result */
  function renderPlan() {
    ms.textContent = cmd.planned;
    plan.innerHTML = cmd.steps
      .map((s) => {
        const dec = s.decision === "hold" ? "hold ⏎" : s.decision;
        const cls = s.decision === "runs" ? "" : s.decision === "asks" ? " asks" : " hold";
        return (
          `<li style="color:var(--l${s.level})"><span class="lv"></span>` +
          `<span class="tool">${s.tool}</span><span class="sep">·</span>` +
          `<span>${LEVELS[s.level]}</span><span class="dec${cls}">${dec}</span></li>`
        );
      })
      .join("");
  }

  const ring =
    '<svg class="hcap-ring" viewBox="0 0 22 22" aria-hidden="true">' +
    '<circle class="bg" cx="11" cy="11" r="9"/><circle class="fg" cx="11" cy="11" r="9"/></svg>';

  function showWaiting() {
    renderPlan();
    preview.innerHTML = (cmd.preview ?? []).map((p) => `<p>${esc(p)}</p>`).join("");
    if (cmd.kind === "critical") {
      setState("critical");
      line.innerHTML = `${ring}<span>${esc(cmd.question!)}</span>`;
      hint.innerHTML = "<kbd>hold ⏎</kbd><span>approve</span><span>·</span><kbd>esc</kbd><span>cancel</span>";
      announce(`Critical: ${cmd.steps[0].tool}. Voice can't approve this. Hold Return for a second, or press Escape to cancel.`);
    } else {
      setState("waiting");
      line.textContent = cmd.question!;
      hint.innerHTML = '<kbd class="approve">⏎</kbd><span>approve</span><span>·</span><kbd>esc</kbd><span>cancel</span>';
      announce(`Waiting for you. ${cmd.question} Press Return to approve or Escape to cancel.`);
    }
  }

  function act() {
    clearTimers();
    hcap.classList.remove("holding");
    renderPlan();
    setState("acting");
    line.innerHTML = '<span class="no">…</span>';
    hint.innerHTML = "";
    announce("Acting.");
    after(reduce.matches ? 200 : 650, () => {
      setState("done");
      line.innerHTML = `<span class="ok">✓</span><span>${esc(cmd.done)}</span>`;
      announce(`Done. ${cmd.done}`);
      after(7000, rest);
    });
  }

  function cancel() {
    if (state === "rest") return;
    clearTimers();
    holding = false;
    stopRing();
    renderPlan();
    setState("cancelled");
    line.innerHTML = '<span class="no">✕</span><span>Cancelled. Nothing ran.</span>';
    hint.innerHTML = "";
    announce("Cancelled. Nothing ran.");
    after(2600, rest);
  }

  function rest() {
    clearTimers();
    setState("rest");
    announce("");
  }

  function result() {
    if (cmd.kind === "runs") act();
    else showWaiting();
  }

  function understand() {
    setState("understanding");
    announce("Understanding.");
    after(reduce.matches ? 300 : 800, result);
  }

  /* Listening */
  function finishListening() {
    if (state !== "listening") return;
    clearTimers();
    heard = cmd.said.split(" ").length;
    paintWords(heard, false);
    if (cmd.miss) {
      setState("heard");
      announce(`Heard: ${cmd.said}. Corrected to ${cmd.miss.to}.`);
      after(250, () => {
        strikeMiss();
        after(1000, understand);
      });
    } else {
      after(200, understand);
    }
  }

  function tick() {
    const total = cmd.said.split(" ").length;
    heard += 1;
    if (heard >= total) {
      paintWords(total, false);
      after(300, finishListening);
      return;
    }
    paintWords(heard, true);
    after(WORD_MS + (cmd.said.split(" ")[heard].length > 6 ? 70 : 0), tick);
  }

  function press() {
    if (state === "waiting" || state === "critical" || state === "listening") return;
    clearTimers();
    holding = true;
    cmd = COMMANDS[next % COMMANDS.length];
    next += 1;
    heard = 0;
    renderWords();
    plan.innerHTML = "";
    ms.textContent = "";
    preview.innerHTML = "";
    line.innerHTML = "";
    hint.innerHTML = "";
    setState("listening");
    announce(`Listening. You say: ${cmd.said}`);
    if (reduce.matches) {
      heard = cmd.said.split(" ").length;
      paintWords(heard, false);
      after(1400, finishListening);
    } else {
      paintWords(0, true);
      after(WORD_MS + 120, tick);
    }
  }

  function release() {
    if (!holding) return;
    holding = false;
    if (state === "listening") finishListening();
  }

  /* Level 4: one-second hold */
  function startRing() {
    if (state !== "critical" || ringHeld) return;
    ringHeld = true;
    hcap.classList.add("holding");
    after(1000, () => {
      if (ringHeld) {
        ringHeld = false;
        act();
      }
    });
  }
  function stopRing() {
    if (!ringHeld) return;
    ringHeld = false;
    hcap.classList.remove("holding");
    clearTimers();
  }

  /* Input */
  window.addEventListener("keydown", (e) => {
    if (e.code === "AltRight") {
      e.preventDefault();
      if (!e.repeat) press();
      return;
    }
    if (e.key === "Escape" && state !== "rest") {
      e.preventDefault();
      cancel();
      return;
    }
    if (e.key === "Enter") {
      if (state === "waiting") {
        e.preventDefault();
        act();
      } else if (state === "critical") {
        e.preventDefault();
        if (!e.repeat) startRing();
      }
      return;
    }
    if (e.key === " " && document.activeElement === hcap) {
      e.preventDefault();
      if (!e.repeat) press();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "AltRight") release();
    else if (e.key === "Enter") stopRing();
    else if (e.key === " " && document.activeElement === hcap) release();
  });
  window.addEventListener("blur", () => {
    release();
    stopRing();
  });

  hcap.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    hcap.setPointerCapture(e.pointerId);
    if (state === "waiting") act();
    else if (state === "critical") startRing();
    else press();
  });
  const up = () => {
    release();
    stopRing();
  };
  hcap.addEventListener("pointerup", up);
  hcap.addEventListener("pointercancel", up);
  hcap.addEventListener("contextmenu", (e) => e.preventDefault());

  /* Install copy */
  const copyBtn = hero.querySelector<HTMLButtonElement>("[data-copy]");
  const copyLabel = hero.querySelector<HTMLElement>("[data-copy-label]");
  copyBtn?.addEventListener("click", async () => {
    const text = copyBtn.dataset.copy ?? "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    copyBtn.classList.add("copied");
    if (copyLabel) copyLabel.textContent = "Copied";
    announce("Install command copied.");
    window.setTimeout(() => {
      copyBtn.classList.remove("copied");
      if (copyLabel) copyLabel.textContent = "Copy install command";
    }, 2000);
  });

  /* Frozen states for screenshots */
  const frozen = new URLSearchParams(location.search).get("state");
  if (frozen) freeze(frozen);

  function freeze(name: string) {
    hero.querySelectorAll<HTMLElement>(".hcap, .hcap *").forEach((el) => (el.style.transition = "none"));
    hero.querySelector<HTMLElement>(".hcap-result")!.style.animation = "none";
    const pick = (i: number) => {
      cmd = COMMANDS[i];
      renderWords();
    };
    if (name === "listening") {
      pick(0);
      setState("listening");
      paintWords(6, true);
    } else if (name === "heard") {
      pick(1);
      setState("heard");
      paintWords(99, false);
      strikeMiss();
    } else if (name === "waiting") {
      pick(3);
      paintWords(99, false);
      showWaiting();
    } else if (name === "result") {
      pick(0);
      paintWords(99, false);
      renderPlan();
      setState("done");
      line.innerHTML = `<span class="ok">✓</span><span>${esc(cmd.done)}</span>`;
    } else if (name === "critical") {
      pick(4);
      paintWords(99, false);
      showWaiting();
      hcap.dataset.frozenRing = "";
    }
  }
}
