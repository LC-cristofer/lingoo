import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Backdrop, InteriorContext, LandingContext } from "@/components/trail/kit/Backdrop";
import { AREA_INTERIORS } from "@/world/area-interiors";

afterEach(() => {
  delete AREA_INTERIORS.lago;
});

describe("Backdrop inside a simple place", () => {
  it("shows the place's own interior, with its ids renamed so they never clash", () => {
    AREA_INTERIORS.lago = {
      build: () => `<defs><linearGradient id="lg-water"/></defs><rect id="pond" fill="url(#lg-water)" width="1000" height="1800"/><g id="slotInterior"></g>`,
      landings: [0, 1, 2, 3, 4, 5].map((i) => ({ x: 500, y: 1600 - 200 * i })),
      door: { x: 500, y: 1700 },
      height: 1800,
    };
    const { container } = render(
      <InteriorContext.Provider value="lago">
        <LandingContext.Provider value={5}>
          <Backdrop variant="farol" />
        </LandingContext.Provider>
      </InteriorContext.Provider>,
    );
    const root = container.querySelector(".k-backdrop")!;
    expect(root.getAttribute("data-variant")).toBe("lago");
    expect(root.querySelector("#bd-lago-lg-water")).not.toBeNull();
    expect(root.querySelector("#slotInterior")).toBeNull();
    expect(root.querySelector("rect")?.getAttribute("fill")).toBe("url(#bd-lago-lg-water)");
    expect(root.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 1000 1400");
  });
  it("a place without an interior keeps the farol's picture", () => {
    const { container } = render(
      <InteriorContext.Provider value="cores">
        <Backdrop variant="farol" />
      </InteriorContext.Provider>,
    );
    expect(container.querySelector(".k-backdrop")?.getAttribute("data-variant")).toBe("farol");
  });
});
