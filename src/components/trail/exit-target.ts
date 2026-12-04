import { AREA_HOME, areaOfStop } from "@/domain/letras/area";

/** Where a quit from a stop (or a stop still locked) goes back to: the inside of its area's place. */
export function stopHomeHref(stopId: string): string {
  return AREA_HOME[areaOfStop(stopId)];
}

/** Where a stop sends the child. Only a stop finished for the first time opens the return (the place growing, the new thread). */
export function stopExitHref(stopId: string, reason: "done" | "quit", wasDone: boolean, review: boolean): string {
  if (review) return "/revisao";
  if (reason === "done" && !wasDone) return `/?volta=${encodeURIComponent(stopId)}`;
  return reason === "done" ? "/" : stopHomeHref(stopId);
}
