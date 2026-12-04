#!/usr/bin/env node
// The "Ilha completa" journey on a running production build (npm run build && npx next start -p 3500):
// the island with its five places ready -> one stop in each new place (Torre: the song and lesson 1 with a miss and its
// memory round; Jardim: the song; Lago: the song), each followed by the return on the island -> the nest's sections ->
// the memory training. One video and stills per form factor and motion mode. Audio files play at 16x; the requests stay real.
// It also records long tasks (> 50 ms) with the step they happened in, so place entry can be checked.
//   node tools/visual/journey-ilha.cjs [outDir] [baseUrl]
//   ONLY=phone-portrait MOTION=reduce node tools/visual/journey-ilha.cjs
/* eslint-disable @typescript-eslint/no-require-imports -- a plain CommonJS script for node */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const UNITS = { numeros: require("../../content/units/numeros-1.json"), cores: require("../../content/units/cores-1.json"), lago: require("../../content/units/lago-1.json") };
const PLACES = {
  numeros: { pin: "Torre dos Números", enter: "Entrar na torre", back: "Voltar à torre", url: /\/torre$/, unit: "numeros-1" },
  cores: { pin: "Jardim das Cores", enter: "Entrar no jardim", back: "Voltar ao jardim", url: /\/jardim$/, unit: "cores-1" },
  lago: { pin: "Lago das Descobertas", enter: "Ir ao lago", back: "Voltar ao lago", url: /\/lago$/, unit: "lago-1" },
};
// "red!" / "Good morning" / "three" -> the art id of the card, over every word of the three units
const ART = {};
for (const u of Object.values(UNITS)) for (const w of u.words) ART[w.en.toLowerCase().replace(/[^a-z]/g, "")] ??= w.id; // (the first card of a word: the number, not its apples)

const OUT = path.resolve(process.argv[2] ?? "tools/visual/.out/journey-ilha");
const BASE = process.argv[3] ?? "http://localhost:3500";
const ONLY = process.env.ONLY;
const MOTION = process.env.MOTION;
const FORMS = [
  { name: "phone-portrait", width: 390, height: 844 },
  { name: "tablet-landscape", width: 1024, height: 768 },
];
const level1 = (ex) => (ex.kind === "adaptive" ? ex.levels[0] : ex);
const stopOf = (area, slug) => UNITS[area].stops.find((s) => s.id === `${PLACES[area].unit}/${slug}`);

const card = (page, id) => page.locator(`button[data-card="${id}"]:visible`).first();
const word = (page, id) => page.locator(`button[data-word="${id}"]:visible`).first();
const sheetBtn = (page) => page.locator('[data-testid="feedback-area"]:visible button[aria-label="Continuar"]');
async function continueSheet(page) {
  await sheetBtn(page).click({ timeout: 20000 });
  await sheetBtn(page).waitFor({ state: "detached" });
}
async function solve(page, slot) {
  const ex = level1(slot);
  switch (ex.kind) {
    case "intro": await page.locator('main:visible button[aria-label="Continuar"]').click({ timeout: 20000 }); break;
    case "listenTap": await card(page, ex.answerId).click({ timeout: 20000 }); break;
    case "trueFalse": await page.getByRole("button", { name: ex.isTrue ? "Certo" : "Errado" }).click({ timeout: 20000 }); break;
    case "matchPairs":
      for (const id of ex.wordIds) { await card(page, id).click({ timeout: 20000 }); await word(page, id).click(); }
      break;
    case "tapRepeat":
      for (const it of ex.items) await card(page, it.wordId).click({ timeout: 20000 });
      await page.locator('main:visible button[aria-label="Continuar"]').click({ timeout: 20000 });
      break;
    default: throw new Error(`unknown exercise ${ex.kind}`);
  }
  await continueSheet(page);
}
/** The memory round that follows a lesson, or the training from /memoria: flip every card, then tap each asked one. */
async function memoryRound(page) {
  const pill = page.locator(".k-pill-count:visible", { hasText: /^1 de \d+$/ });
  await pill.waitFor({ timeout: 20000 });
  const total = Number((await pill.textContent()).match(/de (\d+)/)[1]);
  for (let i = 0; i < total; i++) {
    await page.getByRole("button", { name: "Virar o cartão" }).click();
    await page.getByRole("button", { name: "Próximo" }).click({ timeout: 20000 });
  }
  for (let i = 0; i < total; i++) {
    await page.locator("button[data-card]:visible").first().waitFor({ timeout: 20000 });
    const asked = (await page.locator(".k-bubble:visible b[lang='en']").first().textContent()).replace(/[^a-z]/gi, "").toLowerCase();
    await card(page, ART[asked]).click();
    await continueSheet(page);
  }
  await page.getByRole("button", { name: "Continuar" }).click({ timeout: 20000 });
  return total;
}

