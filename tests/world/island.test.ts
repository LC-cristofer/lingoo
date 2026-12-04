import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AREA, PAL } from "@/world/palette";
import {
  ARVORE_DOOR,
  FAROL_DOOR,
  NEST,
  PLACE_ANCHORS,
  ROUTES,
  buildIsland,
  type IslandStates,
} from "@/world/island";

const base: IslandStates = { letras: "obra", numeros: "futuro", cores: "futuro", lago: "futuro" };
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe("buildIsland", () => {
  it("is deterministic", () => {
    const a = buildIsland({ states: base, threads: 1 });
    const b = buildIsland({ states: base, threads: 1 });
    expect(a).toEqual(b);
  });

  it("contains every id and class the stage engine relies on", () => {
    const { island, far, mid, near } = buildIsland({ states: base, threads: 1 });
    const all = far + mid + island + near;
    for (const id of [
      "slotNest", "slotActors", "nightGrade", "lights", "poolNino", "beam", "farol", "farol-lamp",
      "barco", "glowGrad", "poolGrad", "beamGrad", "clipUnder", "underLight",
    ]) {
      expect(island, id).toContain(`id="${id}"`);
    }
    for (const cls of ["pennant", "thread", "bfly", "ff", "sway", "drift", "bob", "dangle", "lantern-swing", "ripple"]) {
      expect(all, cls).toMatch(new RegExp(`class="${cls}[" ]`));
    }
    for (const id of ["sun", "moon", "stars"]) expect(far).toContain(`id="${id}"`);
    expect(island).toContain('id="butterflies"');
    expect(island).toContain('class="sprout"');
    expect(island).toContain('class="obra"');
    expect(island).toContain('class="hammer"');
  });

  it("defines each shared gradient once", () => {
    const { island } = buildIsland({ states: base, threads: 1 });
    for (const id of ["glowGrad", "poolGrad", "beamGrad", "clipUnder", "underLight"]) {
      expect(count(island, new RegExp(`id="${id}"`, "g")), id).toBe(1);
    }
  });

  it("draws scaffolding only for letras:obra and sprouts for futuro", () => {
    const pronto: IslandStates = { letras: "pronto", numeros: "pronto", cores: "pronto", lago: "pronto" };
    const all = buildIsland({ states: pronto, threads: 1 }).island;
    expect(all).not.toContain('class="obra"');
    expect(all).not.toContain('class="sprout"');
    expect(buildIsland({ states: { ...pronto, letras: "obra" }, threads: 1 }).island).toContain('class="obra"');
    expect(buildIsland({ states: { ...pronto, numeros: "futuro" }, threads: 1 }).island).toContain('class="sprout"');
  });

  it("shows exactly `threads` threads", () => {
    const { island } = buildIsland({ states: base, threads: 2 });
    const threads = island.match(/<path class="thread"[^>]*>/g) ?? [];
    expect(threads).toHaveLength(5);
    expect(threads.filter((t) => !t.includes('opacity="0"'))).toHaveLength(2);
  });

  it("exposes a route path per id", () => {
    expect(Object.keys(ROUTES).sort()).toEqual(["farol", "jardim", "lago", "letras", "numeros"]);
    const { island } = buildIsland({ states: base, threads: 1 });
    for (const k of Object.keys(ROUTES)) expect(island).toContain(`id="route-${k}"`);
  });

  it("exposes anchors and constants", () => {
    expect(NEST).toEqual({ x: 500, y: 1040, dy: -190 });
    expect(FAROL_DOOR).toEqual({ x: 862, y: 1136 });
    expect(PLACE_ANCHORS.farol).toEqual({ x: 876, y: 862 });
    expect(PLACE_ANCHORS.lago).toEqual({ x: 640, y: 1306 });
    expect(Object.keys(PLACE_ANCHORS)).toHaveLength(6);
  });

  it("keeps the Nino orange out of the world palette", () => {
    expect(Object.values(PAL).join(" ").toUpperCase()).not.toContain("#FF9F43");
    expect(AREA.linguas).toBe("#2E9FD8");
    expect(AREA.ninho).toBe("#C98A4B");
  });
});

