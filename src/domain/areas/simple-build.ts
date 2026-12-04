import { en, levelOptions, pt, shuffle } from "@/domain/letras/templates";
import type { ArtId, Exercise, LessonStop, Narration, SongStop, StopExercise, StoryStop, Unit, Word } from "@/domain/trail/schema";
import type { SimpleBank, SimpleItem } from "./simple-bank";

// Turns a simple place's bank into its one unit (`<area>-1`), with the usual stops: song, lesson × 3, story, challenge.
// It uses the existing exercise kinds and adaptive slots (2, 3 and 4 cards), so the stop screens play it like any
// other unit. Pure and deterministic: the same bank always gives the same unit (seeded choices, no Math.random).

const MAX_LESSON = 12;
/** At most this many prompt questions in a lesson (the taps come first). */
const MAX_PROMPTS = 2;
/** The challenge's cards that become memory cards. */
const CHALLENGE_CARDS = 6;

type Three = [Exercise, Exercise, Exercise];
const adaptive = (levels: Exercise[]): StopExercise => ({ kind: "adaptive", levels: levels as Three });

/** Everything the templates need: the items in bank order and lookups. */
type Ctx = {
  items: SimpleItem[];
  item(id: string): SimpleItem;
  /** How alike two items are: neighbours in the bank are the closest (three and four, blue and green). */
  score(a: SimpleItem): (b: SimpleItem) => number;
  /** A narration with its display text: what is voiced stays as it is, the screen shows an item as it is written. */
  shown(n: Narration): Narration;
};

function contextOf(bank: SimpleBank): Ctx {
  const byId = new Map(bank.items.map((i) => [i.id, i]));
  const index = new Map(bank.items.map((i, n) => [i.id, n]));
  return {
    items: bank.items,
    item: (id) => {
      const it = byId.get(id);
      if (!it) throw new Error(`${bank.area} bank: unknown item "${id}"`);
      return it;
    },
    score: (a) => (b) => -Math.abs(index.get(a.id)! - index.get(b.id)!),
    shown: (n) => n.map((seg) => displayOf(seg, bank.items)),
  };
}

const bare = (t: string) => t.replace(/[!?.,]+$/, "");
/** An English segment that says an item in another letter case than it is written ("Red!" for "red") shows the written form ("red!"). */
function displayOf(seg: Narration[number], items: readonly SimpleItem[]): Narration[number] {
  if (seg.lang !== "en-US" || seg.display !== undefined) return seg;
  const body = bare(seg.text);
  const item = items.find((i) => i.en !== body && i.en.toLowerCase() === body.toLowerCase());
  if (!item) return seg;
  return { ...seg, display: `${item.en}${seg.text.slice(body.length)}` };
}

const answerOf = (i: SimpleItem): ArtId => i.answerArt ?? i.art;
const list = (items: readonly SimpleItem[]) => `${items.map((i) => i.en).join(", ")}!`;

// ---- templates ----

/** Present a card: it says its word. */
const intro = (ctx: Ctx, i: SimpleItem): Exercise => ({ kind: "intro", wordId: i.art, say: ctx.shown(i.intro ?? i.say) });

/** Hear and tap: Nino asks for the card among 2, 3 or 4 of the place's cards. */
function tap(ctx: Ctx, i: SimpleItem, seed: string, pool: readonly SimpleItem[] = ctx.items): StopExercise {
  const sets = levelOptions(i, pool, ctx.score(i), seed);
  return adaptive(sets.map((s) => ({ kind: "listenTap", prompt: ctx.shown(i.ask), optionIds: s.map((x) => x.art), answerId: i.art })));
}

/** The item's own question ("How many apples?"), answered by its answer card among the other answer cards. */
function promptTap(ctx: Ctx, i: SimpleItem, seed: string, pool: readonly SimpleItem[] = ctx.items): StopExercise {
  const answer = answerOf(i);
  // One candidate per answer card (two items may share one).
  const others = pool.filter((x, n) => answerOf(x) !== answer && ctx.items.findIndex((y) => answerOf(y) === answerOf(x)) === n);
  const sets = levelOptions(i, [i, ...others], ctx.score(i), seed);
  return adaptive(sets.map((s) => ({ kind: "listenTap", prompt: ctx.shown(i.prompt!), optionIds: s.map(answerOf), answerId: answer })));
}

/** True or false: the card, and Nino names it (or its neighbour): "Isso é three? Certo ou errado?" */
function trueFalse(ctx: Ctx, i: SimpleItem, isTrue: boolean): Exercise {
  const n = ctx.items.indexOf(i);
  const said = isTrue ? i : ctx.items[n + 1] ?? ctx.items[n - 1];
  // Nino says the word the way the item is said ("Red!" -> "Red?"), which may be spelt differently from its written form
  const word = said.say.map((x) => x.text).join(" ").replace(/[!?.]+$/, "");
  return { kind: "trueFalse", wordId: i.art, say: ctx.shown([pt("Isso é"), en(`${word}?`), pt("Certo ou errado?")]), isTrue };
}

