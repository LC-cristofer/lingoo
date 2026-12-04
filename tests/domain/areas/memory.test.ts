import { describe, expect, it } from "vitest";
import { buildSimpleUnit } from "@/domain/areas/simple-build";
import { parseSimpleBank } from "@/domain/areas/simple-bank";
import { addCards, cardId, lessonRound, unitOfCard } from "@/domain/trail/memory";
import testBank from "./test-bank.json";

const unit = buildSimpleUnit(parseSimpleBank(testBank));

describe("a simple place's lesson memory round", () => {
  it("holds only that place's cards, even with older cards of the tree and the farol due", () => {
    const today = "2026-12-04";
    const lesson = unit.stops[1];
    if (lesson.kind !== "lesson") throw new Error("lesson");
    let m = addCards({}, ["forest-animals:bear", "forest-animals:fox", "letras-1:letter-a", "letras-1:apple"], "2026-12-01");
    m = addCards(m, [cardId("numeros-1", "egg")], "2026-12-02");
    const newIds = lesson.wordIds.map((w) => cardId(unit.id, w));
    const round = lessonRound(addCards(m, newIds, today), newIds, today, unit.id);
    expect(round.length).toBeGreaterThan(newIds.length - 1);
    expect(round.every((id) => unitOfCard(id) === "numeros-1")).toBe(true);
    expect(round).toContain("numeros-1:egg");
  });
});
