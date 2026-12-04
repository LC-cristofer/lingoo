import { expect, test, type Locator, type Page } from "@playwright/test";
import { PROFILE_KEY, skipOnboarding } from "./helpers";
import { getUnit } from "../src/domain/trail/content";
import { resolve } from "../src/domain/nestoy/level";
import type { Exercise, Stop, StopExercise } from "../src/domain/trail/schema";

const unit = getUnit("lago-1")!;
const stopOf = (slug: string): Stop => unit.stops.find((s) => s.id === `lago-1/${slug}`)!;
/** The gesture card of each phrase, by the letters of what Nino says ("hello", "mynameisnino"). */
const GESTURE_ART: Record<string, string> = Object.fromEntries(unit.words.filter((w) => w.id.startsWith("gesture-")).map((w) => [w.say.map((s) => s.text).join("").replace(/[^a-z]/gi, "").toLowerCase(), w.id]));

/** Before the page loads: a profile put off but "no English yet", a fake speechSynthesis (no browser voice is ever needed) and audio at 16x. */
async function instrument(page: Page) {
  await page.addInitScript((key: string) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({ version: 1, name: "", age: null, english: "none", onboarding: "skipped", createdAt: null, islands: { descoberta: { letras: { levels: {} } } } }));
    }
  }, PROFILE_KEY);
  await skipOnboarding(page);
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    const fake = {
      speaking: false, pending: false, paused: false, onvoiceschanged: null,
      speak(u: SpeechSynthesisUtterance) {
        spoken.push(u.text);
        setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 0);
      },
      cancel() {}, pause() {}, resume() {}, getVoices: () => [], addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    };
    Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.playbackRate = 16;
      return play.call(this);
    };
  });
}

const card = (page: Page, id: string): Locator => page.locator(`button[data-card="${id}"]:visible`).first();
const word = (page: Page, id: string): Locator => page.locator(`button[data-word="${id}"]:visible`).first();
const sheetContinue = (page: Page): Locator => page.locator('[data-testid="feedback-area"]:visible button[aria-label="Continuar"]');
const sheet = (page: Page): Locator => page.locator('[data-testid="feedback-area"]:visible [data-kind]');
const thread = (page: Page, i: number): Locator => page.locator(`#Lisl .thread[data-i="${i}"]`);
const growth = (page: Page, level: number): Locator => page.locator(`#Lisl .lago-l${level}`);

async function continueSheet(page: Page) {
  await sheetContinue(page).click({ timeout: 20_000 });
  await expect(sheetContinue(page)).toHaveCount(0);
}

/** Answers one exercise right. An adaptive slot keeps its answer at every level, so level 1 says what to tap. */
async function solve(page: Page, slot: StopExercise) {
  const ex: Exercise = resolve(slot, 1);
  switch (ex.kind) {
    case "intro":
      await page.locator('main:visible button[aria-label="Continuar"]').click({ timeout: 20_000 });
      break;
    case "listenTap":
      await card(page, ex.answerId).click({ timeout: 20_000 });
      break;
    case "trueFalse":
      await page.getByRole("button", { name: ex.isTrue ? "Certo" : "Errado" }).click({ timeout: 20_000 });
      break;
    case "matchPairs":
      for (const id of ex.wordIds) {
        await card(page, id).click({ timeout: 20_000 });
        await word(page, id).click();
      }
      break;
    case "tapRepeat":
      for (const it of ex.items) await card(page, it.wordId).click({ timeout: 20_000 });
      await page.locator('main:visible button[aria-label="Continuar"]').click({ timeout: 20_000 });
      break;
    case "whatsMissing":
      await page.locator('[data-row="options"]:visible').waitFor({ timeout: 20_000 });
      await card(page, ex.missingId).click();
      break;
  }
  await continueSheet(page);
}