async function journey(browser, form, motion, log) {
  const tag = `${form.name}-${motion === "reduce" ? "reduced" : "full"}`;
  const dir = path.join(OUT, tag);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: form.width, height: form.height },
    reducedMotion: motion,
    recordVideo: { dir: path.join(OUT, `videos-tmp-${tag}`), size: { width: form.width, height: form.height } },
  });
  const today = new Date();
  const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  await ctx.addInitScript(([pk, pv, sk, sv]) => {
    try {
      if (!localStorage.getItem(pk)) localStorage.setItem(pk, pv);
      if (!localStorage.getItem(sk)) localStorage.setItem(sk, sv);
    } catch { /* blocked */ }
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { this.playbackRate = 16; return play.call(this); };
    window.__long = [];
    window.__step = "start";
    try {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push({ step: window.__step, d: Math.round(e.duration) }))).observe({ type: "longtask", buffered: true });
    } catch { /* not supported */ }
  }, [
    "lingoo:profile:v1", JSON.stringify({ version: 1, name: "", age: null, english: "none", onboarding: "skipped", createdAt: null, islands: { descoberta: { letras: { levels: {} } } } }),
    "lingoo:settings:v1", JSON.stringify({ version: 1, ambient: "dia", bedtime: "19:30", pauseMinutes: 0, opening: "auto", motion: "auto", openingSeen: true, lastVisit: day }),
  ]);
  const page = await ctx.newPage();
  const problems = [];
  const longsAll = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && problems.push(`http ${r.status()} ${r.url()}`));
  let n = 0;
  const mark = (s) => page.evaluate((v) => { window.__step = v; }, s).catch(() => {});
  const keepLongs = async () => longsAll.push(...(await page.evaluate(() => window.__long).catch(() => [])));
  const shot = async (name, wait = 350) => {
    await page.waitForTimeout(wait);
    await page.screenshot({ path: path.join(dir, `${String(++n).padStart(2, "0")}-${name}.png`) });
    log(`  shot ${name}`);
  };
  const noScroll = async (label) => {
    const r = await page.evaluate(() => ({ h: document.documentElement.scrollHeight - innerHeight, w: document.documentElement.scrollWidth - innerWidth }));
    if (r.h > 1 || r.w > 1) problems.push(`page scrolls at ${label}: ${r.w}px wide, ${r.h}px tall`);
  };
  const enter = async (area, name) => {
    const P = PLACES[area];
    await mark(`enter-${area}`);
    await page.getByRole("button", { name: P.pin }).click({ timeout: 60000 });
    await shot(`${name}-island-focus`, 2600);
    await page.getByRole("button", { name: P.enter }).click({ timeout: 20000 });
    await page.waitForURL(P.url);
    await shot(`${name}-arrival`, 700);
    await shot(`${name}-ready`, 3200);
    await noScroll(`${name} inside`);
    await mark(`in-${area}`);
  };
  const backFromStop = async (area, name) => {
    await page.locator('[data-testid="star"]:visible, [data-art][data-earned="true"]:visible').first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.getByRole("button", { name: PLACES[area].back }).click({ timeout: 20000 });
    await mark(`return-${area}`);
    await shot(`${name}-return-start`, 1500);
    await shot(`${name}-return-mid`, 2500);
    await page.getByTestId("island").and(page.locator('[data-phase="island"]')).waitFor({ timeout: 60000 });
    await shot(`${name}-return-end`, 800);
    await mark("island");
  };
  const playSong = async (area, name) => {
    await page.locator(`.nz-hit[data-stop="${PLACES[area].unit}/song"]`).click();
    await page.getByRole("button", { name: "Cantar" }).click();
    await shot(`${name}-song-karaoke`, 500);
    await page.getByRole("button", { name: "Continuar" }).click({ timeout: 120000 });
    for (const ex of stopOf(area, "song").exercises) await solve(page, ex);
    await shot(`${name}-song-closing`, 700);
  };
  log(`\n== ${tag}`);
  let step = "start";
  try {
    step = "island";
    await page.goto(`${BASE}/`);
    for (const pin of ["Farol das Línguas", "Árvore das Letras", ...Object.values(PLACES).map((p) => p.pin)]) await page.getByRole("button", { name: pin }).waitFor({ timeout: 40000 });
    await shot("island", 2500);
    const states = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".nz-pin")].map((b) => [b.getAttribute("aria-label"), b.getAttribute("data-state")])));
    log(`  pins: ${JSON.stringify(states)}`);
    for (const p of Object.values(PLACES)) if (states[p.pin] !== "pronto") problems.push(`${p.pin} is not ready on the island: ${states[p.pin]}`);
    await noScroll("island");

    step = "torre";
    await enter("numeros", "torre-1");
    await playSong("numeros", "torre");
    await backFromStop("numeros", "torre-song");
    await enter("numeros", "torre-2");
    await page.locator('.nz-hit[data-stop="numeros-1/lesson-1"]').click();
    await shot("torre-lesson-opening", 700);
    await noScroll("torre lesson opening");
    await page.getByRole("button", { name: "Começar" }).click();
    let missed = false;
    for (const slot of stopOf("numeros", "lesson-1").exercises) {
      const ex = level1(slot);
      if (!missed && ex.kind === "listenTap") {
        missed = true;
        await card(page, ex.answerId).waitFor({ timeout: 20000 });
        const shown = await page.locator("button[data-card]:visible").evaluateAll((els) => els.map((e) => e.getAttribute("data-card")));
        await shot("torre-lesson-listen", 300);
        await noScroll("torre lesson exercise");
        await card(page, shown.find((id) => id !== ex.answerId)).click();
        await shot("torre-lesson-retry", 200);
        await page.locator('[data-kind="retry"]').waitFor({ state: "detached", timeout: 20000 });
      }
      await solve(page, slot);
    }
    await shot("torre-lesson-memory", 600);
    const cards = await memoryRound(page);
    log(`  torre memory round: ${cards} cards`);
    await shot("torre-lesson-closing", 700);
    await backFromStop("numeros", "torre-lesson");

    step = "jardim";
    await enter("cores", "jardim");
    await playSong("cores", "jardim");
    await backFromStop("cores", "jardim-song");

    step = "lago";
    await enter("lago", "lago");
    await playSong("lago", "lago");
    await backFromStop("lago", "lago-song");

    step = "ninho";
    await mark("ninho");
    await page.getByRole("button", { name: "Ninho do Nino" }).first().click();
    await page.waitForURL(/\/ninho$/);
    await shot("ninho", 1500);
    const sections = await page.evaluate(() => [...document.querySelectorAll("section[data-area]")].map((s) => `${s.getAttribute("data-area")}:${(s.querySelector("h3,h2")?.textContent ?? "").trim()}`));
    log(`  ninho sections: ${sections.join(" | ")}`);
    for (const a of ["numeros", "cores", "lago"]) if (!sections.some((s) => s.startsWith(`${a}:`))) problems.push(`the nest has no section for ${a}`);
    await noScroll("ninho");
    await page.getByRole("button", { name: "Voltar para a ilha" }).click();
    await page.waitForURL(/\/$/);

    step = "memoria";
    await mark("memoria");
    // what was kept is due tomorrow: bring it forward so the training has a round
    await page.evaluate(() => {
      const k = "lingoo:progress:v3";
      const p = JSON.parse(localStorage.getItem(k));
      for (const id of Object.keys(p.memory)) p.memory[id].due = "2020-01-01";
      localStorage.setItem(k, JSON.stringify(p));
    });
    await keepLongs(); // (the next page load starts a fresh list)
    await page.goto(`${BASE}/memoria`);
    await shot("memoria", 1200);
    await page.getByRole("button", { name: "Treinar" }).click({ timeout: 20000 });
    await shot("memoria-front", 600);
    const trained = await memoryRound(page);
    log(`  memory training: ${trained} cards`);
    await shot("memoria-end", 700);
  } catch (e) {
    log(`  FAILED at step "${step}": ${String(e.message).split("\n")[0]}`);
    problems.push(`journey stopped at ${step}: ${String(e.message).split("\n")[0]}`);
    await page.screenshot({ path: path.join(dir, "99-failure.png") }).catch(() => {});
  }
  await keepLongs();
  log(`  long tasks (> 50 ms): ${longsAll.length}, worst ${Math.max(0, ...longsAll.map((l) => l.d))} ms, over 100 ms: ${longsAll.filter((l) => l.d > 100).length}`);
  for (const l of longsAll.filter((x) => x.d > 100)) log(`    > 100 ms: ${l.d} ms during "${l.step}"`);
  const video = page.video();
  await ctx.close();
  if (video) {
    const dest = path.join(OUT, "videos");
    fs.mkdirSync(dest, { recursive: true });
    fs.copyFileSync(await video.path(), path.join(dest, `${tag}.webm`));
  }
  fs.rmSync(path.join(OUT, `videos-tmp-${tag}`), { recursive: true, force: true });
  log(problems.length ? `  problems:\n    ${[...new Set(problems)].join("\n    ")}` : "  no console errors, no failed requests");
  return problems;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const sandboxChromium = process.env.PW_CHROMIUM_PATH ?? "/opt/pw-browsers/chromium";
  const browser = await chromium.launch(fs.existsSync(sandboxChromium) ? { executablePath: sandboxChromium } : {});
  const lines = [];
  const log = (l) => { console.log(l); lines.push(l); };
  let failed = 0;
  try {
    for (const form of FORMS) {
      if (ONLY && form.name !== ONLY) continue;
      for (const motion of ["no-preference", "reduce"]) {
        if (MOTION && motion !== MOTION) continue;
        failed += (await journey(browser, form, motion, log)).length;
      }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(OUT, `journey-${ONLY ?? "all"}-${MOTION ?? "both"}.log`), lines.join("\n") + "\n");
  }
  process.exit(failed ? 1 : 0);
})();
