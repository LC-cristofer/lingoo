import { describe, expect, it } from "vitest";
import { buildArvoreInterior } from "@/world/arvore-interior";
import { buildFarolInterior } from "@/world/farol-interior";
import { buildJardimInterior } from "@/world/jardim-interior";
import { buildLagoInterior } from "@/world/lago-interior";
import { buildTorreInterior } from "@/world/torre-interior";

// The stage rewrites the transform attribute of every .bob each frame: a bob must not carry its own.
describe("interiors: .bob groups", () => {
  it.each([["torre", buildTorreInterior], ["jardim", buildJardimInterior], ["lago", buildLagoInterior], ["arvore", buildArvoreInterior], ["farol", buildFarolInterior]] as const)("%s: no .bob element has its own transform", (_n, build) => {
    const svg = build();
    for (const m of svg.matchAll(/<[a-z]+ [^>]*class="[^"]*\bbob\b[^"]*"[^>]*>/g)) expect(m[0]).not.toContain("transform=");
  });
});
