import { describe, expect, it } from "vitest";
import { AREA_INTERIORS } from "@/world/area-interiors";
import { JARDIM_DOOR, JARDIM_HEIGHT, JARDIM_LANDINGS, JARDIM_INTERIOR, buildJardimInterior } from "@/world/jardim-interior";
import { PAL } from "@/world/palette";

describe("buildJardimInterior", () => {
  const svg = buildJardimInterior();
  it("is deterministic", () => expect(buildJardimInterior()).toBe(svg));

  it("has six stops in order, each with its parts", () => {
    expect(svg.match(/class="stop" data-i="\d"/g)).toHaveLength(6);
    for (const c of ["stop-halo", "stop-face", "stop-icon", "stop-done"]) expect(svg.match(new RegExp(`class="${c}"`, "g")), c).toHaveLength(6);
    expect([...svg.matchAll(/class="stop" data-i="(\d)"/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("has the slot where Nino is drawn and the sun that shines brighter as the garden grows", () => {
    for (const id of ["slotInterior", "bigLamp", "bigLampGlow"]) expect(svg).toContain(`id="${id}"`);
  });

  it("uses gradient ids prefixed ji- only, never the island's, the farol's, the tree's or the tower's", () => {
    for (const bad of ["url(#glowGrad)", "fi-", "ai-", "ti-"]) expect(svg).not.toContain(bad);
    const ids = [...svg.matchAll(/<(?:linear|radial)Gradient id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id.startsWith("ji-"), id).toBe(true);
    for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(m[1].startsWith("ji-"), m[1]).toBe(true);
  });

  it("uses only the bible's colours, the garden's lilac among them, never Nino's orange", () => {
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    const used = new Set([...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()));
    expect(used.size).toBeGreaterThan(8);
    for (const c of used) expect(allowed.has(c) || c === "#ffffff", c).toBe(true);
    expect(used.has("#a57bea")).toBe(true);
    expect(used.has("#ff9f43")).toBe(false);
  });

  it("is a garden: a stone path between six flower beds, hedges, an arch and a rainbow", () => {
    expect((svg.match(/class="path-stone"/g) ?? []).length).toBeGreaterThan(30);
    expect(svg.match(/class="bed" data-i="\d"/g)).toHaveLength(6);
    for (const id of ["ji-hedge", "ji-rainbow"]) expect(svg).toContain(`id="${id}"`);
  });

  it("exposes six landings climbing the garden, the gate below them, and registers itself as the cores interior", () => {
    expect(JARDIM_LANDINGS).toHaveLength(6);
    JARDIM_LANDINGS.forEach((L, i) => {
      expect(L.x).toBeGreaterThan(200);
      expect(L.x).toBeLessThan(800);
      if (i > 0) expect(L.y).toBeLessThan(JARDIM_LANDINGS[i - 1].y);
    });
    expect(new Set(JARDIM_LANDINGS.map((L) => L.x > 500)).size).toBe(2); // the path winds
    expect(JARDIM_DOOR.x).toBe(500);
    expect(JARDIM_DOOR.y).toBeGreaterThan(JARDIM_LANDINGS[0].y);
    expect(JARDIM_HEIGHT).toBeGreaterThanOrEqual(1400);
    expect(AREA_INTERIORS.cores).toBe(JARDIM_INTERIOR);
    expect(JARDIM_INTERIOR.build()).toBe(svg);
    expect(JARDIM_INTERIOR.landings).toBe(JARDIM_LANDINGS);
  });
});
