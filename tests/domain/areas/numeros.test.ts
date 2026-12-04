import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseSimpleBank } from "@/domain/areas/simple-bank";
import { buildSimpleUnit } from "@/domain/areas/simple-build";
import { areaOfUnit, AREA_LINES } from "@/domain/letras/area";
import { segmentId } from "@/domain/trail/audio-id";
import { allNarrations, getLines, getPath, getUnit } from "@/domain/trail/content";
import { parseUnit, type Exercise, type Narration, type StopExercise } from "@/domain/trail/schema";

const root = join(__dirname, "../../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const flat = (e: StopExercise): Exercise[] => (e.kind === "adaptive" ? e.levels : [e]);
type Tap = Extract<Exercise, { kind: "listenTap" }>;
/** The hear-and-tap exercises that satisfy `pred`, typed, so a check over them can never skip one silently. */
const tapsWhere = (es: Exercise[], pred: (e: Tap) => boolean): Tap[] => es.flatMap((e) => (e.kind === "listenTap" && pred(e) ? [e] : []));
const NUMBER_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

describe("the Torre dos Números unit (numeros-1)", () => {
  const bank = parseSimpleBank(read("content/areas/numeros/bank.json"));
  const unit = getUnit("numeros-1")!;

  it("the bank parses: ten numbers, one to ten, each with its number card and its count card", () => {
    expect(bank.area).toBe("numeros");
    expect(bank.items.map((i) => i.en)).toEqual(NUMBER_WORDS);
    bank.items.forEach((i, n) => {
      expect(i.art).toBe(`num-${n + 1}`);
      expect(i.answerArt).toBe(`count-${n + 1}`);
    });
    expect(bank.unit.title).toBe("Numbers 1–10");
  });

  it("the unit passes parseUnit and is on the path as a ready place of the numeros area", () => {
    expect(unit).not.toBeNull();
    expect(() => parseUnit(unit)).not.toThrow();
    expect(unit.stops.map((s) => s.id)).toEqual(["song", "lesson-1", "lesson-2", "lesson-3", "story", "challenge"].map((s) => `numeros-1/${s}`));
    const entry = getPath().find((u) => u.unitId === "numeros-1")!;
    expect(entry).toMatchObject({ area: "numeros", hasContent: true });
    expect(areaOfUnit("numeros-1")).toBe("numeros");
  });

  it("the committed content/units/numeros-1.json is exactly what the builder makes from the bank", () => {
    const committed = readFileSync(join(root, "content/units/numeros-1.json"), "utf8");
    expect(committed).toBe(JSON.stringify(parseUnit(buildSimpleUnit(bank)), null, 2) + "\n");
  });

  it("lessons group the numbers 1-3, 4-6 and 7-10, and every lesson plays every kind of exercise", () => {
    const groups = unit.stops.filter((s) => s.kind === "lesson").map((s) => (s.kind === "lesson" ? s.wordIds : []));
    expect(groups).toEqual([["num-1", "num-2", "num-3"], ["num-4", "num-5", "num-6"], ["num-7", "num-8", "num-9", "num-10"]]);
    for (const stop of unit.stops) {
      if (stop.kind !== "lesson") continue;
      const kinds = new Set(stop.exercises.flatMap(flat).map((e) => e.kind));
      for (const k of ["intro", "listenTap", "matchPairs", "trueFalse", "tapRepeat"]) expect(kinds.has(k as Exercise["kind"]), `${stop.id} ${k}`).toBe(true);
      expect(stop.exercises.length).toBeLessThanOrEqual(12);
    }
  });

  it("there are hear-and-tap questions on the number cards and count-and-tap questions on the apple cards", () => {
    const taps = unit.stops.flatMap((s) => (s.kind === "lesson" || s.kind === "challenge" ? s.exercises.flatMap(flat) : []));
    const onNumbers = tapsWhere(taps, (e) => e.answerId.startsWith("num-"));
    const onCounts = tapsWhere(taps, (e) => e.answerId.startsWith("count-"));
    expect(onNumbers.length).toBeGreaterThan(10);
    expect(onCounts.length).toBeGreaterThan(6);
    for (const e of onCounts) {
      expect(e.optionIds.every((id) => id.startsWith("count-"))).toBe(true);
      // "Toque em" + "three apples!": the answer is the card with exactly that many apples
      const n = Number(e.answerId.slice(6));
      expect(e.prompt.map((s) => s.text).join(" ")).toContain(n === 1 ? "one apple!" : `${NUMBER_WORDS[n - 1]} apples!`);
    }
  });

  it("closer numbers are the harder distractors: three is asked against four at level 3", () => {
    const l1 = unit.stops[1];
    if (l1.kind !== "lesson") throw new Error("lesson");
    const slot = l1.exercises.find((e) => e.kind === "adaptive" && e.levels[0].kind === "listenTap" && e.levels[0].answerId === "num-3");
    if (!slot || slot.kind !== "adaptive" || slot.levels[2].kind !== "listenTap") throw new Error("tap on three");
    expect(slot.levels[2].optionIds).toContain("num-4");
  });

  it("the challenge's sticker is the number star", () => {
    const ch = unit.stops[5];
    if (ch.kind !== "challenge") throw new Error("challenge");
    expect(ch.sticker).toMatchObject({ id: "sticker-numeros-star", art: "star" });
  });

  it("what the child learns is English (en-US) and Nino's instructions are Portuguese (pt-BR)", () => {
    const segments = allNarrations((id) => id === "numeros-1").flat();
    expect(new Set(segments.map((s) => JSON.stringify(s))).size).toBeGreaterThan(40);
    for (const s of segments) {
      if (s.lang === "en-US") expect(s.text, s.text).not.toMatch(/[áàâãéêíóôõúç]/i);
      else expect(NUMBER_WORDS.includes(s.text.toLowerCase().replace(/[!?.]/g, "")), `pt segment "${s.text}" is an English number word`).toBe(false);
    }
    for (const w of unit.words.filter((w) => w.id !== "star")) {
      expect(w.say.every((s) => s.lang === "en-US")).toBe(true);
      expect(w.ask[0].lang).toBe("pt-BR");
      expect(w.ask[1].lang).toBe("en-US");
    }
    // the Portuguese words of the true/false question are Nino's; the number in it is English
    const tf = unit.stops[1].kind === "lesson" ? unit.stops[1].exercises.find((e) => e.kind === "trueFalse") : undefined;
    expect(tf && tf.kind === "trueFalse" && tf.say.map((s) => s.lang)).toEqual(["pt-BR", "en-US", "pt-BR"]);
  });

  it("the place lines of the Torre are Nino's, in Portuguese", () => {
    const lines = getLines();
    const keys = AREA_LINES.numeros;
    expect(lines[keys.place]).toEqual([{ lang: "pt-BR", text: "Essa é a Torre dos Números!" }]);
    expect(lines[keys.arrival]).toEqual([{ lang: "pt-BR", text: "Vamos subir na torre!" }]);
    expect(lines[keys.grew]).toEqual([{ lang: "pt-BR", text: "A torre cresceu!" }]);
  });

  it("every segment the unit can play (all adaptive levels, the song, the story, the place lines) has a voice file", () => {
    const wanted: Narration[] = [...allNarrations((id) => id === "numeros-1"), ...Object.values(AREA_LINES.numeros).map((k) => getLines()[k]!)];
    const missing: string[] = [];
    for (const n of wanted) {
      for (const s of n) {
        const f = join(root, "public/audio", `${segmentId(s)}.mp3`);
        if (!existsSync(f) || statSync(f).size <= 2048) missing.push(`${s.lang} ${s.text}`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it("the chant exists", () => {
    expect(statSync(join(root, "public/audio/song-numeros-1.mp3")).size).toBeGreaterThan(2048);
  });
});