describe("the Árvore das Letras on the island", () => {
  const ready: IslandStates = { ...base, letras: "pronto" };
  const layer = (svg: string, cls: string) => svg.match(new RegExp(`<g class="${cls}"[^>]*>`))?.[0] ?? null;
  const shown = (svg: string, cls: string) => {
    const tag = layer(svg, cls);
    expect(tag, cls).not.toBeNull();
    return !tag!.includes('opacity="0"');
  };

  it("ready: no scaffolding, a trunk door; each level shows its marker layer and hides the ones above", () => {
    for (const level of [1, 2, 3, 4] as const) {
      const { island } = buildIsland({ states: ready, threads: 0, arvoreLevel: level });
      expect(island).not.toContain('class="obra"');
      expect(island).not.toContain('class="hammer"');
      expect(shown(island, "arvore-l2"), `level ${level}: letter-fruits`).toBe(level >= 2);
      expect(shown(island, "arvore-l3"), `level ${level}: birds and lanterns`).toBe(level >= 3);
      expect(shown(island, "arvore-l4"), `level ${level}: flowers`).toBe(level >= 4);
      expect(island.match(/<g id="arvore-lights"[^>]*>/)![0].includes('opacity="0"'), `level ${level}: lanterns at night`).toBe(level < 3);
      expect(island.match(/<circle id="arvore-aura"[^>]*>/)![0].includes('opacity="0"'), `level ${level}: crown glow`).toBe(level < 4);
    }
  });

  it("level 1 is a plain crown: no letter-fruits showing; level 2 hangs letters A to F", () => {
    expect(layer(buildIsland({ states: ready, threads: 0, arvoreLevel: 1 }).island, "arvore-l2")).toBe('<g class="arvore-l2" opacity="0">');
    expect(layer(buildIsland({ states: ready, threads: 0, arvoreLevel: 2 }).island, "arvore-l2")).toBe('<g class="arvore-l2">');
    const { island } = buildIsland({ states: ready, threads: 0, arvoreLevel: 2 });
    const fruits = island.slice(island.indexOf('<g class="arvore-l2">'), island.indexOf('<g class="arvore-l3"'));
    for (const L of ["A", "B", "C", "D", "E", "F"]) expect(fruits).toContain(`>${L}</text>`);
  });

  it("under construction keeps the scaffold and no growth layers", () => {
    const { island } = buildIsland({ states: base, threads: 0, arvoreLevel: 4 });
    expect(island).toContain('class="obra"');
    expect(island).not.toContain("arvore-l2");
  });

  it("threads can be given per area: only the Letras thread (index 1) woven", () => {
    const { island } = buildIsland({ states: ready, threads: [false, true] });
    const threads = island.match(/<path class="thread"[^>]*>/g)!;
    expect(threads.map((t) => !t.includes('opacity="0"'))).toEqual([false, true, false, false, false]);
    expect(threads[1]).toContain(PAL.letras);
  });

  it("the tree's door sits at the trunk's foot", () => {
    expect(ARVORE_DOOR).toEqual({ x: 241, y: 928 });
  });
});


/** The whole `<g id="…">` group of a place, found by balancing its nested groups (not by where the next place starts). */
function groupOf(island: string, id: string): string {
  const start = island.indexOf(`<g id="${id}">`);
  if (start < 0) return "";
  let depth = 0;
  for (const m of island.slice(start).matchAll(/<g[\s>]|<\/g>/g)) {
    depth += m[0] === "</g>" ? -1 : 1;
    if (depth === 0) return island.slice(start, start + m.index! + m[0].length);
  }
  throw new Error(`group ${id} is not closed`);
}

describe("the approved drawings of the three places, before their growth layers", () => {
  // sha1 of each place's markup up to its first growth layer, taken from the code as it was before the growth layers existed
  // (commit cc7f634): the growth layers only add to it, they never redraw it.
  const APPROVED: Record<"numeros" | "cores" | "lago", string> = {
    numeros: "e548e5ff11c86766163fc231b8f7649f0b4e84cf",
    cores: "68e7ab18857e05df57036ee5c5b7dc3535a447c1",
    lago: "9b07c5e02c05b6d5ebf3177948ff33c39e5b07cc",
  };
  it.each(Object.keys(APPROVED) as (keyof typeof APPROVED)[])("%s: the base markup is byte for byte the approved one", (id) => {
    const { island } = buildIsland({ states: { letras: "obra", numeros: "pronto", cores: "pronto", lago: "pronto" }, threads: 0 });
    const base1 = groupOf(island, id).split(`<g class="${id}-l2"`)[0];
    expect(createHash("sha1").update(base1).digest("hex")).toBe(APPROVED[id]);
  });
});

