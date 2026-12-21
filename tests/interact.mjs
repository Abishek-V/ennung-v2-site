// Real-input interaction test for the capsule, disks and safety sections.
// Only real input: page.mouse at element centres (after checking elementFromPoint hits the control),
// page.click (which hit-tests) and page.keyboard. Needs the dev server:
//   npx astro dev --port 4323 --host 127.0.0.1
//   node tests/interact.mjs [--shots <dir>]
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const PAGE = process.env.URL ?? "http://127.0.0.1:4323/ennung-v2-site/";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const shotsAt = process.argv.indexOf("--shots");
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
const plans = JSON.parse(readFileSync(new URL("../src/data/plans.json", import.meta.url), "utf8"));
const decisionsFor = (said) => plans.find((p) => p.said === said && !p.flag).decisions;

let passed = 0;
const failures = [];
function check(ok, what) {
  if (ok) passed++;
  else { failures.push(what); console.log("FAIL", what); }
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
// Keep the dev server's live reload out of the run: other edits must not reload the page mid-test.
await page.routeWebSocket(/.*/, () => {});
await page.goto(PAGE, { waitUntil: "networkidle" });

const shot = async (name, clip) => {
  if (!SHOTS) return;
  const el = clip ? await page.$(clip) : null;
  if (el) await el.screenshot({ path: `${SHOTS}/${name}.png` });
  else await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

/** Centre of a control, and whether a real pointer there lands on it (or inside it). */
async function aim(sel) {
  const h = typeof sel === "string" ? await page.$(sel) : sel;
  if (!h) return { ok: false, x: 0, y: 0, hit: "missing " + sel };
  await h.evaluate(async (el) => {
    const r = el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 20) el.scrollIntoView({ block: "center", behavior: "instant" });
    // Wait until the control stops moving (smooth scroll, springs).
    let last = "";
    for (let i = 0; i < 40; i++) {
      await new Promise((res) => requestAnimationFrame(res));
      const b = el.getBoundingClientRect();
      const now = `${Math.round(b.left)},${Math.round(b.top)}`;
      if (now === last) break;
      last = now;
    }
  });
  return h.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    const ok = !!top && (top === el || el.contains(top));
    const name = (n) => n ? `${n.tagName.toLowerCase()}${n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/).join(".") : ""}` : "nothing";
    return { ok, x, y, hit: name(top) };
  });
}
async function realClick(sel, label) {
  const a = await aim(sel);
  check(a.ok, `${label}: pointer at centre hits the control (got ${a.hit})`);
  await page.mouse.click(a.x, a.y);
  return a;
}
const attr = (sel, fn) => page.$eval(sel, fn);

// ---------------- Capsule ----------------
const EL = "[data-elements]";
const stateIds = await page.$$eval(`${EL} [role=radio][data-state]`, (bs) => bs.map((b) => [b.dataset.state, b.dataset.says]));
for (const [id, caption] of stateIds) {
  await realClick(`${EL} [role=radio][data-state="${id}"]`, `capsule state ${id}`);
  const st = await attr(`${EL} [data-cap]`, (e) => e.dataset.state);
  const cap = await attr(`${EL} p[data-caption]`, (e) => e.textContent.trim());
  check(st === id, `capsule state ${id}: stage shows ${st}`);
  check(cap === caption, `capsule state ${id}: caption "${cap}"`);
  if (["listening", "waiting", "done"].includes(id)) { await page.waitForTimeout(id === "listening" ? 2400 : 450); await shot(`v21-capsule-${id}`, `${EL} [data-stage]`); }
}
check(await attr(`${EL} [role=radio][data-state="rest"]`, (e) => e.textContent.trim()) === "Rest", "state buttons keep their names");
// The approval panel inside the capsule answers.
await realClick(`${EL} [role=radio][data-state="waiting"]`, "capsule waiting again");
await page.waitForTimeout(450);
await realClick(`${EL} [data-approve]`, "capsule Approve");
check(await attr(`${EL} [data-cap]`, (e) => e.dataset.state) === "acting", "Approve moves the capsule to Acting");
await page.waitForTimeout(1800);
check(await attr(`${EL} [data-cap]`, (e) => e.dataset.state) === "done", "Acting runs on to Done");
await realClick(`${EL} [role=radio][data-state="waiting"]`, "capsule waiting for cancel");
await page.waitForTimeout(450);
await realClick(`${EL} [data-cancel]`, "capsule Cancel");
check(await attr(`${EL} [data-cap]`, (e) => e.dataset.state) === "rest", "Cancel folds the capsule to Rest");
// Keyboard on the state control.
await page.focus(`${EL} [role=radio][data-state="rest"]`);
await page.keyboard.press("ArrowRight");
check(await attr(`${EL} [data-cap]`, (e) => e.dataset.state) === "listening", "ArrowRight moves to the next state");

