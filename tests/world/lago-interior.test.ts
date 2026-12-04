import { describe, expect, it } from "vitest";
import { AREA_INTERIORS } from "@/world/area-interiors";
import { LAGO_DOOR, LAGO_HEIGHT, LAGO_INTERIOR, LAGO_LANDINGS, buildLagoInterior } from "@/world/lago-interior";
import { PAL } from "@/world/palette";

describe("buildLagoInterior", () => {
  const svg = buildLagoInterior();
  it("is deterministic", () => expect(buildLagoInterior()).toBe(svg));

  it("has six stops in order, each with its parts", () => {
    expect(svg.match(/class="stop" data-i="\d"/g)).toHaveLength(6);
    for (const c of ["stop-halo", "stop-face", "stop-icon", "stop-done"]) expect(svg.match(new RegExp(`class="${c}"`, "g")), c).toHaveLength(6);
    expect([...svg.matchAll(/class="stop" data-i="(\d)"/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("has the slot where Nino is drawn and the sun that shines brighter as the lake grows", () => {
    for (const id of ["slotInterior", "bigLamp", "bigLampGlow"]) expect(svg).toContain(`id="${id}"`);
  });

  it("uses gradient ids prefixed li- only, never the island's or another place's", () => {
    for (const bad of ["url(#glowGrad)", "fi-", "ai-", "ti-", "ji-"]) expect(svg).not.toContain(bad);
    const ids = [...svg.matchAll(/<(?:linear|radial)Gradient id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id.startsWith("li-"), id).toBe(true);
    for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(m[1].startsWith("li-"), m[1]).toBe(true);
  });

  it("uses only the bible's colours, the lake's teal among them, never Nino's orange", () => {
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    const used = new Set([...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toLowerCase()));
    expect(used.size).toBeGreaterThan(8);
    for (const c of used) expect(allowed.has(c), c).toBe(true);
    expect(used.has("#2eb8a4")).toBe(true);
    expect(used.has("#ff9f43")).toBe(false);
  });

  it("is a lake: stepping stones between the six big ones, lily pads, a boat and a dock", () => {
    expect((svg.match(/class="path-stone"/g) ?? []).length).toBeGreaterThan(20);
    expect((svg.match(/class="lily"/g) ?? []).length).toBeGreaterThan(6);
    expect(svg).toContain('class="boat"');
    expect(svg).toContain('stroke-dasharray="14 10"');
  });

  it("never gives an animated .bob group its own transform (the stage would overwrite it)", () => {
    for (const m of svg.matchAll(/<g class="bob"[^>]*>/g)) expect(m[0], m[0]).not.toContain("transform=");
  });

  it("exposes six landings crossing the lake, the dock below them, and registers itself as the lago interior", () => {
    expect(LAGO_LANDINGS).toHaveLength(6);
    LAGO_LANDINGS.forEach((L, i) => {
      expect(L.x).toBeGreaterThan(200);
      expect(L.x).toBeLessThan(800);
      if (i > 0) expect(L.y).toBeLessThan(LAGO_LANDINGS[i - 1].y);
    });
    expect(new Set(LAGO_LANDINGS.map((L) => L.x > 500)).size).toBe(2);
    expect(LAGO_DOOR.x).toBe(500);
    expect(LAGO_DOOR.y).toBeGreaterThan(LAGO_LANDINGS[0].y);
    expect(LAGO_HEIGHT).toBeGreaterThanOrEqual(1400);
    expect(AREA_INTERIORS.lago).toBe(LAGO_INTERIOR);
    expect(LAGO_INTERIOR.build()).toBe(svg);
    expect(LAGO_INTERIOR.landings).toBe(LAGO_LANDINGS);
  });
});