describe("the Torre dos Números on the island", () => {
  const ready: IslandStates = { ...base, numeros: "pronto" };
  const layer = (svg: string, cls: string) => svg.match(new RegExp(`<g class="${cls}"[^>]*>`))?.[0] ?? null;
  const towerOf = (island: string) => groupOf(island, "numeros");
  const part = (island: string, l: number) => {
    const t = towerOf(island);
    const from = t.indexOf(`<g class="numeros-l${l}"`);
    const to = l === 4 ? t.length : t.indexOf(`<g class="numeros-l${l + 1}"`);
    return t.slice(from, to);
  };

  it("ready: the tower of four number blocks and its flag, with growth layers 2 to 4 drawn but hidden at level 1", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const tower = towerOf(island);
    for (const n of [1, 2, 3, 4]) expect(tower).toContain(`>${n}</text>`);
    expect(tower).not.toContain('class="sprout"');
    for (const l of [2, 3, 4]) expect(layer(island, `numeros-l${l}`), `level ${l}`).toBe(`<g class="numeros-l${l}" opacity="0">`);
  });

  it("each growth level adds something to see: level 2 a stair of blocks 5 and 6, level 3 blocks 7-9 and bunting, level 4 a glowing 10", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    for (const n of [5, 6]) expect(part(island, 2)).toContain(`>${n}</text>`);
    for (const n of [7, 8, 9]) expect(part(island, 3)).toContain(`>${n}</text>`);
    expect(part(island, 3)).toContain("pennant-l3");
    expect(part(island, 4)).toContain(">10</text>");
    expect(part(island, 4)).toContain("url(#glowGrad)");
  });

  it("the growth markers use only the bible's colours and never Nino's orange", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const tower = towerOf(island);
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    for (const m of tower.matchAll(/#[0-9a-fA-F]{6}\b/g)) expect(allowed.has(m[0].toLowerCase()), m[0]).toBe(true);
    expect(tower.toUpperCase()).not.toContain("#FF9F43");
  });

  it("not ready: a sprout and no growth layers", () => {
    const { island } = buildIsland({ states: base, threads: 0 });
    expect(island).not.toContain("numeros-l2");
  });
});

describe("the Jardim das Cores on the island", () => {
  const ready: IslandStates = { ...base, cores: "pronto" };
  const layer = (svg: string, cls: string) => svg.match(new RegExp(`<g class="${cls}"[^>]*>`))?.[0] ?? null;
  const gardenOf = (island: string) => groupOf(island, "cores");
  const part = (island: string, l: number) => {
    const t = gardenOf(island);
    const from = t.indexOf(`<g class="cores-l${l}"`);
    const to = l === 4 ? t.length : t.indexOf(`<g class="cores-l${l + 1}"`);
    return t.slice(from, to);
  };

  it("ready: the bed of seven flowers as before, with growth layers 2 to 4 drawn but hidden at level 1", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    expect(gardenOf(island)).not.toContain('class="sprout"');
    for (const l of [2, 3, 4]) expect(layer(island, `cores-l${l}`), `level ${l}`).toBe(`<g class="cores-l${l}" opacity="0">`);
  });

  it("the base garden is byte for byte what it was before the growth layers (the approved drawing)", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const base1 = gardenOf(island).split('<g class="cores-l2"')[0];
    expect(base1.startsWith('<g id="cores"><path d="')).toBe(true);
    expect(base1.match(/<circle/g)?.length).toBe(7 * 6); // seven flowers: five petals and a heart each
  });

  it("each growth level adds something to see: level 2 more blooms and stepping stones, level 3 a wooden arch, level 4 a rainbow, butterflies and a glow", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    expect(part(island, 2).match(/<circle/g)!.length).toBeGreaterThan(40);
    expect(part(island, 2)).toContain(PAL.path);
    expect(part(island, 3)).toContain(PAL.woodDark);
    expect(part(island, 3)).toContain("A52 52 0 0 1");
    expect(part(island, 4)).toContain("url(#glowGrad)");
    expect(part(island, 4).match(/<rect x="-1" y="-8"/g)).toHaveLength(4); // four butterflies
    for (const c of [PAL.letras, PAL.lamp, PAL.leaf, PAL.linguas, PAL.cores]) expect(part(island, 4)).toContain(c);
  });

  it("the growth markers use only the bible's colours and never Nino's orange", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const garden = gardenOf(island);
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    for (const m of garden.split('<g class="cores-l2"')[1].matchAll(/#[0-9a-fA-F]{6}\b/g)) expect(allowed.has(m[0].toLowerCase()), m[0]).toBe(true);
    expect(garden.toUpperCase()).not.toContain("#FF9F43");
  });

  it("not ready: a sprout and no growth layers", () => {
    const { island } = buildIsland({ states: base, threads: 0 });
    expect(island).not.toContain("cores-l2");
  });
});

