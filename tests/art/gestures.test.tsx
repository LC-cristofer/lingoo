import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ART_WORDS, Animal } from "@/art/Animal";
import { GESTURE_LABELS } from "@/art/glyphs/GestureCards";
import { GESTURE_IDS, artIdSchema } from "@/domain/trail/schema";

const NINO_ORANGE = "#FF9F43";

describe("gesture cards", () => {
  it("registers the eight gestures and the duck, each with a name", () => {
    expect(GESTURE_IDS).toEqual(["gesture-hello", "gesture-goodbye", "gesture-morning", "gesture-night", "gesture-thanks", "gesture-please", "gesture-name", "gesture-fine"]);
    for (const id of [...GESTURE_IDS, "duck"] as const) {
      expect(artIdSchema.options).toContain(id);
      expect(ART_WORDS[id]).toBeTruthy();
    }
    expect(Object.keys(GESTURE_LABELS).sort()).toEqual([...GESTURE_IDS].sort());
  });

  it.each(GESTURE_IDS)("%s is a picture on the cream card, named in English, with no text and no outline", (id) => {
    const { container } = render(<Animal id={id} />);
    expect(screen.getByRole("img", { name: GESTURE_LABELS[id] })).toHaveAttribute("lang", "en");
    expect(container.querySelectorAll("text, tspan, title, desc")).toHaveLength(0);
    expect(container.innerHTML).toContain('fill="#FFF8EC"');
    expect(container.innerHTML.toUpperCase()).not.toContain(NINO_ORANGE);
    // no outlines: the only stroked filled shape is the card's own edge; every other stroke is an open line (waves, mouth, creases)
    const outlined = [...container.querySelectorAll("[stroke]")].filter((e) => e.getAttribute("fill") && e.getAttribute("fill") !== "none" && e.getAttribute("stroke") !== "#E9D9BD");
    expect(outlined).toHaveLength(0);
  });

  it("the gestures are all different drawings and use the tighter card frame of the other cards", () => {
    const html = GESTURE_IDS.map((id) => {
      const { container, unmount } = render(<Animal id={id} />);
      const h = container.innerHTML;
      expect(container.querySelector("svg")!.getAttribute("viewBox")).toBe("4 12 192 192");
      unmount();
      return h;
    });
    expect(new Set(html).size).toBe(8);
  });

  it("the name card shows a name tag with no real name written on it", () => {
    const { container } = render(<Animal id="gesture-name" />);
    expect(container.querySelectorAll("text")).toHaveLength(0);
  });

  it("the duck sticker is a drawing with a beak that is not Nino's orange", () => {
    const { container } = render(<Animal id="duck" />);
    expect(screen.getByRole("img", { name: "duck" })).toHaveAttribute("data-art", "duck");
    expect(container.innerHTML.toUpperCase()).not.toContain(NINO_ORANGE);
  });
});
