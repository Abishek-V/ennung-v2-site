// Watch it work: chapter list drives the real recording when it exists, else the built-in mock.
const STEP_MS = 5000;

function fmt(s: number): string {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

function setup(root: HTMLElement): void {
  const frame = root.querySelector<HTMLElement>(".v-frame");
  const list = root.querySelector<HTMLOListElement>("ol");
  const items = Array.from(root.querySelectorAll<HTMLLIElement>("li[data-i]"));
  const video = root.querySelector<HTMLVideoElement>("video.v-real");
  const now = root.querySelector<HTMLElement>("[data-now]");
  const prog = root.querySelector<HTMLElement>("[data-prog]");
  const curEl = root.querySelector<HTMLElement>("[data-cur]");
  if (!frame || !list || !items.length || !prog) return;

  const total = Number(root.dataset.total) || 40;
  const starts = items.map((li) => Number(li.dataset.t) || 0);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = 0;
  let inView = false;
  let timer = 0;
  let hasVideo = false;

  const end = (i: number) => (i + 1 < starts.length ? starts[i + 1] : total);

  function paint(time: number, animate: boolean): void {
    prog!.style.transition = animate ? `width ${STEP_MS}ms linear` : "none";
    prog!.style.width = `${(time / total) * 100}%`;
  }

  function show(i: number, seek = true): void {
    cur = (i + items.length) % items.length;
    frame!.dataset.scene = String(cur);
    items.forEach((li, k) => {
      const on = k === cur;
      li.classList.toggle("cur", on);
      li.setAttribute("aria-selected", on ? "true" : "false");
    });
    list!.setAttribute("aria-activedescendant", items[cur].id);
    if (curEl) curEl.textContent = String(cur + 1);
    if (hasVideo && video) {
      if (seek) video.currentTime = starts[cur];
      return;
    }
    if (now) now.textContent = fmt(starts[cur]);
    paint(starts[cur], false);
    if (playing()) {
      void prog!.offsetWidth;
      paint(end(cur), true);
    }
    schedule();
  }

  const frozen = new URLSearchParams(location.search).has("scene");
  const playing = () => inView && !reduce && !hasVideo && !frozen;

  function schedule(): void {
    clearTimeout(timer);
    frame!.classList.toggle("playing", inView && !reduce);
    if (!playing()) return;
    timer = window.setTimeout(() => show(cur + 1), STEP_MS);
  }

  items.forEach((li, k) => li.addEventListener("click", () => show(k)));
  root.querySelectorAll<HTMLButtonElement>("[data-step]").forEach((b) =>
    b.addEventListener("click", () => show(cur + Number(b.dataset.step))),
  );
  list.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight") show(cur + 1);
    else if (k === "ArrowUp" || k === "ArrowLeft") show(cur - 1);
    else if (k === "Home") show(0);
    else if (k === "End") show(items.length - 1);
    else return;
    e.preventDefault();
  });

  // The real recording takes over once it loads; until then (or if missing) the mock plays.
  if (video) {
    video.addEventListener("loadeddata", () => {
      hasVideo = true;
      video.hidden = false;
      clearTimeout(timer);
      if (inView && !reduce) void video.play().catch(() => {});
    });
    video.addEventListener("timeupdate", () => {
      if (!hasVideo) return;
      const t = video.currentTime;
      if (now) now.textContent = fmt(t);
      paint(t, false);
      let k = 0;
      starts.forEach((s, j) => {
        if (t >= s) k = j;
      });
      if (k !== cur) show(k, false);
    });
    video.load();
  }

  new IntersectionObserver(
    (entries) => {
      inView = entries.some((en) => en.isIntersecting);
      if (hasVideo && video) {
        if (inView && !reduce) void video.play().catch(() => {});
        else video.pause();
      } else show(cur, false);
    },
    { threshold: 0.35 },
  ).observe(frame);

  // `?scene=N` (1-based) opens on one moment, for screenshots.
  if (frozen) root.dataset.frozen = "";
  const pinned = Number(new URLSearchParams(location.search).get("scene"));
  show(pinned >= 1 && pinned <= items.length ? pinned - 1 : 0, false);
}

document.querySelectorAll<HTMLElement>("[data-video]").forEach(setup);