/** The lesson's memory round: flip every card, then tap each asked phrase's gesture. */
async function memoryRound(page: Page): Promise<number> {
  const pill = page.locator(".k-pill-count:visible", { hasText: /^1 de \d+$/ });
  await expect(pill).toBeVisible({ timeout: 20_000 });
  const total = Number((await pill.textContent())!.match(/de (\d+)/)![1]);
  for (let i = 0; i < total; i++) {
    await page.getByRole("button", { name: "Virar o cartão" }).click();
    await page.getByRole("button", { name: "Próximo" }).click({ timeout: 20_000 });
  }
  for (let i = 0; i < total; i++) {
    await expect(page.locator("button[data-card]:visible").first()).toBeVisible({ timeout: 20_000 });
    const asked = (await page.locator(".k-bubble:visible b[lang='en']").first().textContent())!.replace(/[^a-z]/gi, "").toLowerCase();
    // every option is a gesture card of this place (the check never asks outside the Lago)
    for (const id of await page.locator("button[data-card]:visible").evaluateAll((els) => els.map((e) => e.getAttribute("data-card")))) expect(id).toMatch(/^gesture-/);
    await card(page, GESTURE_ART[asked]).click();
    await continueSheet(page);
  }
  await page.getByRole("button", { name: "Continuar" }).click({ timeout: 20_000 }); // the summary
  return total;
}

/** From the island: the lake's pin, Nino walks there, "Ir ao lago" dives in. */
async function enterLake(page: Page) {
  await page.getByRole("button", { name: "Lago das Descobertas" }).click({ timeout: 60_000 });
  await expect(page.getByTestId("island").getByTestId("nino-card")).toContainText("Inglês · Hello!");
  await page.getByRole("button", { name: "Ir ao lago" }).click({ timeout: 20_000 });
  await expect(page).toHaveURL(/\/lago$/);
}

/** A finished stop's "Voltar ao lago" opens the island's return on the lake. */
async function backFromStop(page: Page, slug: string) {
  await expect(page.locator('[data-testid="star"]:visible')).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Voltar ao lago" }).click();
  await expect(page).toHaveURL(new RegExp(`/(\\?volta=lago-1%2F${slug})?$`));
  await expect(page.getByTestId("island")).toHaveAttribute("data-return", "lago", { timeout: 20_000 });
  await expect(page.getByTestId("island")).toHaveAttribute("data-phase", "island", { timeout: 60_000 });
}