/** Match each card to its spoken word (3 or 4 cards). */
const match = (items: readonly SimpleItem[]): Exercise => ({ kind: "matchPairs", prompt: [pt("Ligue cada figura à palavra!")], wordIds: items.slice(0, 4).map((i) => i.art) });

/** Tap each card and repeat after Nino (3 to 6 cards). */
const repeat = (ctx: Ctx, items: readonly SimpleItem[]): Exercise => ({
  kind: "tapRepeat",
  prompt: [pt("Toque em cada figura e repita comigo!")],
  items: items.slice(0, 6).map((i) => ({ wordId: i.art, say: ctx.shown(i.say) })),
});

/** The first n distinct items of a list, filled from the bank when it is short (matchPairs wants 3 or 4). */
function atLeast(ctx: Ctx, items: SimpleItem[], n: number): SimpleItem[] {
  const out = [...new Set(items)];
  for (const i of ctx.items) if (out.length < n && !out.includes(i)) out.push(i);
  return out;
}

// ---- stops ----

/** The cards a lesson may use as distractors: the items of this lesson and earlier lessons. A pool that leaves fewer than four distinct answer cards (the first lesson, with three items) is topped up with the nearest items of later lessons. */
function poolOf(ctx: Ctx, taught: readonly SimpleItem[], near: SimpleItem): SimpleItem[] {
  const pool = [...new Set(taught)];
  const distinct = () => new Set(pool.map(answerOf)).size;
  const rest = ctx.items.filter((i) => !pool.includes(i)).sort((a, b) => ctx.score(near)(b) - ctx.score(near)(a));
  while (distinct() < 4 && rest.length) pool.push(rest.shift()!);
  return pool;
}

function lessonExercises(ctx: Ctx, S: SimpleItem[], seed: string, pool: readonly SimpleItem[], alternate: boolean): StopExercise[] {
  // The closing exercises always fit: match, true, false, repeat. The cap is spent on them first, then the intros,
  // then the taps (the first items keep theirs), then the prompt questions.
  const closing: StopExercise[] = [match(S), trueFalse(ctx, S[0], true), trueFalse(ctx, S[S.length - 1], false), repeat(ctx, S)];
  let taps = Math.max(0, Math.min(S.length, MAX_LESSON - closing.length - S.length));
  const prompts = S.filter((i) => i.prompt).slice(0, Math.min(MAX_PROMPTS, Math.max(0, MAX_LESSON - closing.length - S.length - taps)));
  const out: StopExercise[] = [];
  // With alternatePrompts a lesson that has no room left for prompts asks every second item by its prompt instead of the plain tap.
  const swap = alternate && prompts.length === 0;
  S.forEach((i, n) => {
    out.push(intro(ctx, i));
    if (taps-- > 0) out.push(swap && n % 2 === 1 && i.prompt ? promptTap(ctx, i, `${seed}#ask${n}`, pool) : tap(ctx, i, `${seed}#tap${n}`, pool));
  });
  out.push(...prompts.map((i, n) => promptTap(ctx, i, `${seed}#ask${n}`, pool)), ...closing);
  return out;
}

function challengeExercises(ctx: Ctx, items: SimpleItem[], seed: string): StopExercise[] {
  const o = shuffle(items, `${seed}#order`);
  const at = (n: number) => o[n % o.length];
  const ask = (n: number) => (at(n).prompt ? promptTap(ctx, at(n), `${seed}#${n}`) : tap(ctx, at(n), `${seed}#${n}`));
  return [
    tap(ctx, at(0), `${seed}#0`),
    ask(1),
    trueFalse(ctx, at(2), true),
    tap(ctx, at(3), `${seed}#3`),
    match(atLeast(ctx, [at(4), at(5), at(6), at(7)], 3)),
    trueFalse(ctx, at(5), false),
    ask(6),
    repeat(ctx, atLeast(ctx, o.slice(0, 6), 3)),
    tap(ctx, at(7), `${seed}#7`),
  ];
}

/** A fixed two-card question: songs never move the adaptive level. */
function songQuestion(ctx: Ctx, i: SimpleItem, seed: string): Exercise {
  const [two] = levelOptions(i, ctx.items, ctx.score(i), seed);
  return { kind: "listenTap", prompt: ctx.shown(i.ask), optionIds: two.map((x) => x.art), answerId: i.art };
}