describe("the Lago das Descobertas on the island", () => {
  const ready: IslandStates = { ...base, lago: "pronto" };
  const lakeOf = (island: string) => groupOf(island, "lago");
  const part = (island: string, l: number) => {
    const t = lakeOf(island);
    const from = t.indexOf(`<g class="lago-l${l}"`);
    const to = l === 4 ? t.length : t.indexOf(`<g class="lago-l${l + 1}"`);
    return t.slice(from, to);
  };

  it("ready: the pond as before, with growth layers 2 to 4 drawn but hidden at level 1", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    expect(lakeOf(island)).not.toContain('class="sprout"');
    for (const l of [2, 3, 4]) expect(island, `level ${l}`).toContain(`<g class="lago-l${l}" opacity="0">`);
    const grown = buildIsland({ states: ready, threads: 0, lagoLevel: 4 }).island;
    for (const l of [2, 3, 4]) expect(grown).toContain(`<g class="lago-l${l}">`);
  });

  it("the base pond is byte for byte what it was before the growth layers (the approved drawing)", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const base1 = lakeOf(island).split('<g class="lago-l2"')[0];
    expect(base1.startsWith('<g id="lago"><path d="')).toBe(true);
    expect(base1).toContain('id="barco"');
    expect(base1.match(/<ellipse/g)?.length).toBe(2); // the two lily pads of the pond
  });

  it("each growth level adds something to see: level 2 lily pads and reeds, level 3 a little boat and a fish, level 4 swaying lanterns", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    expect(part(island, 2).match(/<ellipse/g)!.length).toBeGreaterThan(10);
    expect(part(island, 2)).toContain(PAL.leaf);
    expect(part(island, 3)).toContain(PAL.woodDark);
    expect(part(island, 3)).toContain(PAL.letras); // the fish
    expect(part(island, 4).match(/class="lantern-swing"/g)).toHaveLength(3);
    expect(part(island, 4)).toContain(PAL.lamp);
  });

  it("every animated .bob group keeps its transform on a wrapper (the stage rewrites a bob's transform)", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    for (const m of lakeOf(island).matchAll(/<g class="bob"[^>]*>/g)) expect(m[0]).not.toContain("transform=");
  });

  it("the growth markers use only the bible's colours and never Nino's orange", () => {
    const { island } = buildIsland({ states: ready, threads: 0 });
    const lake = lakeOf(island);
    const allowed = new Set(Object.values(PAL).filter((v) => v.startsWith("#")).map((v) => v.toLowerCase()));
    for (const m of lake.split('<g class="lago-l2"')[1].matchAll(/#[0-9a-fA-F]{6}\b/g)) expect(allowed.has(m[0].toLowerCase()), m[0]).toBe(true);
    expect(lake.toUpperCase()).not.toContain("#FF9F43");
  });

  it("the lanterns glow at night from level 4: their lights sit in the island's night layer", () => {
    const hidden = buildIsland({ states: ready, threads: 0 }).island;
    const lit = buildIsland({ states: ready, threads: 0, lagoLevel: 4 }).island;
    expect(hidden).toContain('<g id="lago-lights" opacity="0">');
    expect(lit).toContain('<g id="lago-lights">');
    expect(lit.match(/class="l-lago"/g)).toHaveLength(3);
  });

  it("not ready: a sprout and no growth layers", () => {
    const { island } = buildIsland({ states: base, threads: 0 });
    expect(island).not.toContain("lago-l2");
    expect(lakeOf(island)).toContain('class="sprout"');
  });

  it("the fifth nest thread is the lake's teal, inside the bowl, and the first four are untouched", () => {
    const { island } = buildIsland({ states: ready, threads: [true, true, true, true, true] });
    const threads = island.match(/<path class="thread"[^>]*>/g)!;
    expect(threads).toHaveLength(5);
    expect(threads[4]).toContain(`stroke="${AREA.mundo}"`);
    expect(threads[4]).not.toContain('opacity="0"');
    expect(threads[3]).toContain(`stroke="${PAL.cores}"`);
    const bow = (t: string) => Number(t.match(/ Q\d+ (\d+) /)![1]);
    expect(bow(threads[4])).toBeLessThan(NEST.y + 62);
    expect(bow(threads[3])).toBe(NEST.y + 30 + 3 * 8);
  });
});
