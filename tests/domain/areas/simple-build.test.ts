import { describe, expect, it } from "vitest";
import { buildSimpleUnit } from "@/domain/areas/simple-build";
import { parseSimpleBank } from "@/domain/areas/simple-bank";
import { parseUnit, type Exercise, type StopExercise } from "@/domain/trail/schema";
import bankJson from "./test-bank.json";

const bank = () => parseSimpleBank(structuredClone(bankJson));
const SLUGS = ["song", "lesson-1", "lesson-2", "lesson-3", "story", "challenge"];
const flat = (e: StopExercise): Exercise[] => (e.kind === "adaptive" ? e.levels : [e]);

describe("parseSimpleBank", () => {
  it("parses the test bank", () => {
    expect(bank().area).toBe("numeros");
  });
  it("rejects unknown item ids, duplicates and a unit id of another area", () => {
    const b = structuredClone(bankJson);
    b.unit.lessons[0].itemIds = ["apple", "ball", "nope"];
    expect(() => parseSimpleBank(b)).toThrow(/nope/);
    const d = structuredClone(bankJson);
    d.items.push(d.items[0]);
    expect(() => parseSimpleBank(d)).toThrow(/duplicate/);
    const u = structuredClone(bankJson);
    u.unit.id = "cores-1";
    expect(() => parseSimpleBank(u)).toThrow(/numeros-1/);
    const q = structuredClone(bankJson);
    q.unit.story.question.answerId = "cat";
    expect(() => parseSimpleBank(q)).toThrow(/answer/);
  });
});