// Menu-bar glyph and its menu.
await realClick(`${EL} [data-mbglyph]`, "menu-bar glyph");
check(await attr(`${EL} [data-menu]`, (e) => !e.hidden), "glyph opens the menu");
await page.waitForTimeout(100);
await shot("v21-capsule-menu", `${EL} [data-desk]`);
const talk = `${EL} [data-menu] [data-toggle]`;
const before = await attr(talk, (e) => e.getAttribute("aria-checked"));
await realClick(talk, "menu Talk back");
check(await attr(talk, (e) => e.getAttribute("aria-checked")) !== before, "Talk back toggles");
await realClick(`${EL} [data-menu] [data-mode="deep"]`, "menu mode Deep work");
check(await attr(`${EL} [data-menu]`, (e) => e.hidden), "choosing a mode closes the menu");
check(await attr("[data-safety] [data-mode='deep']", (e) => e.getAttribute("aria-checked")) === "true", "menu mode updates Safety to Deep work");
check(await attr(`${EL} [data-menuhead]`, (e) => e.textContent.includes("Deep work")), "menu header names the mode");
await realClick(`${EL} [data-mbglyph]`, "menu-bar glyph again");
await realClick(`${EL} [data-menu] [data-mode="balanced"]`, "menu mode Balanced");
check(await attr("[data-safety] [data-mode='balanced']", (e) => e.getAttribute("aria-checked")) === "true", "menu mode back to Balanced in Safety");

// ---------------- Disks ----------------
const RIG = "[data-disks]";
const disks = await page.$$eval(`${RIG} .disk:not(.blank)`, (ls) => ls.map((l) => l.dataset.id));
const diskData = JSON.parse(await attr("[data-disk-data]", (e) => e.textContent));
await page.$eval(RIG, (e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 64));
await page.waitForTimeout(200);
await shot("v21-disks-rest", RIG);

for (const [i, id] of disks.entries()) {
  await page.$eval(RIG, (e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 64));
  await page.waitForTimeout(80);
  const a = await aim(`${RIG} .disk[data-id="${id}"]`);
  check(a.ok, `disk ${id}: pointer at centre hits the disk (got ${a.hit})`);
  const capBox = await page.$eval(`${RIG} [data-cap]`, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height, 60) / 2 }; });
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 8, a.y - 10, { steps: 4 });
  await page.mouse.move(capBox.x, capBox.y + 20, { steps: 20 });
  const mid = await page.$eval(RIG, (r) => ({ dragging: r.classList.contains("dragging"), over: r.classList.contains("over") }));
  check(mid.dragging && mid.over, `disk ${id}: dragging over the notch (dragging=${mid.dragging}, over=${mid.over})`);
  if (i === 0) await shot("v21-disks-middrag");
  await page.mouse.up();
  const ex = diskData.find((d) => d.id === id).examples[0];
  const tool = ex.steps[0].tool;
  try {
    await page.waitForFunction(([sel, s, t]) => { const w = document.querySelector(sel); return w && w.textContent.includes(s) && w.textContent.includes(t); },
      [`${RIG} [data-words]`, ex.said, tool], { timeout: 6000 });
    check(true, "");
  } catch { check(false, `disk ${id}: capsule shows "${ex.said}" → ${tool}`); }
  check(await attr(`${RIG} [data-cap]`, (e) => e.dataset.disk) === id, `disk ${id}: capsule loaded this disk`);
  await page.waitForTimeout(500);
  check(await page.$eval(`${RIG} .disk[data-id="${id}"]`, (e) => !e.classList.contains("drag") && !e.classList.contains("inserted")), `disk ${id}: back on the shelf`);
  if (id === "music") { await page.waitForTimeout(300); await shot("v21-disks-loaded"); }
}

// A drag that misses the notch puts the disk back and loads nothing new.
{
  const a = await aim(`${RIG} .disk[data-id="notes"]`);
  const loadedBefore = await attr(`${RIG} [data-cap]`, (e) => e.dataset.disk);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(a.x + 160, a.y + 30, { steps: 10 }); await page.mouse.up();
  await page.waitForTimeout(400);
  check(await attr(`${RIG} [data-cap]`, (e) => e.dataset.disk) === loadedBefore, "a missed drop loads nothing");
}