test("the Lago das Descobertas: enter, play the song and a lesson (one wrong, then right), come back to the lake, the teal thread and its growth", async ({ page }) => {
  test.setTimeout(600_000);
  await page.clock.install({ time: new Date(2026, 10, 26, 10, 0, 0) });
  await instrument(page);
  const failed: string[] = [];
  page.on("response", (r) => {
    if (new URL(r.url()).pathname.startsWith("/audio/") && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await test.step("the island: the lake is ready (no sprout), level 1, no teal thread yet", async () => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Lago das Descobertas" })).toHaveAttribute("data-state", "pronto");
    await expect(page.locator("#Lisl #lago .sprout")).toHaveCount(0);
    await expect(growth(page, 2)).toHaveAttribute("opacity", /^0(\.0+)?$/);
    await expect(thread(page, 4)).toHaveAttribute("opacity", "0");
  });

  await test.step("tap the lake, enter: the inside opens on the song", async () => {
    await enterLake(page);
    await expect(page.getByTestId("area")).toHaveAttribute("data-area", "lago");
    await expect(page.locator('.nz-hit[data-stop="lago-1/song"]')).toHaveAttribute("data-status", "current", { timeout: 20_000 });
    await expect(page.locator(".nz-hit")).toHaveCount(6);
    await page.locator('.nz-hit[data-stop="lago-1/song"]').click();
    await expect(page).toHaveURL(/\/parada\/lago-1\/song$/);
  });

  await test.step("Música: the greetings chant and its questions, then back on the island at the lake with the teal thread and a fuller lake", async () => {
    const song = stopOf("song");
    if (song.kind !== "song") throw new Error("song expected");
    await page.getByRole("button", { name: "Cantar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click({ timeout: 120_000 });
    for (const ex of song.exercises) await solve(page, ex);
    await backFromStop(page, "song");
    await expect(thread(page, 4)).toHaveAttribute("opacity", "1"); // the lake's thread
    await expect(thread(page, 4)).toHaveAttribute("stroke", "#2EB8A4");
    await expect(thread(page, 0)).toHaveAttribute("opacity", "0"); // the farol was never played
    await expect(thread(page, 1)).toHaveAttribute("opacity", "0"); // nor the tree
    await expect(thread(page, 2)).toHaveAttribute("opacity", "0"); // nor the tower
    await expect(thread(page, 3)).toHaveAttribute("opacity", "0"); // nor the garden
    await expect(growth(page, 2)).toHaveAttribute("opacity", "1.000", { timeout: 20_000 }); // level 2: lily pads and reeds
    await expect(growth(page, 3)).toHaveAttribute("opacity", /^0(\.0+)?$/);
  });

  await test.step("Lição 1 with one wrong answer, then right; the memory round asks phrases", async () => {
    await enterLake(page);
    const hit = page.locator('.nz-hit[data-stop="lago-1/lesson-1"]');
    await expect(hit).toHaveAttribute("data-status", "current", { timeout: 20_000 });
    await hit.click();
    await expect(page).toHaveURL(/\/parada\/lago-1\/lesson-1$/);
    const lesson = stopOf("lesson-1");
    if (lesson.kind !== "lesson") throw new Error("lesson expected");
    await page.getByRole("button", { name: "Começar" }).click();
    let wrongAt = -1;
    for (let i = 0; i < lesson.exercises.length; i++) {
      const ex = resolve(lesson.exercises[i], 1);
      if (wrongAt < 0 && ex.kind === "listenTap") {
        wrongAt = i;
        await expect(card(page, ex.answerId)).toBeVisible({ timeout: 20_000 });
        const shown = await page.locator("button[data-card]:visible").evaluateAll((els) => els.map((e) => e.getAttribute("data-card")!));
        const wrong = shown.find((id) => id !== ex.answerId)!;
        await card(page, wrong).click();
        await expect(sheet(page)).toHaveAttribute("data-kind", "retry");
        await expect(sheet(page)).toContainText("Opa! Vamos tentar de novo.");
        await expect(sheet(page)).toHaveCount(0, { timeout: 20_000 }); // the retry hands the exercise back
      }
      await solve(page, lesson.exercises[i]);
    }
    expect(wrongAt).toBeGreaterThanOrEqual(0);
    expect(await memoryRound(page)).toBe(4);
    await backFromStop(page, "lesson-1");
    await expect(thread(page, 4)).toHaveAttribute("opacity", "1");
  });

  await test.step("the nest keeps the teal thread", async () => {
    await page.getByRole("button", { name: "Ninho do Nino" }).first().click();
    await expect(page).toHaveURL(/\/ninho$/);
    await expect(thread(page, 4)).toHaveAttribute("opacity", "1");
    await expect(thread(page, 4)).toHaveAttribute("stroke", "#2EB8A4");
  });

  await test.step("replaying the finished song and finishing it again: no return on the island (no growth, no thread replay)", async () => {
    await page.goto("/parada/lago-1/song");
    await page.getByRole("button", { name: "Cantar" }).click();
    await page.getByRole("button", { name: "Continuar" }).click({ timeout: 120_000 });
    const song = stopOf("song");
    if (song.kind !== "song") throw new Error("song expected");
    for (const ex of song.exercises) await solve(page, ex);
    await expect(page.locator('[data-testid="star"]:visible')).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Voltar ao lago" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("island")).toHaveAttribute("data-phase", "island", { timeout: 20_000 });
    await expect(page.getByTestId("island")).toHaveAttribute("data-return", "none");
  });

  await test.step("every line had a file: no browser voice, no failed audio request, no page error", async () => {
    expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.filter((t) => t !== ""))).toEqual([]);
    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
  });
});