/** A word entry for every card the stops show, in bank order: each item's card, then the answer cards of its prompt. */
function wordsOf(ctx: Ctx, stops: Unit["stops"]): Word[] {
  const used = new Set<string>();
  const visit = (e: StopExercise) => {
    switch (e.kind) {
      case "adaptive":
        e.levels.forEach(visit);
        break;
      case "intro":
      case "trueFalse":
        used.add(e.wordId);
        break;
      case "listenTap":
        e.optionIds.forEach((id) => used.add(id));
        break;
      case "tapRepeat":
        e.items.forEach((i) => used.add(i.wordId));
        break;
      case "matchPairs":
        e.wordIds.forEach((id) => used.add(id));
        break;
      case "whatsMissing":
        [...e.shownIds, ...e.optionIds].forEach((id) => used.add(id));
        break;
    }
  };
  for (const s of stops) {
    if (s.kind === "song") {
      s.lyrics.forEach((l) => l.wordId && used.add(l.wordId));
      s.exercises.forEach(visit);
    } else if (s.kind === "story") {
      [s.warmup, s.question].forEach(visit);
      s.pages.forEach((p) => p.hotspots.forEach((h) => used.add(h.wordId)));
    } else {
      s.wordIds.forEach((id) => used.add(id));
      s.exercises.forEach(visit);
    }
  }
  const entry = (id: ArtId, i: SimpleItem): Word => ({ id, en: i.en, pt: i.pt, say: ctx.shown(i.say), ask: ctx.shown(i.ask) });
  const out = new Map<string, Word>();
  for (const i of ctx.items) if (used.has(i.art)) out.set(i.art, entry(i.art, i));
  for (const i of ctx.items) if (used.has(answerOf(i)) && !out.has(answerOf(i))) out.set(answerOf(i), entry(answerOf(i), i));
  return [...out.values()];
}

/** The unit of a simple place, from its bank. */
export function buildSimpleUnit(bank: SimpleBank): Unit {
  const ctx = contextOf(bank);
  const u = bank.unit;
  const id = u.id;

  const lyricItems = [...new Set(u.song.lyrics.flatMap((l) => (l.itemId ? [ctx.item(l.itemId)] : [])))];
  const asked = atLeast(ctx, lyricItems, 1).slice(0, 3);
  const song: SongStop = {
    kind: "song",
    id: `${id}/song`,
    title: "Música",
    opening: u.song.opening,
    bpm: u.song.bpm,
    introBars: u.song.introBars,
    lyrics: u.song.lyrics.map((l) => ({ bar: l.bar, say: l.say, ...(l.itemId ? { wordId: ctx.item(l.itemId).art } : {}) })),
    exercises: asked.map((i, n) => songQuestion(ctx, i, `${id}/song#${n}`)),
    closing: u.song.closing,
  };

  const lessons: LessonStop[] = u.lessons.map((lesson, n) => {
    const stopId = `${id}/lesson-${n + 1}`;
    const S = lesson.itemIds.map(ctx.item);
    const taught = u.lessons.slice(0, n + 1).flatMap((l) => l.itemIds.map(ctx.item));
    return {
      kind: "lesson",
      id: stopId,
      title: `Lição ${n + 1}`,
      opening: lesson.opening,
      wordIds: S.map((i) => i.art),
      exercises: lessonExercises(ctx, S, stopId, poolOf(ctx, taught, S[0]), u.alternatePrompts === true),
      closing: lesson.closing ?? [en("Great job!"), pt("Hoje você aprendeu:"), en(list(S))],
    };
  });

  const st = u.story;
  const storyItems = [...new Set(st.pages.flatMap((p) => p.hotspots.map((h) => ctx.item(h.itemId))))];
  const story: StoryStop = {
    kind: "story",
    id: `${id}/story`,
    title: st.title,
    opening: st.opening ?? [pt("Hora da história! Primeiro, vamos lembrar as figuras.")],
    warmup: match(atLeast(ctx, storyItems, 3)),
    pages: st.pages.map((p) => ({ scene: p.scene, say: p.say, hotspots: p.hotspots.map((h) => ({ wordId: ctx.item(h.itemId).art, x: h.x, y: h.y })) })),
    question: { kind: "listenTap", prompt: st.question.prompt, optionIds: st.question.optionIds.map((x) => ctx.item(x).art), answerId: ctx.item(st.question.answerId).art },
    closing: st.closing ?? [en("Well done!"), pt("Você ouviu uma história em inglês!")],
  };

  const ch = u.challenge;
  const chItems = ch.itemIds.map(ctx.item);
  const challenge: LessonStop = {
    kind: "challenge",
    id: `${id}/challenge`,
    title: "Desafio",
    opening: ch.opening ?? [pt("É hora do desafio! Mostre tudo o que você aprendeu!")],
    wordIds: [...new Set(chItems.map((i) => i.art))].slice(0, CHALLENGE_CARDS),
    exercises: challengeExercises(ctx, chItems, `${id}/challenge`),
    closing: ch.closing ?? [en("Great job!"), pt("Você completou o desafio!")],
    sticker: { id: `sticker-${bank.area}-${ch.sticker.art}`, art: ch.sticker.art, name: ch.sticker.name },
  };

  const stops = [song, ...lessons, story, challenge];
  const words = wordsOf(ctx, stops);
  // The sticker's card is a word of the unit too (the album and the closing show it).
  if (!words.some((w) => w.id === ch.sticker.art)) words.push({ id: ch.sticker.art, en: ch.sticker.name.map((s) => s.text).join(" "), pt: "figurinha", say: ch.sticker.name, ask: ch.sticker.name });
  return { id, title: u.title, banner: u.banner, words, stops };
}
