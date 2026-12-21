/**
 * Pinned header: hairline after scrolling, the active link, a small capsule under the centre
 * naming the section on screen once the hero has gone, and the menu sheet on small screens.
 */
const NAMES: Record<string, string> = {
  video: "How it works",
  capsule: "The capsule",
  moments: "Where it helps",
  apps: "Apps",
  safety: "Safety",
  install: "Install",
  compare: "Compared",
  faq: "Questions",
};

export function initHeader(): void {
  const hd = document.querySelector<HTMLElement>("[data-header]");
  if (!hd) return;
  const word = hd.querySelector<HTMLElement>("[data-now-word]")!;
  const menu = hd.querySelector<HTMLButtonElement>("[data-menu]")!;
  const sheet = hd.querySelector<HTMLElement>("[data-sheet]")!;
  const links = Array.from(hd.querySelectorAll<HTMLAnchorElement>("[data-nav]"));
  const hero = document.getElementById("top");

  const onScroll = () => hd.classList.toggle("scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Which section is on screen: the last one whose top has passed a line 40% down the viewport.
  const sections = Object.keys(NAMES)
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => !!el);
  let current = "";
  let heroGone = false;

  function paint() {
    let id = "";
    if (heroGone) {
      const line = window.innerHeight * 0.4;
      for (const s of sections) if (s.getBoundingClientRect().top <= line) id = s.id;
    }
    hd!.classList.toggle("has-now", !!id);
    links.forEach((a) => a.classList.toggle("on", a.dataset.nav === id));
    if (id && id !== current) {
      word.textContent = NAMES[id];
      word.classList.remove("swap");
      void word.offsetWidth;
      word.classList.add("swap");
    }
    current = id;
  }

  if (hero) {
    new IntersectionObserver(
      ([e]) => {
        heroGone = !e.isIntersecting;
        paint();
      },
      { rootMargin: "-52px 0px 0px 0px", threshold: 0.12 },
    ).observe(hero);
  } else heroGone = true;

  const io = new IntersectionObserver(paint, {
    rootMargin: "0px 0px -55% 0px",
    threshold: [0, 1],
  });
  sections.forEach((s) => io.observe(s));
  window.addEventListener("scroll", () => requestAnimationFrame(paint), { passive: true });
  paint();

  // `?jump` + a hash lands on that section without smooth scrolling (for screenshots).
  if (new URLSearchParams(location.search).has("jump") && location.hash) {
    document.documentElement.style.scrollBehavior = "auto";
    window.addEventListener("load", () => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
      setTimeout(paint, 50);
    });
  }

  // Small screens: menu sheet.
  function setOpen(open: boolean) {
    menu.setAttribute("aria-expanded", String(open));
    sheet.hidden = !open;
  }
  menu.addEventListener("click", () => setOpen(sheet.hidden));
  sheet.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sheet.hidden) {
      setOpen(false);
      menu.focus();
    }
  });
}
