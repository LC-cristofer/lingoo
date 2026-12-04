import { AREAS, SIMPLE_AREAS, THREAD_INDEX, type Area, type SimpleArea } from "@/domain/letras/area";
import { getPath, getUnit } from "@/domain/trail/content";
import { dueCards } from "@/domain/trail/memory";
import { stopStatus, type Progress } from "@/domain/trail/progress";
import type { Unit } from "@/domain/trail/schema";
import type { IslandStates } from "@/world/island";

/** The island before any simple place has content: the tree ready, the other three still to come. */
export const LAUNCH_STATES: IslandStates = { letras: "pronto", numeros: "futuro", cores: "futuro", lago: "futuro" };

type Level = 1 | 2 | 3 | 4;
/**
 * The areas of the island that have content: the farol's unit, the four branches of the Árvore das Letras and, for
 * each simple place, its unit (present only once the path gives it content).
 */
export type AreaUnits = { farol: Unit; letras: Unit[] } & Partial<Record<SimpleArea, Unit>>;
export type { Area, SimpleArea };
export { THREAD_INDEX };

function levelFor(done: number, total: number): Level {
  if (done >= total && total > 0) return 4;
  if (done >= 3) return 3;
  if (done >= 1) return 2;
  return 1;
}

const isDone = (p: Progress, id: string) => Object.hasOwn(p.completedStops, id);

function doneCount(p: Progress, unit: Unit, except?: string): number {
  return unit.stops.filter((s) => s.id !== except && isDone(p, s.id)).length;
}

/** A one-unit place grows with its stops: nothing finished, one, three, all six. */
export function placeLevel(p: Progress, unit: Unit): Level {
  return levelFor(doneCount(p, unit), unit.stops.length);
}

/** The level a one-unit place had before `stopId` was completed. */
export function placeLevelBefore(p: Progress, unit: Unit, stopId: string): Level {
  return levelFor(doneCount(p, unit, stopId), unit.stops.length);
}

export const farolLevel = placeLevel;

/** The level the farol had before `stopId` was completed. */
export const levelBefore = placeLevelBefore;

function treeLevelFor(done: number): Level {
  if (done >= 18) return 4;
  if (done >= 9) return 3;
  if (done >= 3) return 2;
  return 1;
}

/** The tree grows with the stops finished over all its branches: 3 for letter-fruits, 9 for birds and lanterns, 18 for flowers. */
export function arvoreLevel(p: Progress, units: Unit[]): Level {
  return treeLevelFor(units.reduce((n, u) => n + doneCount(p, u), 0));
}

/** The level the tree had before `stopId` was completed. */
export function arvoreLevelBefore(p: Progress, units: Unit[], stopId: string): Level {
  return treeLevelFor(units.reduce((n, u) => n + doneCount(p, u, stopId), 0));
}

/** The units of one area (none for a simple place without content). */
export function unitsOfArea(areas: AreaUnits, area: Area): Unit[] {
  if (area === "farol") return [areas.farol];
  if (area === "letras") return areas.letras;
  const u = areas[area];
  return u ? [u] : [];
}

/** The areas the island has: the farol, the tree and the simple places with a unit. */
const present = (areas: AreaUnits): Area[] => AREAS.filter((a) => a === "farol" || a === "letras" || !!areas[a as SimpleArea]);

/**
 * Which threads are woven in the nest: one per area with any stop finished, at the area's own place. The list reaches
 * the last area the island has (two entries while only the farol and the tree have content).
 */
export function wovenThreads(p: Progress, areas: AreaUnits): boolean[] {
  const have = present(areas);
  const woven = Array.from({ length: Math.max(...have.map((a) => THREAD_INDEX[a])) + 1 }, () => false);
  for (const area of have) woven[THREAD_INDEX[area]] = unitsOfArea(areas, area).some((u) => doneCount(p, u) > 0);
  return woven;
}

/** How many threads the nest has: one per area with any stop finished. */
export function nestThreads(p: Progress, areas: AreaUnits): number {
  return wovenThreads(p, areas).filter(Boolean).length;
}

/** When each area was last played: its latest finished stop (ISO). An area never played is missing. */
export function lastPlayedByArea(p: Progress, areas: AreaUnits): Partial<Record<Area, string>> {
  const out: Partial<Record<Area, string>> = {};
  for (const area of present(areas)) {
    for (const u of unitsOfArea(areas, area)) {
      for (const s of u.stops) {
        const at = isDone(p, s.id) ? p.completedStops[s.id] : undefined;
        if (at && (!out[area] || at > out[area]!)) out[area] = at;
      }
    }
  }
  return out;
}

/** The island's name for an area's place: the tree is "arvore" on the island's flows. */
export type SuggestedPlace = "farol" | "arvore" | "ninho" | SimpleArea;

/** Whether an area has a stop to play now. */
function hasCurrent(p: Progress, areas: AreaUnits, area: Area): boolean {
  // Branch 1 is always open and each branch opens with the one before done: an unfinished stop means an open one.
  if (area === "letras") return areas.letras.some((u) => u.stops.some((s) => !isDone(p, s.id)));
  return unitsOfArea(areas, area).some((u) => u.stops.some((s) => stopStatus(u, p, s.id) === "current"));
}

/**
 * The place that glows on the island. Among the areas with a stop still to play, the least recently played one
 * (never played counts as the oldest; a tie keeps the earlier area: the farol, the tree, then the simple places). Only
 * finished stops move `lastPlayed`, so within a day the suggestion changes only once a stop is completed. With nothing
 * left to play: the nest when cards are due.
 */
export function suggestedPlace(p: Progress, areas: AreaUnits, today: string, lastPlayed: Partial<Record<Area, string>>): SuggestedPlace {
  let best: Area | null = null;
  for (const area of present(areas)) {
    if (!hasCurrent(p, areas, area)) continue;
    if (best === null || (lastPlayed[area] ?? "") < (lastPlayed[best] ?? "")) best = area;
  }
  if (best === "letras") return "arvore";
  if (best) return best;
  return dueCards(p.memory, today).length > 0 ? "ninho" : "farol";
}

/** The island's place states: a simple place is ready once it has its unit. */
export function islandStates(areas: AreaUnits | null): IslandStates {
  const out: IslandStates = { ...LAUNCH_STATES };
  if (areas) for (const a of SIMPLE_AREAS) if (areas[a]) out[a] = "pronto";
  return out;
}

/** The island's areas from the content: the farol's unit, the tree's four branches and the simple places with content (null if the farol's unit is missing). */
export function getAreaUnits(): AreaUnits | null {
  const farol = getUnit("forest-animals");
  if (!farol) return null;
  const letras = [1, 2, 3, 4].flatMap((n) => {
    const u = getUnit(`letras-${n}`);
    return u ? [u] : [];
  });
  const out: AreaUnits = { farol, letras };
  for (const area of SIMPLE_AREAS) {
    const entry = getPath().find((e) => e.area === area && e.hasContent);
    const u = entry ? getUnit(entry.unitId) : null;
    if (u) out[area] = u;
  }
  return out;
}
