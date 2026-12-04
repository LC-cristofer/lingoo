import { describe, expect, it } from "vitest";
import { AREA_INTERIORS } from "@/world/area-interiors";
import { PAL } from "@/world/palette";
import { TORRE_DOOR, TORRE_HEIGHT, TORRE_LANDINGS, TORRE_INTERIOR, buildTorreInterior } from "@/world/torre-interior";

describe("buildTorreInterior", () => {
  const svg = buildTorreInterior();
  it("is deterministic", () => expect(buildTorreInterior()).toBe(svg));

  it("has six platforms (stops) in order, each with its parts", () => {
    expect(svg.match(/class="stop" data-i="\d"/g)).toHaveLength(6);
    for (const c of ["stop-halo", "stop-face", "stop-icon", "stop-done"]) expect(svg.match(new RegExp(`class="${c}"`, "g")), c).toHaveLength(6);
    expect([...svg.matchAll(/class="stop" data-i="(\d)"/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("has the slot where Nino is drawn and the beacon that lights up with the tower", () => {
    for (const id of ["slotInterior", "bigLamp", "bigLampGlow"]) expect(svg).toContain(`id="${id}"`);
  });

  it("uses gradient and clip ids prefixed ti- only, never the island's, the farol's or the tree's", () => {
    for (const bad of ["url(#glowGrad)", "fi-", "ai-"]) expect(svg).not.toContain(bad);
    const ids = [...svg.matchAll(/<(?:linear|radial)Gradient id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id.startsWith("ti-"), id).toBe(true);
    for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(m[1].startsWith("ti-"), m[1]).toBe(true);
  });

  it("uses only the bible's colours, the numbers' gold among them, never Nino's orange", () => {
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    const used = new Set([...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()));
    expect(used.size).toBeGreaterThan(8);
    for (const c of used) expect(allowed.has(c), c).toBe(true);
    expect(used.has("#f5b12e")).toBe(true);
    expect(used.has("#ff9f43")).toBe(false);
  });

  it("is a wooden-block tower: courses of blocks, painted number blocks, the numbers' pennants", () => {
    expect((svg.match(/class="block"/g) ?? []).length).toBeGreaterThan(60);
    expect(svg.match(/class="num-block"/g)).toHaveLength(10);
    for (let n = 1; n <= 10; n++) expect(svg).toMatch(new RegExp(`data-n="${n}"`));
  });

  it("exposes six landings climbing the tower, the door below them, and registers itself as the numeros interior", () => {
    expect(TORRE_LANDINGS).toHaveLength(6);
    TORRE_LANDINGS.forEach((L, i) => {
      expect(L.x).toBeGreaterThan(200);
      expect(L.x).toBeLessThan(800);
      if (i > 0) expect(L.y).toBeLessThan(TORRE_LANDINGS[i - 1].y);
    });
    expect(new Set(TORRE_LANDINGS.map((L) => L.x > 500)).size).toBe(2); // the climb zigzags
    expect(TORRE_DOOR.x).toBe(500);
    expect(TORRE_DOOR.y).toBeGreaterThan(TORRE_LANDINGS[0].y);
    expect(TORRE_HEIGHT).toBeGreaterThanOrEqual(1400);
    expect(AREA_INTERIORS.numeros).toBe(TORRE_INTERIOR);
    expect(TORRE_INTERIOR.build()).toBe(svg);
    expect(TORRE_INTERIOR.landings).toBe(TORRE_LANDINGS);
  });
});
