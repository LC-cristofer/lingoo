import { describe, expect, it } from "vitest";
import { AREA_COLOR, AREA_HOME, AREA_LINES, areaOfStop, areaOfUnit, isSimpleArea, simpleUnitId, THREAD_INDEX } from "@/domain/letras/area";
import { THREAD_INDEX as VIEW_THREAD_INDEX } from "@/domain/nestoy/island-view";
import { parseLines, parsePath } from "@/domain/trail/schema";
import linesJson from "../../../content/lines.json";

describe("the area registry", () => {
  it("knows the simple places' units and stops; the tree and the farol keep theirs", () => {
    expect(areaOfStop("numeros-1/song")).toBe("numeros");
    expect(areaOfStop("cores-1/lesson-2")).toBe("cores");
    expect(areaOfStop("lago-1/challenge")).toBe("lago");
    expect(areaOfUnit("numeros-1")).toBe("numeros");
    expect(areaOfStop("letras-3/story")).toBe("letras");
    expect(areaOfStop("forest-animals/song")).toBe("farol");
    for (const id of ["numbers", "colors", "hello", "numeros", "numeros-", "xlago-1", "lago-0"]) expect(areaOfUnit(id)).toBe("farol");
    expect(simpleUnitId("cores")).toBe("cores-1");
    expect(isSimpleArea("lago")).toBe(true);
    expect(isSimpleArea("letras")).toBe(false);
  });

  it("homes, colours and nest threads", () => {
    expect(AREA_HOME).toEqual({ farol: "/farol", letras: "/arvore", numeros: "/torre", cores: "/jardim", lago: "/lago" });
    expect(AREA_COLOR).toMatchObject({ numeros: "#F5B12E", cores: "#A57BEA", lago: "#2EB8A4" });
    expect(THREAD_INDEX).toEqual({ farol: 0, letras: 1, numeros: 2, cores: 3, lago: 4 });
    expect(VIEW_THREAD_INDEX).toBe(THREAD_INDEX);
  });

  it("the path accepts every area; the simple places' lines are optional", () => {
    const path = parsePath([{ unitId: "numeros-1", title: "Numbers 1–10", icon: "🔢", hasContent: true, area: "numeros" }]);
    expect(path[0]).toMatchObject({ area: "numeros", island: "descoberta" });
    // (the Torre's lines are recorded now: leave them out to see a place without its lines)
    const { placeNumeros: _place, numerosClimb: _climb, numerosGrew: _grew, ...bare } = linesJson;
    void [_place, _climb, _grew];
    const lines = parseLines(bare);
    expect(lines.placeNumeros).toBeUndefined();
    const withLine = parseLines({ ...bare, placeNumeros: [{ lang: "pt-BR", text: "Essa é a Torre dos Números!" }] });
    expect(withLine[AREA_LINES.numeros.place]).toEqual([{ lang: "pt-BR", text: "Essa é a Torre dos Números!" }]);
  });
});
