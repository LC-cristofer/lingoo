/* The island's areas: which area a unit or stop belongs to, and what each area has (home route, colour, nest thread,
   lines). The one place that knows the area ids: the Árvore das Letras' (`letras-1`…`letras-4`, stops `letras-<n>/<slug>`),
   the simple places' (`<area>-1`, stops `<area>-1/<slug>`) and the farol's (everything else). The exit target, the stop
   screen, the island and the nest all ask here. */
import type { Branch } from "./access";

export type Area = "farol" | "letras" | "numeros" | "cores" | "lago";
/** The places with one unit built from a bank by the shared builder (src/domain/areas). */
export type SimpleArea = "numeros" | "cores" | "lago";

/** Every area, in the order a tie is broken (the farol first). */
export const AREAS: readonly Area[] = ["farol", "letras", "numeros", "cores", "lago"];
export const SIMPLE_AREAS: readonly SimpleArea[] = ["numeros", "cores", "lago"];

export const isSimpleArea = (a: string): a is SimpleArea => (SIMPLE_AREAS as readonly string[]).includes(a);

/** The id of a simple area's unit (`numeros-1`). */
export const simpleUnitId = (area: SimpleArea): string => `${area}-1`;

const LETRAS_UNIT = /^letras-([1-4])$/;
const SIMPLE_UNIT = /^(numeros|cores|lago)-[1-9]\d*$/;

/** Whether `unitId` is one of the tree's four branches. */
export const isLetrasUnit = (unitId: string): boolean => LETRAS_UNIT.test(unitId);

/** The branch (1..4) a unit is, or null for any other unit. */
export function branchOfUnit(unitId: string): Branch | null {
  const m = LETRAS_UNIT.exec(unitId);
  return m ? (Number(m[1]) as Branch) : null;
}

/** The area a unit belongs to: the tree's branches, a simple place's units, the farol for the rest. */
export function areaOfUnit(unitId: string): Area {
  if (isLetrasUnit(unitId)) return "letras";
  const m = SIMPLE_UNIT.exec(unitId);
  return m ? (m[1] as SimpleArea) : "farol";
}

/** The area a stop belongs to (by its unit). */
export const areaOfStop = (stopId: string): Area => areaOfUnit(stopId.split("/")[0]);

/** Each area's own screen (the inside of its place). */
export const AREA_HOME: Record<Area, string> = { farol: "/farol", letras: "/arvore", numeros: "/torre", cores: "/jardim", lago: "/lago" };

/** Each area's colour (the bible's area hues). */
export const AREA_COLOR: Record<Area, string> = { farol: "#2E9FD8", letras: "#FF7A5C", numeros: "#F5B12E", cores: "#A57BEA", lago: "#2EB8A4" };

/** Where each area's thread sits in the nest (0 the Línguas blue, 1 the Letras coral, 2 Números, 3 Cores, 4 Mundo). */
export const THREAD_INDEX: Record<Area, number> = { farol: 0, letras: 1, numeros: 2, cores: 3, lago: 4 };

/**
 * The keys of content/lines.json each simple place speaks with: on the island when Nino reaches it (`place`), inside it
 * when he arrives at the suggested stop (`arrival`), and on the return when it grows (`grew`). The lines are optional
 * in the schema: a place whose line is not recorded yet stays silent there.
 */
export const AREA_LINES = {
  numeros: { place: "placeNumeros", arrival: "numerosClimb", grew: "numerosGrew" },
  cores: { place: "placeCores", arrival: "coresClimb", grew: "coresGrew" },
  lago: { place: "placeLago", arrival: "lagoClimb", grew: "lagoGrew" },
} as const satisfies Record<SimpleArea, { place: string; arrival: string; grew: string }>;

export type AreaLineKey = (typeof AREA_LINES)[SimpleArea][keyof (typeof AREA_LINES)[SimpleArea]];

/** The pt-BR name of each simple place, as on its card. */
export const AREA_TITLE: Record<SimpleArea, string> = { numeros: "Torre dos Números", cores: "Jardim das Cores", lago: "Lago das Descobertas" };

/** The label of the way out of a stop, back to the place it was played in (the farol and the tree have their own). */
export const AREA_BACK: Record<Area, string> = {
  farol: "Voltar ao farol",
  letras: "Voltar à árvore",
  numeros: "Voltar à torre",
  cores: "Voltar ao jardim",
  lago: "Voltar ao lago",
};

/** The island card's button that enters a simple place. */
export const AREA_ENTER: Record<SimpleArea, string> = { numeros: "Entrar na torre", cores: "Entrar no jardim", lago: "Ir ao lago" };
