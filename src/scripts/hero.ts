/**
 * Hero: the notch capsule you can talk to. Hold Right Option (or press and hold the capsule) and
 * the words reveal one by one with the highlight moving word to word; release and it plans,
 * checks the level and runs or asks. Each press cycles through the real commands in COPY.md.
 * `?state=listening|heard|waiting|result|critical` freezes one state for screenshots.
 */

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
}
type State =
  | "rest" | "listening" | "heard" | "understanding" | "waiting" | "critical"
  | "acting" | "done" | "cancelled";

const LEVELS = ["Look", "Create", "Edit", "Outward", "Critical"] as const;
const WORD_MS = 270;

const COMMANDS: Command[] = [
  {
    said: "put the q3 deck on the left and my notes on the right",
    steps: [
      { tool: "finder.open", level: 0, decision: "runs" },
      { tool: "window.tile", level: 1, decision: "runs" },
      { tool: "window.tile", level: 1, decision: "runs" },
    ],
    kind: "runs",
    done: "Q3 Review.key on the left, Notes on the right.",
  },
  {
    said: "reply to priya and say thursday at four works for me",
    steps: [{ tool: "gmail.reply", level: 1, decision: "runs" }],
    kind: "runs",
    done: "Reply drafted in Gmail. Nothing was sent.",
  },
  {
    said: "tidy my desktop by file type",
    steps: [{ tool: "finder.tidy", level: 2, decision: "asks" }],
    kind: "asks",
    question: "Sort 14 files into 4 folders?",
    preview: ["Screenshots 8 · PDFs 3 · Images 2 · Other 1", "Undo file saved"],
    done: "Sorted 14 files into 4 folders. Undo is in the menu.",
  },
  {
    said: "delete node_modules in the sandbox with rm -rf",
    steps: [{ tool: "terminal.run", level: 4, decision: "hold" }],
    kind: "critical",
    question: "Voice can't approve this. Hold ⏎ for a second.",
    done: "Ran in ~/EnNunG-Sandbox. node_modules is gone.",
  },
  {
    said: "open the nodes called grocery list",
    miss: { start: 2, len: 1, to: "Notes" },
    steps: [{ tool: "notes.open", level: 0, decision: "runs" }],
    kind: "runs",
    done: "Opened “Grocery list” in Notes.",
  },
];

const WING: Record<State, string> = {
  rest: "Hold ⌥",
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
  const cap = hero.querySelector<HTMLElement>("[data-cap]")!;
  const word = hero.querySelector<HTMLElement>("[data-word]")!;
  const said = hero.querySelector<HTMLElement>("[data-said]")!;
  const plan = hero.querySelector<HTMLElement>("[data-plan]")!;
  const preview = hero.querySelector<HTMLElement>("[data-preview]")!;
  const line = hero.querySelector<HTMLElement>("[data-line]")!;
  const hint = hero.querySelector<HTMLElement>("[data-hint]")!;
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
    cap.dataset.state = s;
    hero.dataset.liveState = s;
    word.textContent = WING[s];
    cap.setAttribute(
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
    '<svg class="cap-ring" viewBox="0 0 22 22" aria-hidden="true">' +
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
    cap.classList.remove("holding");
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
    cap.classList.add("holding");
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
    cap.classList.remove("holding");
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
    if (e.key === " " && document.activeElement === cap) {
      e.preventDefault();
      if (!e.repeat) press();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "AltRight") release();
    else if (e.key === "Enter") stopRing();
    else if (e.key === " " && document.activeElement === cap) release();
  });
  window.addEventListener("blur", () => {
    release();
    stopRing();
  });

  cap.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    cap.setPointerCapture(e.pointerId);
    if (state === "waiting") act();
    else if (state === "critical") startRing();
    else press();
  });
  const up = () => {
    release();
    stopRing();
  };
  cap.addEventListener("pointerup", up);
  cap.addEventListener("pointercancel", up);
  cap.addEventListener("contextmenu", (e) => e.preventDefault());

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
      if (copyLabel) copyLabel.textContent = "Install with uv";
    }, 2000);
  });

  /* Frozen states for screenshots */
  const frozen = new URLSearchParams(location.search).get("state");
  if (frozen) freeze(frozen);

  function freeze(name: string) {
    hero.querySelectorAll<HTMLElement>(".cap, .cap *").forEach((el) => (el.style.transition = "none"));
    hero.querySelector<HTMLElement>(".cap-result")!.style.animation = "none";
    const pick = (i: number) => {
      cmd = COMMANDS[i];
      renderWords();
    };
    if (name === "listening") {
      pick(0);
      setState("listening");
      paintWords(6, true);
    } else if (name === "heard") {
      pick(0);
      setState("heard");
      paintWords(99, false);
    } else if (name === "waiting") {
      pick(2);
      paintWords(99, false);
      showWaiting();
    } else if (name === "result") {
      pick(0);
      paintWords(99, false);
      renderPlan();
      setState("done");
      line.innerHTML = `<span class="ok">✓</span><span>${esc(cmd.done)}</span>`;
    } else if (name === "critical") {
      pick(3);
      paintWords(99, false);
      showWaiting();
      cap.dataset.frozenRing = "";
    }
  }
}
