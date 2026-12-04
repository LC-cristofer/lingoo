import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseSimpleBank } from "@/domain/areas/simple-bank";
import { buildSimpleUnit } from "@/domain/areas/simple-build";
import { areaOfUnit, AREA_LINES } from "@/domain/letras/area";
import { segmentId } from "@/domain/trail/audio-id";
import { allNarrations, getLines, getPath, getUnit } from "@/domain/trail/content";
import { GESTURE_IDS, parseUnit, type Exercise, type Narration, type StopExercise } from "@/domain/trail/schema";

const root = join(__dirname, "../../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const flat = (e: StopExercise): Exercise[] => (e.kind === "adaptive" ? e.levels : [e]);
type Tap = Extract<Exercise, { kind: "listenTap" }>;
/** The hear-and-tap exercises that satisfy `pred`, typed, so a check over them can never skip one silently. */
const tapsWhere = (es: Exercise[], pred: (e: Tap) => boolean): Tap[] => es.flatMap((e) => (e.kind === "listenTap" && pred(e) ? [e] : []));
const text = (n: Narration) => n.map((s) => s.text).join(" ");

describe("the Lago das Descobertas unit (lago-1)", () => {
  const bank = parseSimpleBank(read("content/areas/lago/bank.json"));
  const unit = getUnit("lago-1")!;
  const lessons = unit.stops.flatMap((s) => (s.kind === "lesson" ? [s] : []));
  const taps = unit.stops.flatMap((s) => (s.kind === "lesson" || s.kind === "challenge" ? s.exercises.flatMap(flat) : []));

  it("the bank parses: eight phrases, each with its gesture card", () => {
    expect(bank.area).toBe("lago");
    expect(bank.unit.title).toBe("Hello!");
    expect(bank.items.map((i) => i.art)).toEqual([...GESTURE_IDS]);
    expect(bank.items.map((i) => i.say[0].text)).toEqual(["Hello!", "Goodbye!", "Good morning!", "Good night!", "Thank you!", "Please!", "My name is Nino.", "I'm fine!"]);
  });

  it("the unit passes parseUnit and is on the path as a ready place of the lago area", () => {
    expect(unit).not.toBeNull();
    expect(() => parseUnit(unit)).not.toThrow();
    expect(unit.stops.map((s) => s.id)).toEqual(["song", "lesson-1", "lesson-2", "lesson-3", "story", "challenge"].map((s) => `lago-1/${s}`));
    expect(getPath().find((u) => u.unitId === "lago-1")).toMatchObject({ area: "lago", hasContent: true });
    expect(areaOfUnit("lago-1")).toBe("lago");
  });

  it("the committed content/units/lago-1.json is exactly what the builder makes from the bank", () => {
    const committed = readFileSync(join(root, "content/units/lago-1.json"), "utf8");
    expect(committed).toBe(JSON.stringify(parseUnit(buildSimpleUnit(bank)), null, 2) + "\n");
  });

  it("lessons are short (3 or 4 phrases) and play every kind of exercise: L1 greetings, L2 manners and the name, L3 how are you plus review", () => {
    expect(lessons.map((l) => l.wordIds)).toEqual([
      ["gesture-hello", "gesture-goodbye", "gesture-morning", "gesture-night"],
      ["gesture-thanks", "gesture-name", "gesture-please"], // the name before please, so the lesson asks "What's your name?" as well as "Thank you"
      ["gesture-fine", "gesture-name", "gesture-hello"],
    ]);
    for (const stop of lessons) {
      const kinds = new Set(stop.exercises.flatMap(flat).map((e) => e.kind));
      for (const k of ["intro", "listenTap", "matchPairs", "trueFalse", "tapRepeat"]) expect(kinds.has(k as Exercise["kind"]), `${stop.id} ${k}`).toBe(true);
      expect(stop.exercises.length).toBeLessThanOrEqual(12);
    }
  });

  it("the main question: Nino sets a situation in Portuguese plus an English line, and the child taps the gesture that answers", () => {
    const asks = tapsWhere(taps, (e) => e.prompt.some((s) => s.lang === "pt-BR" && /diz$/.test(s.text)));
    expect(asks.length).toBeGreaterThan(3);
    expect(asks.find((e) => text(e.prompt) === "Quando a gente chega, diz Hello!")?.answerId).toBe("gesture-hello");
    expect(asks.find((e) => text(e.prompt) === "Quando a gente vai embora, diz Goodbye!")?.answerId).toBe("gesture-goodbye");
    for (const e of asks) {
      expect(e.prompt[0].lang).toBe("pt-BR");
      expect(e.prompt[1].lang).toBe("en-US");
      expect(e.optionIds.every((id) => id.startsWith("gesture-"))).toBe(true);
    }
  });

  it("a question and its answer: Nino asks \"How are you?\" and the child taps the answer's gesture; the same for the name", () => {
    const answered = (q: string) => tapsWhere(taps, (e) => e.prompt.some((s) => s.text === q));
    const how = answered("How are you?");
    const name = answered("What's your name?");
    expect(how.length).toBeGreaterThan(1);
    expect(name.length).toBeGreaterThan(1);
    // lesson 2 (thank you, name, please) asks the name question too, not only the manners
    expect(tapsWhere(lessons[1].exercises.flatMap(flat), (e) => e.prompt.some((s) => s.text === "What's your name?"))).not.toHaveLength(0);
    for (const e of how) expect(e.answerId).toBe("gesture-fine");
    for (const e of name) expect(e.answerId).toBe("gesture-name");
    for (const e of [...how, ...name]) expect(e.prompt.at(-1)).toEqual({ lang: "pt-BR", text: "Toque na resposta!" });
  });

  it("the two pairs are introduced as question and answer (\"Alguém pergunta: … E a gente responde: …\")", () => {
    const introOf = (id: string) => lessons.flatMap((l) => l.exercises).find((e) => e.kind === "intro" && e.wordId === id);
    for (const [id, q, a] of [["gesture-fine", "How are you?", "I'm fine!"], ["gesture-name", "What's your name?", "My name is Nino."]]) {
      const intro = introOf(id);
      if (!intro || intro.kind !== "intro") throw new Error(id);
      expect(intro.say.map((s) => s.text)).toEqual(["Alguém pergunta:", q, "E a gente responde:", a]);
      expect(intro.say.map((s) => s.lang)).toEqual(["pt-BR", "en-US", "pt-BR", "en-US"]);
    }
  });

  it("there are also plain hear-and-tap questions on the gesture cards", () => {
    const plain = tapsWhere(taps, (e) => e.prompt[0].text === "Toque em" && e.answerId.startsWith("gesture-"));
    expect(plain.length).toBeGreaterThan(5);
  });

  it("a lesson's distractors are phrases of this lesson and earlier ones only", () => {
    const upTo = (n: number) => new Set(lessons.slice(0, n).flatMap((l) => l.wordIds));
    lessons.forEach((l, n) => {
      const allowed = upTo(n + 1);
      // lesson 1 has four phrases: it needs no help from later ones
      for (const e of tapsWhere(l.exercises.flatMap(flat), () => true)) {
        for (const id of e.optionIds) expect(allowed.has(id), `${l.id}: ${id}`).toBe(true);
      }
    });
  });

  it("the challenge's sticker is a duck", () => {
    const ch = unit.stops[5];
    if (ch.kind !== "challenge") throw new Error("challenge");
    expect(ch.sticker).toMatchObject({ id: "sticker-lago-duck", art: "duck" });
  });

  it("only Nino speaks: every line is a plain Portuguese instruction or an English phrase, no character names a speaker", () => {
    const segments = allNarrations((id) => id === "lago-1").flat();
    expect(segments.length).toBeGreaterThan(40);
    for (const s of segments) {
      if (s.lang === "en-US") expect(s.text, s.text).not.toMatch(/[áàâãéêíóôõúç]/i);
      expect(s.display).toBeUndefined();
    }
    for (const w of unit.words.filter((w) => w.id !== "duck")) {
      expect(w.say.every((s) => s.lang === "en-US")).toBe(true);
      expect(w.ask[0].lang).toBe("pt-BR");
      expect(w.ask.at(-1)!.lang).toBe("en-US");
    }
  });

  it("the place lines of the Lago are Nino's, in Portuguese", () => {
    const lines = getLines();
    const keys = AREA_LINES.lago;
    expect(lines[keys.place]).toEqual([{ lang: "pt-BR", text: "Esse é o Lago das Descobertas!" }]);
    expect(lines[keys.arrival]).toEqual([{ lang: "pt-BR", text: "Vamos conversar no lago!" }]);
    expect(lines[keys.grew]).toEqual([{ lang: "pt-BR", text: "O lago ganhou vida!" }]);
  });

  it("every segment the unit can play (all adaptive levels, the song, the story, the place lines) has a voice file", () => {
    const wanted: Narration[] = [...allNarrations((id) => id === "lago-1"), ...Object.values(AREA_LINES.lago).map((k) => getLines()[k]!)];
    const missing: string[] = [];
    for (const n of wanted) {
      for (const s of n) {
        const f = join(root, "public/audio", `${segmentId(s)}.mp3`);
        if (!existsSync(f) || statSync(f).size <= 2048) missing.push(`${s.lang} ${s.text}`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it("the chant exists, and no two of its lines share a bar (they would play over each other)", () => {
    expect(statSync(join(root, "public/audio/song-lago-1.mp3")).size).toBeGreaterThan(2048);
    const song = unit.stops[0];
    if (song.kind !== "song") throw new Error("song");
    const bars = song.lyrics.map((l) => l.bar);
    expect(new Set(bars).size).toBe(bars.length);
    for (const l of song.lyrics) expect(l.say, `bar ${l.bar}`).toHaveLength(1);
  });
});