describe("buildSimpleUnit", () => {
  it("makes an ordinary unit: passes parseUnit, the six stops in order with <area>-1/<slug> ids", () => {
    const unit = parseUnit(buildSimpleUnit(bank()));
    expect(unit.id).toBe("numeros-1");
    expect(unit.title).toBe("Test things");
    expect(unit.stops.map((s) => s.id)).toEqual(SLUGS.map((s) => `numeros-1/${s}`));
    expect(unit.stops.map((s) => s.kind)).toEqual(["song", "lesson", "lesson", "lesson", "story", "challenge"]);
  });

  it("is deterministic and byte-stable", () => {
    const a = JSON.stringify(buildSimpleUnit(bank()), null, 2);
    const b = JSON.stringify(buildSimpleUnit(bank()), null, 2);
    expect(a).toBe(b);
  });

  it("lessons use the existing kinds with adaptive slots of 2, 3 and 4 cards, at most 12 exercises", () => {
    const unit = buildSimpleUnit(bank());
    for (const stop of unit.stops) {
      if (stop.kind !== "lesson" && stop.kind !== "challenge") continue;
      expect(stop.exercises.length).toBeGreaterThan(3);
      expect(stop.exercises.length).toBeLessThanOrEqual(12);
      const adaptive = stop.exercises.filter((e) => e.kind === "adaptive");
      expect(adaptive.length).toBeGreaterThan(0);
      for (const a of adaptive) {
        if (a.kind !== "adaptive") continue;
        const sizes = a.levels.map((l) => (l.kind === "listenTap" ? l.optionIds.length : 0));
        expect(sizes).toEqual([2, 3, 4]);
      }
      const kinds = new Set(stop.exercises.flatMap(flat).map((e) => e.kind));
      expect(kinds.has("listenTap")).toBe(true);
    }
    const l1 = unit.stops[1];
    if (l1.kind !== "lesson") throw new Error("lesson");
    expect(l1.wordIds).toEqual(["apple", "ball", "cat"]);
    const kinds = l1.exercises.map((e) => e.kind);
    expect(kinds.slice(0, 2)).toEqual(["intro", "adaptive"]);
    expect(kinds).toContain("matchPairs");
    expect(kinds).toContain("trueFalse");
  });

  it("a lesson of any size (3 to 5 items) keeps its match, both true/false and its repeat inside the 12-exercise cap", () => {
    for (const n of [3, 4, 5]) {
      const b = structuredClone(bankJson);
      b.unit.lessons[0].itemIds = ["apple", "ball", "cat", "dog", "egg"].slice(0, n);
      const lesson = buildSimpleUnit(parseSimpleBank(b)).stops[1];
      if (lesson.kind !== "lesson") throw new Error("lesson");
      const kinds = lesson.exercises.map((e) => e.kind);
      expect(lesson.exercises.length, `${n} items`).toBeLessThanOrEqual(12);
      expect(kinds.filter((k) => k === "intro"), `${n} items: every item is introduced`).toHaveLength(n);
      expect(kinds, `${n} items`).toContain("matchPairs");
      expect(kinds, `${n} items`).toContain("tapRepeat");
      expect(kinds.filter((k) => k === "trueFalse"), `${n} items`).toHaveLength(2);
      expect(kinds.filter((k) => k === "adaptive").length, `${n} items`).toBeGreaterThanOrEqual(3);
    }
  });

  it("an item with a prompt is also asked by its prompt, answered by its answer card", () => {
    const unit = buildSimpleUnit(bank());
    const l3 = unit.stops[3];
    if (l3.kind !== "lesson") throw new Error("lesson");
    const asked = l3.exercises.flatMap(flat).filter((e) => e.kind === "listenTap" && e.answerId === "word-hat");
    expect(asked.length).toBe(3);
    expect(asked[0].kind === "listenTap" && asked[0].prompt).toEqual(bankJson.items[8].prompt);
    expect(unit.words.find((w) => w.id === "word-hat")).toMatchObject({ en: "hat" });
  });

  it("the challenge carries the area's sticker; words cover every card, in bank order", () => {
    const unit = buildSimpleUnit(bank());
    const ch = unit.stops[5];
    if (ch.kind !== "challenge") throw new Error("challenge");
    expect(ch.sticker).toEqual({ id: "sticker-numeros-kite", art: "kite", name: [{ lang: "en-US", text: "A kite!" }] });
    const ids = unit.words.map((w) => w.id);
    expect(ids.slice(0, 3)).toEqual(["apple", "ball", "cat"]);
    expect(ids).toContain("kite");
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("song questions are fixed two-card questions on the lyric items; the story keeps the bank's pages", () => {
    const unit = buildSimpleUnit(bank());
    const song = unit.stops[0];
    if (song.kind !== "song") throw new Error("song");
    expect(song.exercises.map((e) => e.kind === "listenTap" && e.answerId)).toEqual(["apple", "ball", "cat"]);
    expect(song.exercises.every((e) => e.kind === "listenTap" && e.optionIds.length === 2)).toBe(true);
    expect(song.lyrics[0]).toEqual({ bar: 3, say: [{ lang: "en-US", text: "Apple, apple!" }], wordId: "apple" });
    const story = unit.stops[4];
    if (story.kind !== "story") throw new Error("story");
    expect(story.pages).toHaveLength(3);
    expect(story.pages[1].hotspots).toEqual([{ wordId: "fish", x: 0.6, y: 0.5 }]);
    expect(story.question).toMatchObject({ kind: "listenTap", optionIds: ["dog", "fish"], answerId: "fish" });
    expect(story.warmup.kind).toBe("matchPairs");
  });
});

describe("buildSimpleUnit: what a lesson teaches, shows and asks", () => {
  const optionsOf = (stop: ReturnType<typeof buildSimpleUnit>["stops"][number]) =>
    stop.kind === "lesson" ? stop.exercises.flatMap(flat).flatMap((e) => (e.kind === "listenTap" ? [e.optionIds] : [])) : [];

  it("a lesson's distractors are items of this lesson and earlier lessons only (the challenge may use all)", () => {
    const unit = buildSimpleUnit(bank());
    const upTo2 = new Set(["apple", "ball", "cat", "dog", "egg", "fish", "sun"]);
    for (const set of optionsOf(unit.stops[2])) for (const id of set) expect(upTo2.has(id), `lesson 2 shows ${id}`).toBe(true);
    // lesson 1 has only three items: the fourth card of a level-3 question is the nearest item of a later lesson
    const sets = optionsOf(unit.stops[1]);
    expect(sets.length).toBeGreaterThan(0);
    for (const set of sets) {
      const outside = set.filter((id) => !["apple", "ball", "cat"].includes(id));
      expect(outside.length, `lesson 1 ${set}`).toBeLessThanOrEqual(1);
      for (const id of outside) expect(id).toBe("dog");
    }
    const ch = unit.stops[5];
    if (ch.kind !== "challenge") throw new Error("challenge");
    const seen = new Set(ch.exercises.flatMap(flat).flatMap((e) => (e.kind === "listenTap" ? e.optionIds : [])));
    expect(seen.has("moon") || seen.has("hat")).toBe(true);
  });

  it("shows an item the way it is written when it is voiced differently (audio keeps its text)", () => {
    const b = structuredClone(bankJson);
    const apple = b.items[0];
    apple.en = "apple";
    apple.say = [{ lang: "en-US", text: "Apple!" }];
    apple.ask = [{ lang: "pt-BR", text: "Toque na" }, { lang: "en-US", text: "Apple!" }];
    const unit = parseUnit(buildSimpleUnit(parseSimpleBank(b)));
    const lesson = unit.stops[1];
    if (lesson.kind !== "lesson") throw new Error("lesson");
    const intro = lesson.exercises[0];
    if (intro.kind !== "intro") throw new Error("intro");
    expect(intro.say).toEqual([{ lang: "en-US", text: "Apple!", display: "apple!" }]);
    const tap = lesson.exercises[1];
    if (tap.kind !== "adaptive" || tap.levels[0].kind !== "listenTap") throw new Error("tap");
    expect(tap.levels[0].prompt[1]).toEqual({ lang: "en-US", text: "Apple!", display: "apple!" });
    const tf = lesson.exercises.flatMap(flat).find((e) => e.kind === "trueFalse" && e.isTrue);
    expect(tf && tf.kind === "trueFalse" && tf.say[1]).toEqual({ lang: "en-US", text: "Apple?", display: "apple?" });
    expect(unit.words[0].say).toEqual([{ lang: "en-US", text: "Apple!", display: "apple!" }]);
    // an item voiced exactly as written has no display
    expect(JSON.stringify(buildSimpleUnit(bank()))).not.toContain("display");
  });

  it("an item may be introduced by its own lines (a question and its answer)", () => {
    const b = structuredClone(bankJson) as typeof bankJson & { items: { intro?: unknown }[] };
    b.items[0].intro = [{ lang: "en-US", text: "What is it?" }, { lang: "en-US", text: "An apple." }];
    const lesson = buildSimpleUnit(parseSimpleBank(b)).stops[1];
    if (lesson.kind !== "lesson") throw new Error("lesson");
    expect(lesson.exercises[0]).toMatchObject({ kind: "intro", wordId: "apple", say: [{ text: "What is it?" }, { text: "An apple." }] });
    expect(lesson.exercises[2]).toMatchObject({ kind: "intro", wordId: "ball", say: [{ text: "ball!" }] });
  });

  it("alternatePrompts: every second item of a 4-item lesson is asked by its situation instead of the plain tap", () => {
    const b = structuredClone(bankJson) as typeof bankJson & { unit: { alternatePrompts?: boolean } };
    b.unit.lessons[1].itemIds = ["dog", "sun", "egg", "hat"];
    const plain = buildSimpleUnit(parseSimpleBank(structuredClone(b))).stops[2];
    b.unit.alternatePrompts = true;
    const lesson = buildSimpleUnit(parseSimpleBank(b)).stops[2];
    if (lesson.kind !== "lesson" || plain.kind !== "lesson") throw new Error("lesson");
    expect(lesson.exercises.length).toBe(plain.exercises.length);
    const asks = lesson.exercises.filter((e) => e.kind === "adaptive").map((e) => (e.kind === "adaptive" && e.levels[0].kind === "listenTap" ? e.levels[0].answerId : ""));
    expect(asks).toEqual(["dog", "sun", "egg", "word-hat"]);
    const last = lesson.exercises.filter((e) => e.kind === "adaptive")[3];
    expect(last.kind === "adaptive" && last.levels[0].kind === "listenTap" && last.levels[0].prompt).toEqual(bankJson.items[8].prompt);
  });
});

describe("buildSimpleUnit: a bank whose items are out of order", () => {
  it("dedupes answer cards within the lesson's pool (two items sharing an answer card give one option)", () => {
    const b = structuredClone(bankJson) as typeof bankJson;
    // lesson 1 = [hat, apple, ball]: the pool is not in bank order; sun and hat both answer with "word-hat"
    b.items.find((i) => i.id === "sun")!.prompt = bankJson.items[8].prompt;
    (b.items.find((i) => i.id === "sun") as { answerArt?: string }).answerArt = "word-hat";
    b.unit.lessons[0].itemIds = ["hat", "apple", "ball"];
    b.unit.lessons[2].itemIds = ["moon", "cat", "egg"];
    const unit = buildSimpleUnit(parseSimpleBank(b));
    for (const stop of unit.stops) {
      if (stop.kind !== "lesson" && stop.kind !== "challenge") continue;
      for (const e of stop.exercises.flatMap(flat)) if (e.kind === "listenTap") expect(new Set(e.optionIds).size, `${stop.id} ${e.optionIds}`).toBe(e.optionIds.length);
    }
    expect(() => parseUnit(unit)).not.toThrow();
  });
});
