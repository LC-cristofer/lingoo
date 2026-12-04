import { z } from "zod";
import { SIMPLE_AREAS, simpleUnitId, type SimpleArea } from "@/domain/letras/area";
import { artIdSchema, langSchema, sceneIdSchema } from "@/domain/trail/schema";

// The activity bank of a simple place (the Torre dos Números, the Jardim das Cores, the Lago das Descobertas):
// its items (the English words or phrases the child learns, each with its card) and the hand-written parts of its one
// unit (song, story, lesson grouping, openings). The shared builder (simple-build.ts) turns it into an ordinary unit;
// tools/content/build-areas.ts writes it to content/units/<area>-1.json.

const text = z.string().refine((t) => t.trim().length > 0, "text must not be empty");
const narration = z.array(z.object({ lang: langSchema, text })).min(1);
const itemId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "item ids are lowercase words joined by '-'");

const itemSchema = z.object({
  id: itemId,
  /** The English word or phrase, as written ("three", "blue", "Hello!"). */
  en: text,
  /** The Portuguese meaning, for the adults (never narrated). */
  pt: text,
  /** The item's own card. */
  art: artIdSchema,
  /** What tapping its card says ("three!"). */
  say: narration,
  /** How Nino asks for its card ("Toque no" + "three"): the lessons' taps and the memory training. */
  ask: narration,
  /** A second way to ask for it ("How many apples?", "Nino diz" + "Hello!"): a tap on its answer card. */
  prompt: narration.optional(),
  /** The card that answers `prompt` (its own card when omitted). */
  answerArt: artIdSchema.optional(),
  /** What Nino says when the card is presented, when more than its `say` ("What's your name?" + "My name is Nino."). */
  intro: narration.optional(),
});

const lessonSchema = z.object({
  opening: narration,
  /** The items the lesson presents (3 to 5), in order. */
  itemIds: z.array(itemId).min(3).max(5),
  /** Defaults to "Great job! Hoje você aprendeu: …". */
  closing: narration.optional(),
});

const songSchema = z.object({
  opening: narration,
  bpm: z.number().positive(),
  introBars: z.number().int().min(0),
  /** A lyric with an item shows its card on that bar; the song's questions ask for the first three such items. */
  lyrics: z.array(z.object({ bar: z.number().int().min(1), say: narration, itemId: itemId.optional() })).min(3),
  closing: narration,
});

const storySchema = z.object({
  title: text,
  opening: narration.optional(),
  pages: z
    .array(
      z.object({
        scene: sceneIdSchema,
        say: narration,
        hotspots: z.array(z.object({ itemId, x: z.number().min(0).max(1), y: z.number().min(0).max(1) })),
      }),
    )
    .min(1),
  question: z.object({ prompt: narration, optionIds: z.array(itemId).min(2).max(4), answerId: itemId }),
  closing: narration.optional(),
});

const challengeSchema = z.object({
  opening: narration.optional(),
  /** The items the challenge mixes (4 or more); the first six become memory cards. */
  itemIds: z.array(itemId).min(4),
  closing: narration.optional(),
  sticker: z.object({ art: artIdSchema, name: narration }),
});

export const simpleBankSchema = z
  .object({
    area: z.enum(SIMPLE_AREAS as [SimpleArea, ...SimpleArea[]]),
    unit: z.object({
      id: z.string().min(1),
      title: text,
      banner: narration,
      /** In a lesson of four items every second item is asked by its prompt (a situation) instead of the plain tap, so the prompts fit the 12-exercise cap. */
      alternatePrompts: z.boolean().optional(),
      lessons: z.array(lessonSchema).length(3),
      song: songSchema,
      story: storySchema,
      challenge: challengeSchema,
    }),
    items: z.array(itemSchema).min(4),
  })
  .superRefine((bank, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    const ids = bank.items.map((i) => i.id);
    if (new Set(ids).size !== ids.length) issue("duplicate item id");
    const arts = bank.items.map((i) => i.art);
    if (new Set(arts).size !== arts.length) issue("two items share a card (art)");
    const want = simpleUnitId(bank.area);
    if (bank.unit.id !== want) issue(`the unit of "${bank.area}" must be "${want}"`);
    const known = (where: string) => (id: string) => {
      if (!ids.includes(id)) issue(`${where}: unknown item "${id}"`);
    };
    const u = bank.unit;
    u.lessons.forEach((l, i) => l.itemIds.forEach(known(`lesson ${i + 1}`)));
    u.song.lyrics.forEach((l) => l.itemId && known("song")(l.itemId));
    u.story.pages.forEach((p) => p.hotspots.forEach((h) => known("story")(h.itemId)));
    u.story.question.optionIds.forEach(known("story question"));
    if (!u.story.question.optionIds.includes(u.story.question.answerId)) issue("story question: the answer is not an option");
    u.challenge.itemIds.forEach(known("challenge"));
    // Every tap needs three wrong cards next to the right one (level 3).
    const answers = bank.items.map((i) => i.answerArt ?? i.art);
    if (new Set(answers).size < 4) issue("fewer than four distinct answer cards: no room for distractors");
  });

export type SimpleBank = z.infer<typeof simpleBankSchema>;
export type SimpleItem = SimpleBank["items"][number];

export function parseSimpleBank(data: unknown): SimpleBank {
  return simpleBankSchema.parse(data);
}
