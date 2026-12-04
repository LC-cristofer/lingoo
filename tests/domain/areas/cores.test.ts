import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COLOR_HEX } from "@/art/glyphs/ColorCards";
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
const COLORS = ["red", "blue", "yellow", "green", "orange", "purple", "pink", "brown", "black", "white"];

describe("the Jardim das Cores unit (cores-1)", () => {
  const bank = parseSimpleBank(read("content/areas/cores/bank.json"));
  const unit = getUnit("cores-1")!;

  it("the bank parses: ten colours, each with its splash card and its coloured ball", () => {
    expect(bank.area).toBe("cores");
    expect(bank.items.map((i) => i.en.toLowerCase())).toEqual(COLORS);
    bank.items.forEach((i, n) => {
      expect(i.art).toBe(`color-${COLORS[n]}`);
      expect(i.answerArt).toBe(`ball-${COLORS[n]}`);
    });
    expect(bank.unit.title).toBe("Colors");
  });

  it("the unit passes parseUnit and is on the path as a ready place of the cores area", () => {
    expect(unit).not.toBeNull();
    expect(() => parseUnit(unit)).not.toThrow();
    expect(unit.stops.map((s) => s.id)).toEqual(["song", "lesson-1", "lesson-2", "lesson-3", "story", "challenge"].map((s) => `cores-1/${s}`));
    expect(getPath().find((u) => u.unitId === "cores-1")).toMatchObject({ area: "cores", hasContent: true });
    expect(areaOfUnit("cores-1")).toBe("cores");
  });

  it("the committed content/units/cores-1.json is exactly what the builder makes from the bank", () => {
    const committed = readFileSync(join(root, "content/units/cores-1.json"), "utf8");
    expect(committed).toBe(JSON.stringify(parseUnit(buildSimpleUnit(bank)), null, 2) + "\n");
  });

  it("lessons group red-blue-yellow, green-orange-purple-pink and brown-black-white, and play every kind of exercise", () => {
    const groups = unit.stops.filter((s) => s.kind === "lesson").map((s) => (s.kind === "lesson" ? s.wordIds : []));
    expect(groups).toEqual([
      ["color-red", "color-blue", "color-yellow"],
      ["color-green", "color-orange", "color-purple", "color-pink"],
      ["color-brown", "color-black", "color-white"],
    ]);
    for (const stop of unit.stops) {
      if (stop.kind !== "lesson") continue;
      const kinds = new Set(stop.exercises.flatMap(flat).map((e) => e.kind));
      for (const k of ["intro", "listenTap", "matchPairs", "trueFalse", "tapRepeat"]) expect(kinds.has(k as Exercise["kind"]), `${stop.id} ${k}`).toBe(true);
      expect(stop.exercises.length).toBeLessThanOrEqual(12);
    }
  });

  it("there are hear-and-tap questions on the splash cards and find-the-ball questions on the coloured balls", () => {
    const taps = unit.stops.flatMap((s) => (s.kind === "lesson" || s.kind === "challenge" ? s.exercises.flatMap(flat) : []));
    const onSplash = tapsWhere(taps, (e) => e.answerId.startsWith("color-"));
    const onBalls = tapsWhere(taps, (e) => e.answerId.startsWith("ball-"));
    expect(onSplash.length).toBeGreaterThan(8);
    expect(onBalls.length).toBeGreaterThan(4);
    for (const e of onBalls) {
      expect(e.optionIds.every((id) => id.startsWith("ball-"))).toBe(true);
      // "Encontre a" + "blue ball!": the answer is the ball of exactly that colour
      const colour = e.answerId.slice(5);
      expect(e.prompt.map((s) => s.text).join(" ").toLowerCase()).toContain(`${colour} ball!`);
      expect(e.prompt[0]).toEqual({ lang: "pt-BR", text: "Encontre a" });
    }
    for (const e of onSplash) expect(e.optionIds.every((id) => id.startsWith("color-"))).toBe(true);
  });

  it("the colours are the true colours, and the orange is not Nino's orange", () => {
    expect(COLOR_HEX.orange.base.toUpperCase()).not.toBe("#FF9F43");
    for (const name of COLORS) expect(unit.words.some((w) => w.id === `color-${name}`), name).toBe(true);
  });

  it("the challenge's sticker is a rainbow", () => {
    const ch = unit.stops[5];
    if (ch.kind !== "challenge") throw new Error("challenge");
    expect(ch.sticker).toMatchObject({ id: "sticker-cores-rainbow", art: "rainbow" });
  });

  it("what the child learns is English (en-US) and Nino's instructions are Portuguese (pt-BR)", () => {
    const segments = allNarrations((id) => id === "cores-1").flat();
    expect(segments.length).toBeGreaterThan(40);
    for (const s of segments) {
      if (s.lang === "en-US") expect(s.text, s.text).not.toMatch(/[áàâãéêíóôõúç]/i);
      else expect(COLORS.includes(s.text.toLowerCase().replace(/[!?.]/g, "")), `pt segment "${s.text}" is an English colour word`).toBe(false);
    }
    for (const w of unit.words.filter((w) => w.id !== "rainbow")) {
      expect(w.say.every((s) => s.lang === "en-US")).toBe(true);
      expect(w.ask[0].lang).toBe("pt-BR");
      expect(w.ask[1].lang).toBe("en-US");
    }
    const tf = unit.stops[1].kind === "lesson" ? unit.stops[1].exercises.find((e) => e.kind === "trueFalse") : undefined;
    expect(tf && tf.kind === "trueFalse" && tf.say.map((s) => s.lang)).toEqual(["pt-BR", "en-US", "pt-BR"]);
  });

  it("the place lines of the Jardim are Nino's, in Portuguese", () => {
    const lines = getLines();
    const keys = AREA_LINES.cores;
    expect(lines[keys.place]).toEqual([{ lang: "pt-BR", text: "Esse é o Jardim das Cores!" }]);
    expect(lines[keys.arrival]).toEqual([{ lang: "pt-BR", text: "Vamos passear pelo jardim!" }]);
    expect(lines[keys.grew]).toEqual([{ lang: "pt-BR", text: "O jardim floresceu!" }]);
  });

  it("every segment the unit can play (all adaptive levels, the song, the story, the place lines) has a voice file", () => {
    const wanted: Narration[] = [...allNarrations((id) => id === "cores-1"), ...Object.values(AREA_LINES.cores).map((k) => getLines()[k]!)];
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
    expect(statSync(join(root, "public/audio/song-cores-1.mp3")).size).toBeGreaterThan(2048);
  });
});
