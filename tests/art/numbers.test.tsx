import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ART_WORDS, Animal } from "@/art/Animal";
import { COUNT_IDS, NUMBER_IDS, artIdSchema } from "@/domain/trail/schema";

describe("number cards", () => {
  it("registers ten number cards and ten count cards, each with a name", () => {
    expect(NUMBER_IDS).toHaveLength(10);
    expect(COUNT_IDS).toHaveLength(10);
    for (const id of [...NUMBER_IDS, ...COUNT_IDS, "star"] as const) {
      expect(artIdSchema.options).toContain(id);
      expect(ART_WORDS[id]).toBeTruthy();
    }
  });

  it.each(NUMBER_IDS)("%s is a glyph card with its numeral, in cocoa on cream like the letter cards", (id) => {
    const n = id.slice(4);
    const { container } = render(<Animal id={id} />);
    expect(screen.getByRole("img", { name: n })).toHaveAttribute("lang", "en");
    const text = container.querySelector("text")!;
    expect(text.textContent).toBe(n);
    expect(text).toHaveAttribute("fill", "#3A2618");
    expect(container.innerHTML).toContain('fill="#FFF8EC"');
    expect(container.innerHTML.toUpperCase()).not.toContain("#FF9F43");
  });

  it.each(COUNT_IDS)("%s draws exactly N apples on a card, with no text", (id) => {
    const n = Number(id.slice(6));
    const { container } = render(<Animal id={id} />);
    expect(container.querySelectorAll("[data-apple]")).toHaveLength(n);
    expect(container.querySelectorAll("text, tspan, title, desc")).toHaveLength(0);
    expect(container.innerHTML.toUpperCase()).not.toContain("#FF9F43");
  });

  it("count cards name the amount, in English", () => {
    render(<Animal id="count-1" />);
    expect(screen.getByRole("img", { name: "one apple" })).toHaveAttribute("data-art", "count-1");
    render(<Animal id="count-7" />);
    expect(screen.getByRole("img", { name: "seven apples" })).toBeInTheDocument();
  });

  it("every apple of a count card lies inside the 200 x 210 drawing space and no two overlap", () => {
    for (const id of COUNT_IDS) {
      const { container, unmount } = render(<Animal id={id} />);
      const apples = [...container.querySelectorAll("[data-apple]")].map((e) => ({ x: Number(e.getAttribute("data-x")), y: Number(e.getAttribute("data-y")) }));
      for (const a of apples) {
        expect(a.x).toBeGreaterThan(20);
        expect(a.x).toBeLessThan(180);
        expect(a.y).toBeGreaterThan(30);
        expect(a.y).toBeLessThan(190);
      }
      for (let i = 0; i < apples.length; i++) for (let j = i + 1; j < apples.length; j++) expect(Math.hypot(apples[i].x - apples[j].x, apples[i].y - apples[j].y), id).toBeGreaterThan(32);
      unmount();
    }
  });

  it("the sticker star is a drawing with the number ten", () => {
    const { container } = render(<Animal id="star" />);
    expect(screen.getByRole("img", { name: "star" })).toHaveAttribute("data-art", "star");
    expect(container.querySelector("text")!.textContent).toBe("10");
  });
});
