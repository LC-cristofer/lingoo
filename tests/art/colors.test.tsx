import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ART_WORDS, Animal } from "@/art/Animal";
import { COLOR_HEX, COLOR_NAMES } from "@/art/glyphs/ColorCards";
import { BALL_IDS, COLOR_IDS, artIdSchema } from "@/domain/trail/schema";

const NINO_ORANGE = "#FF9F43";

describe("colour cards", () => {
  it("registers ten colour splashes and ten coloured balls, each with a name", () => {
    expect(COLOR_IDS).toHaveLength(10);
    expect(BALL_IDS).toHaveLength(10);
    expect(COLOR_NAMES).toEqual(["red", "blue", "yellow", "green", "orange", "purple", "pink", "brown", "black", "white"]);
    for (const id of [...COLOR_IDS, ...BALL_IDS, "rainbow"] as const) {
      expect(artIdSchema.options).toContain(id);
      expect(ART_WORDS[id]).toBeTruthy();
    }
  });

  it("the existing ball picture is untouched: still a striped ball named ball", () => {
    expect(ART_WORDS.ball).toBe("ball");
    const { container } = render(<Animal id="ball" />);
    expect(container.innerHTML).toContain("#3A86C8");
  });

  it.each(COLOR_NAMES)("color-%s is a splash of exactly that colour on a card, with no text", (name) => {
    const { container } = render(<Animal id={`color-${name}` as (typeof COLOR_IDS)[number]} />);
    expect(screen.getByRole("img", { name })).toHaveAttribute("lang", "en");
    expect(container.querySelectorAll("text, tspan, title, desc")).toHaveLength(0);
    expect(container.innerHTML.toUpperCase()).toContain(COLOR_HEX[name].base.toUpperCase());
    expect(container.innerHTML).toContain('fill="#FFF8EC"');
    expect(container.innerHTML.toUpperCase()).not.toContain(NINO_ORANGE);
  });

  it.each(COLOR_NAMES)("ball-%s is the one ball shape in that colour, named '<colour> ball'", (name) => {
    const { container } = render(<Animal id={`ball-${name}` as (typeof BALL_IDS)[number]} />);
    expect(screen.getByRole("img", { name: `${name} ball` })).toHaveAttribute("data-art", `ball-${name}`);
    expect(container.innerHTML.toUpperCase()).toContain(COLOR_HEX[name].base.toUpperCase());
    expect(container.innerHTML.toUpperCase()).not.toContain(NINO_ORANGE);
  });

  it("every ball is the same drawing apart from its colour", () => {
    const shape = (name: string) => {
      const { container, unmount } = render(<Animal id={`ball-${name}` as (typeof BALL_IDS)[number]} />);
      const html = container.innerHTML.replace(/#[0-9a-fA-F]{6}/g, "#").replace(/ball-\w+|\w+ ball/g, "");
      unmount();
      return html;
    };
    const first = shape("red");
    for (const n of COLOR_NAMES) expect(shape(n), n).toBe(first);
  });

  it("the orange of the orange colour is not Nino's orange, and the colours are all different", () => {
    expect(COLOR_HEX.orange.base.toUpperCase()).not.toBe(NINO_ORANGE);
    expect(new Set(COLOR_NAMES.map((n) => COLOR_HEX[n].base.toUpperCase())).size).toBe(10);
  });

  it("count and splash cards use a tighter frame than the shared one (letters, numbers and balls keep theirs)", () => {
    const vb = (id: Parameters<typeof Animal>[0]["id"]) => {
      const { container, unmount } = render(<Animal id={id} />);
      const v = container.querySelector("svg")!.getAttribute("viewBox");
      unmount();
      return v;
    };
    expect(vb("letter-a")).toBe("-20 -12 240 240");
    expect(vb("num-3")).toBe("-20 -12 240 240");
    expect(vb("count-10")).not.toBe("-20 -12 240 240");
    expect(vb("count-1")).toBe(vb("count-10"));
    // the splash cards share the card frame; the coloured balls are drawings, not cards, and keep the shared one
    expect(vb("color-red")).toBe(vb("count-10"));
    expect(vb("color-white")).toBe(vb("count-10"));
    expect(vb("ball-red")).toBe("-20 -12 240 240");
  });

  it("the rainbow sticker is a drawing", () => {
    render(<Animal id="rainbow" />);
    expect(screen.getByRole("img", { name: "rainbow" })).toHaveAttribute("data-art", "rainbow");
  });
});