// Click a disk: its label opens in the panel.
await page.keyboard.press("Escape");
await realClick(`${RIG} .disk[data-id="finder"]`, "click Finder disk");
check(await attr(`${RIG} [data-detail="finder"]`, (e) => !e.hidden), "clicking a disk opens its panel");
check(await attr(`${RIG} .disk[data-id="finder"]`, (e) => e.classList.contains("sel")), "clicked disk is pulled out");
// Open the shutter on the disk itself.
await realClick(`${RIG} .disk[data-id="finder"] [data-shutter]`, "Finder shutter");
check(await attr(`${RIG} .disk[data-id="finder"]`, (e) => e.classList.contains("open")), "shutter opens on the disk");
check(await attr(`${RIG} [data-detail="finder"]`, (e) => e.classList.contains("open")), "open shutter shows every tool");
await page.waitForTimeout(400);
await shot("v21-disks-panel", RIG);
await realClick(`${RIG} [data-detail="finder"] [data-open]`, "panel Close shutter");
check(await attr(`${RIG} .disk[data-id="finder"]`, (e) => !e.classList.contains("open")), "panel button closes the shutter");
// Load from the panel button.
await realClick(`${RIG} [data-detail="finder"] [data-load]`, "panel Load into the notch");
await page.waitForFunction((sel) => document.querySelector(sel)?.textContent.includes("finder.summary"), `${RIG} [data-words]`, { timeout: 6000 }).then(() => check(true, ""), () => check(false, "Load button shows the Finder plan"));
// Write-protect tab on the disk: Present mode, shared with the page.
await realClick(`${RIG} .disk[data-id="finder"] [data-wp]`, "Finder write-protect tab");
check(await attr(RIG, (e) => e.classList.contains("present")), "write-protect turns on Present");
check(await attr("[data-safety] [data-mode='present']", (e) => e.getAttribute("aria-checked")) === "true", "write-protect sets Safety to Present");
check(await attr(`${EL} [data-menuhead]`, (e) => e.textContent.includes("Present")), "write-protect shows Present in the menu");
check(await attr(`${RIG} [data-words]`, (e) => e.textContent.includes("Present")), "the loaded plan shows its Present decision");
await page.waitForTimeout(300);
await shot("v21-disks-present", RIG);
await realClick(`${RIG} .disk[data-id="finder"] [data-wp]`, "Finder write-protect tab off");
check(await attr(RIG, (e) => !e.classList.contains("present")), "write-protect off leaves Present");
check(await attr("[data-safety] [data-mode='balanced']", (e) => e.getAttribute("aria-checked")) === "true", "write-protect off restores Balanced");

// ---------------- Safety ----------------
const SF = "[data-safety]";
const cmds = JSON.parse(await attr("[data-safety-cmds]", (e) => e.textContent));
const notes = JSON.parse(await attr("[data-safety-notes]", (e) => e.textContent));
for (const mode of ["easy", "balanced", "deep", "present"]) {
  await realClick(`${SF} [data-seg] [data-mode="${mode}"]`, `safety mode ${mode}`);
  check(await attr(`${SF} [data-modeline]`, (e) => e.textContent.trim()) === notes[mode], `safety mode ${mode}: mode note`);
  for (const c of cmds) {
    await realClick(`${SF} [data-cmd="${c.id}"]`, `safety ${mode} / ${c.id}`);
    const want = decisionsFor(c.said)[mode];
    const got = await attr(`${SF} [data-panel]`, (e) => `${e.dataset.view}/${e.dataset.cmd}`);
    check(got === `${want}/${c.id}`, `safety ${mode} / ${c.id}: panel ${got}, captured ${want}`);
    if ((mode === "balanced" && c.id !== "remind") || (mode === "present" && c.id === "tidy") || (mode === "easy" && c.id === "remind")) {
      await page.waitForTimeout(350);
      await shot(`v21-safety-${mode}-${c.id}`, `${SF} .sf-grid`);
    }
  }
}
// Answering the panel: Approve on an edit, Cancel, and the one-second hold on rm -rf.
await realClick(`${SF} [data-seg] [data-mode="balanced"]`, "safety back to balanced");
await realClick(`${SF} [data-cmd="tidy"]`, "safety tidy");
await realClick(`${SF} [data-panel] [data-act="approve"]`, "safety Approve");
check(await attr(`${SF} [data-panel]`, (e) => e.dataset.view) === "done", "Approve shows the receipt");
await realClick(`${SF} [data-cmd="tidy"]`, "safety tidy again");
await realClick(`${SF} [data-panel] [data-act="cancel"]`, "safety Cancel");
check(await attr(`${SF} [data-panel]`, (e) => e.dataset.view) === "cancelled", "Cancel shows Cancelled");
await realClick(`${SF} [data-cmd="rm"]`, "safety rm -rf");
{
  const a = await aim(`${SF} [data-panel] [data-act="hold"]`);
  check(a.ok, `hold button: pointer at centre hits it (got ${a.hit})`);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up();
  check(await attr(`${SF} [data-panel]`, (e) => e.dataset.view) === "hold", "a short press doesn't approve level 4");
  await page.mouse.down(); await page.waitForTimeout(1150);
  check(await attr(`${SF} [data-panel]`, (e) => e.dataset.view) === "done", "a one-second hold approves level 4");
  await page.mouse.up();
}

check(errors.length === 0, `no page errors (${errors.join(" | ")})`);
await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
